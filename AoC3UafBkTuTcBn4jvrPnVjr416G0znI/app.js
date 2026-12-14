const SUPABASE_URL = "https://tgvutxddbmuazkaasegp.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRndnV0eGRkYm11YXprYWFzZWdwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMjE2NTEsImV4cCI6MjExMTY5NzY1MX0.oSZlhF3kJ7DIW11etvLTOkYaa147tAc5bC-4Fm8eBJI";

const PRICING = {
  firstDay: 25000,
  extraDay: 15000,
  marketDayRate: 5000,
  minParticipants: 1,
  maxParticipants: 20,
  coachingThreshold: 3,
  largeGroupThreshold: 16,
  recommendedParticipants: 10,
};

const state = {
  modules: [],
  courses: [],
  agenda: [],
  fixedCourseIds: new Set(),
  assistedTopicIds: new Set(),
  openCourseVoteIds: new Set(),
  requestType: "designed_agenda",
  draggedModuleId: null,
  draggedAgendaIndex: null,
};

const els = {
  designer: document.querySelector("[data-agenda-designer]"),
  modePanels: document.querySelectorAll("[data-agenda-mode-panel]"),
  moduleList: document.querySelector("[data-module-list]"),
  moduleCount: document.querySelector("[data-module-count]"),
  assistedTopicList: document.querySelector("[data-assisted-topic-list]"),
  assistedTopicCount: document.querySelector("[data-assisted-topic-count]"),
  dropzone: document.querySelector("[data-dropzone]"),
  agendaList: document.querySelector("[data-agenda-list]"),
  emptyAgenda: document.querySelector("[data-empty-agenda]"),
  clearAgenda: document.querySelector("[data-clear-agenda]"),
  forms: document.querySelectorAll("[data-lead-form]"),
  contactOpenButtons: document.querySelectorAll("[data-contact-open]"),
  contactModal: document.querySelector("[data-contact-modal]"),
  contactForm: document.querySelector("[data-contact-form]"),
  contactCloseButtons: document.querySelectorAll("[data-contact-close]"),
  contactStatus: document.querySelector("[data-contact-status]"),
  contactSubmit: document.querySelector("[data-contact-submit]"),
  mobileMenu: document.getElementById("mobile-menu"),
  agendaChoiceButtons: document.querySelectorAll("[data-agenda-choice]"),
  openCoursesList: document.querySelector("[data-open-courses-list]"),
  fixedCourseList: document.querySelector("[data-fixed-course-list]"),
  fixedCourseCount: document.querySelector("[data-fixed-course-count]"),
  assistedMessage: document.querySelector("[data-assisted-message]"),
  openCourseVoteList: document.querySelector("[data-open-course-vote-list]"),
  openCourseVoteCount: document.querySelector("[data-open-course-vote-count]"),
};

// Vises for besøgende, hvis forbindelsen til formularen ikke kan oprettes.
const CONTACT_FALLBACK_TEXT = "skriv til Lars@bjorstrup.dk eller ring på 27 20 80 17.";
const CONTACT_FALLBACK_MESSAGE = "Formularen virker ikke lige nu. Skriv i stedet til Lars@bjorstrup.dk eller ring på 27 20 80 17.";
const supabaseClient = createSupabaseClient();
const confirmationModal = createConfirmationModal();

bindYouTubeCards();
bindPricingCalculator();
bindContactModal();
bindNavigationState();
bindGlobalKeyboard();

const hasCourseExperience = Boolean(
  els.designer ||
    els.moduleList ||
    els.assistedTopicList ||
    els.fixedCourseList ||
    els.openCoursesList ||
    els.openCourseVoteList ||
    els.forms.length,
);

if (hasCourseExperience) {
  bindEvents();
  initializeAgendaDesigner();
}

function bindYouTubeCards() {
  document.querySelectorAll("[data-youtube-id]").forEach((card) => {
    card.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", (event) => event.stopPropagation());
    });

    card.addEventListener("click", () => {
      const videoId = card.dataset.youtubeId;
      const title = card.dataset.youtubeTitle || "Bjorstrup.dk YouTube video";
      const externalUrl = card.dataset.youtubeExternalUrl;

      if (!videoId) {
        return;
      }

      if (externalUrl) {
        window.open(externalUrl, "_blank", "noopener");
        return;
      }

      const iframe = document.createElement("iframe");
      iframe.className = "w-full h-full";
      iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
      iframe.title = title;
      iframe.frameBorder = "0";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";

      card.innerHTML = "";
      card.classList.remove("bg-white");
      card.classList.add("bg-black");
      card.append(iframe);
    });
  });
}

function bindContactModal() {
  if (!els.contactModal || !els.contactForm) {
    return;
  }

  els.contactOpenButtons.forEach((button) => {
    // Book-knapperne er links til e-mail. Når JavaScript virker, åbner de i stedet formularen.
    button.setAttribute("aria-haspopup", "dialog");
    button.addEventListener("click", (event) => {
      event.preventDefault();
      if (els.mobileMenu) {
        els.mobileMenu.classList.add("hidden");
      }
      openContactModal();
    });
  });

  els.contactCloseButtons.forEach((button) => {
    button.addEventListener("click", closeContactModal);
  });

  els.contactModal.addEventListener("click", (event) => {
    if (event.target === els.contactModal) {
      closeContactModal();
    }
  });

  els.contactForm.addEventListener("submit", handleContactSubmit);
}

function bindNavigationState() {
  let isScrollUpdateQueued = false;
  const update = () => updateNavigationState();

  document.addEventListener("DOMContentLoaded", update);
  window.addEventListener("hashchange", update);
  window.addEventListener(
    "scroll",
    () => {
      if (!isHomePage()) {
        return;
      }

      if (isScrollUpdateQueued) {
        return;
      }

      isScrollUpdateQueued = true;
      window.requestAnimationFrame(() => {
        update();
        isScrollUpdateQueued = false;
      });
    },
    { passive: true },
  );
  window.addEventListener("load", update);

  update();
  window.setTimeout(update, 120);
}

function updateNavigationState() {
  const activeKey = getActiveNavigationKey();
  const navigationLinks = getNavigationLinks();

  navigationLinks.forEach((link) => {
    const isActive = getNavigationLinkKey(link) === activeKey;
    link.classList.toggle("is-active", isActive);

    if (isActive) {
      link.setAttribute("aria-current", activeKey.includes("#") ? "location" : "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function getNavigationLinks() {
  return document.querySelectorAll(".desktop-side-menu-list a:not([data-contact-open]), .mobile-menu-panel a:not([data-contact-open])");
}

function getActiveNavigationKey() {
  const pageName = getCurrentPageName();

  if (isHomePageName(pageName)) {
    return `index.html#${getVisibleHomeSectionId()}`;
  }

  const coursePages = new Set([
    "aabne-kurser.html",
    "agenda-designer.html",
    "assisteret-agenda.html",
    "faste-kurser.html",
  ]);

  if (coursePages.has(pageName)) {
    return "vaelg-kursus.html";
  }

  return pageName;
}

function getNavigationLinkKey(link) {
  const href = link.getAttribute("href");

  if (!href) {
    return "";
  }

  const currentPageName = getCurrentPageName();

  if (href.startsWith("#")) {
    return `${isHomePageName(currentPageName) ? "index.html" : currentPageName}${href}`;
  }

  const url = new URL(href, window.location.href);
  const targetPageName = getPageNameFromPath(url.pathname);

  if (isHomePageName(targetPageName) && url.hash) {
    return `index.html${url.hash}`;
  }

  return targetPageName;
}

function getVisibleHomeSectionId() {
  const marker = Math.min(window.innerHeight * 0.45, 320);
  const sectionIds = ["hjem", "kontakt"];

  return sectionIds.reduce((activeId, sectionId) => {
    const section = document.getElementById(sectionId);

    if (!section) {
      return activeId;
    }

    const rect = section.getBoundingClientRect();
    return rect.top <= marker ? sectionId : activeId;
  }, "hjem");
}

function isHomePage() {
  return isHomePageName(getCurrentPageName());
}

function isHomePageName(pageName) {
  return !pageName || pageName === "index.html";
}

function getCurrentPageName() {
  return getPageNameFromPath(window.location.pathname);
}

function getPageNameFromPath(pathname) {
  return decodeURIComponent(pathname.split("/").pop() || "index.html").toLowerCase();
}

function bindGlobalKeyboard() {
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }

    if (els.contactModal && !els.contactModal.hidden) {
      closeContactModal();
      return;
    }

    closeConfirmationModal();
  });
}

function bindPricingCalculator() {
  const calculator = document.querySelector("[data-pricing-calculator]");
  if (!calculator) {
    return;
  }

  const participantInput = calculator.querySelector("[data-pricing-participants-input]");
  const dayButtons = calculator.querySelectorAll("[data-pricing-day]");
  const participantsNode = calculator.querySelector("[data-pricing-participants]");
  const participantLabelNode = calculator.querySelector("[data-pricing-participant-label]");
  const totalNode = calculator.querySelector("[data-pricing-total]");
  const perParticipantNode = calculator.querySelector("[data-pricing-per-participant]");
  const perDayNode = calculator.querySelector("[data-pricing-per-day]");
  const comparisonNode = calculator.querySelector("[data-pricing-comparison]");
  const groupNoteNode = calculator.querySelector("[data-pricing-group-note]");

  if (!participantInput || !dayButtons.length) {
    return;
  }

  let selectedDays = Number(calculator.querySelector('[data-pricing-day][aria-pressed="true"]')?.dataset.pricingDay || 2);

  const updatePricing = () => {
    const participants = clampNumber(Number(participantInput.value), PRICING.minParticipants, PRICING.maxParticipants);
    const total = PRICING.firstDay + ((selectedDays - 1) * PRICING.extraDay);
    const marketEstimate = participants * selectedDays * PRICING.marketDayRate;
    const difference = marketEstimate - total;
    const position = ((participants - PRICING.minParticipants) / (PRICING.maxParticipants - PRICING.minParticipants)) * 100;

    participantInput.value = String(participants);
    participantInput.style.setProperty("--pricing-position", `${position}%`);
    participantInput.setAttribute("aria-valuetext", getParticipantLabel(participants));
    calculator.classList.toggle("is-coaching-group", participants <= PRICING.coachingThreshold);
    calculator.classList.toggle("is-large-group", participants >= PRICING.largeGroupThreshold);

    dayButtons.forEach((button) => {
      const isSelected = Number(button.dataset.pricingDay) === selectedDays;
      button.classList.toggle("is-active", isSelected);
      button.setAttribute("aria-pressed", String(isSelected));
    });

    setText(participantsNode, participants);
    setText(participantLabelNode, participants === 1 ? "kursist" : "kursister");
    setText(totalNode, formatDkk(total));
    setText(perParticipantNode, formatDkk(total / participants));
    setText(perDayNode, formatDkk(total / participants / selectedDays));
    if (comparisonNode) {
      comparisonNode.classList.toggle("is-positive", difference > 0);
      comparisonNode.classList.toggle("is-neutral", difference <= 0);
      comparisonNode.innerHTML = getPricingComparisonHtml(difference);
    }

    setText(groupNoteNode, getPricingGroupNote(participants));
  };

  participantInput.addEventListener("input", updatePricing);
  dayButtons.forEach((button) => {
    button.addEventListener("click", () => {
      selectedDays = clampNumber(Number(button.dataset.pricingDay), 1, 3);
      updatePricing();
    });
  });

  updatePricing();
}

function getPricingComparisonHtml(difference) {
  if (difference > 0) {
    return `<span class="text-brand">Besparelse</span> på ca. ${formatDkk(difference)} sammenlignet med typiske åbne kursuspladser.`;
  }

  if (difference === 0) {
    return `<span class="text-brand">Samme niveau</span> som typiske åbne kursuspladser - men med indhold tilpasset jer.`;
  }

  return `<span class="text-brand">Besparelsen</span> bliver tydeligere, når flere deltager i samme holdforløb.`;
}

function getPricingGroupNote(participants) {
  if (participants === 1) {
    return "1:1 coaching - intensiv sparring med afsæt i én persons konkrete behov.";
  }

  if (participants <= PRICING.coachingThreshold) {
    return "Meget lille hold - mere coaching end klassisk holdkursus, med god plads til individuel sparring.";
  }

  if (participants === PRICING.recommendedParticipants) {
    return "Anbefalet sweet spot: omkring 10 deltagere.";
  }

  if (participants >= PRICING.largeGroupThreshold) {
    return "Stort hold - stadig samme faste holdpris, typisk med øvelser faciliteret i mindre grupper.";
  }

  if (participants < PRICING.recommendedParticipants) {
    return "Mindre hold - god plads til dialog, sparring og individuelle spørgsmål.";
  }

  return "Stærk teamøkonomi - mange lærer det samme på samme tid.";
}

function getParticipantLabel(participants) {
  return `${participants} ${participants === 1 ? "kursist" : "kursister"}`;
}

function formatDkk(value) {
  return `${Math.round(value).toLocaleString("da-DK")} kr.`;
}

function clampNumber(value, min, max) {
  if (!Number.isFinite(value)) {
    return min;
  }

  return Math.min(max, Math.max(min, value));
}

function setText(node, value) {
  if (node) {
    node.textContent = String(value);
  }
}

function createSupabaseClient() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !window.supabase) {
    return null;
  }

  return window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

async function initializeAgendaDesigner() {
  const defaultRequestType = document.body.dataset.defaultRequestType;
  if (defaultRequestType) {
    state.requestType = defaultRequestType;
  }

  renderLoadingModules();
  renderLoadingOpenCourses();
  renderLoadingFixedCourses();
  renderLoadingOpenCourseVotes();
  renderAgenda();

  if (!supabaseClient) {
    setStatus(CONTACT_FALLBACK_MESSAGE, "error");
    renderModules();
    renderAssistedTopics();
    renderOpenCourses([]);
    renderFixedCourses([]);
    renderOpenCourseVotes([]);
    return;
  }

  const tasks = [];

  if (els.moduleList || els.assistedTopicList) {
    tasks.push(loadModules());
  }

  if (els.openCoursesList || els.fixedCourseList || els.openCourseVoteList) {
    tasks.push(loadCourses());
  }

  await Promise.all(tasks);
}

function bindEvents() {
  els.agendaChoiceButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setRequestType(button.dataset.agendaChoice === "assisted_agenda" ? "assisted_agenda" : "designed_agenda");

      const target = document.getElementById(button.dataset.scrollTarget || "");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  setRequestType(state.requestType);
  if (els.dropzone) {
    els.dropzone.addEventListener("dragover", handleDragOver);
    els.dropzone.addEventListener("dragleave", () => els.dropzone.classList.remove("is-over"));
    els.dropzone.addEventListener("drop", handleDrop);
  }
  if (els.clearAgenda) {
    els.clearAgenda.addEventListener("click", clearAgenda);
  }
  if (els.assistedMessage) {
    syncAssistedMessage();
  }
  els.forms.forEach((form) => {
    form.addEventListener("submit", handleSubmit);
  });
}

async function loadModules() {
  let { data, error } = await queryModules("id,module_code,title,description,duration_minutes,sort_order,is_agenda_topic,is_assisted_topic");

  if (error && /is_agenda_topic|is_assisted_topic/.test(String(error.message || ""))) {
    const fallbackResult = await queryModules("id,module_code,title,description,duration_minutes,sort_order");
    data = (fallbackResult.data || []).map((module) => ({
      ...module,
      is_agenda_topic: true,
      is_assisted_topic: true,
    }));
    error = fallbackResult.error;
  }

  if (error) {
    state.modules = [];
    renderModules();
    renderAssistedTopics();
    setStatus("Agenda-emner kunne ikke hentes fra databasen lige nu.", "error");
    return;
  }

  state.modules = (data || []).map((module) => ({
    ...module,
    is_agenda_topic: module.is_agenda_topic !== false,
    is_assisted_topic: module.is_assisted_topic !== false,
  }));
  renderModules();
  renderAssistedTopics();
  syncAssistedMessage();
}

function queryModules(selectColumns) {
  return supabaseClient
    .from("agenda_modules")
    .select(selectColumns)
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("title", { ascending: true });
}

async function loadCourses() {
  if (!els.openCoursesList && !els.fixedCourseList && !els.openCourseVoteList) {
    return;
  }

  let { data, error } = await queryCourses("id,course_code,title_da,description_da,title_en,description_en,course_type,course_format,is_open_course,is_fixed_course,sort_order");

  if (error && /is_open_course|is_fixed_course/.test(String(error.message || ""))) {
    const fallbackResult = await queryCourses("id,course_code,title_da,description_da,title_en,description_en,course_type,course_format,sort_order");
    data = (fallbackResult.data || []).map((course) => ({
      ...course,
      is_open_course: course.course_type === "open_course",
      is_fixed_course: course.course_type === "open_course",
    }));
    error = fallbackResult.error;
  }

  if (error) {
    renderOpenCourses([]);
    renderFixedCourses([]);
    renderOpenCourseVotes([]);
    return;
  }

  state.courses = (data || []).map((course) => ({
    ...course,
    is_open_course: course.is_open_course === true || (course.is_open_course == null && course.course_type === "open_course"),
    is_fixed_course: course.is_fixed_course === true || (course.is_fixed_course == null && course.course_type === "open_course"),
  }));
  renderOpenCourses(filterVisibleOpenCourses(state.courses));
  renderFixedCourses(filterVisibleFixedCourses(state.courses));
  renderOpenCourseVotes(filterVisibleOpenCourses(state.courses));
}

function queryCourses(selectColumns) {
  return supabaseClient
    .from("course_catalog")
    .select(selectColumns)
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("title_da", { ascending: true });
}

function renderLoadingModules() {
  if (els.moduleCount) {
    els.moduleCount.textContent = "";
  }
  if (els.moduleList) {
    els.moduleList.innerHTML = '<p class="module-empty">Henter emner...</p>';
  }
  if (els.assistedTopicCount && els.assistedTopicList) {
    els.assistedTopicCount.textContent = "";
    els.assistedTopicList.innerHTML = '<p class="module-empty">Henter emner...</p>';
  }
}

function renderLoadingOpenCourses() {
  if (!els.openCoursesList) {
    return;
  }

  els.openCoursesList.innerHTML = '<span class="open-courses-empty">Henter åbne kurser...</span>';
}

function renderLoadingFixedCourses() {
  if (!els.fixedCourseList) {
    return;
  }

  setText(els.fixedCourseCount, "");
  els.fixedCourseList.innerHTML = '<p class="module-empty">Henter faste kurser...</p>';
}

function renderLoadingOpenCourseVotes() {
  if (!els.openCourseVoteList) {
    return;
  }

  setText(els.openCourseVoteCount, "");
  els.openCourseVoteList.innerHTML = '<p class="module-empty">Henter åbne kurser...</p>';
}

function filterVisibleOpenCourses(courses) {
  return courses.filter((course) => {
    const title = `${course.title_da || ""} ${course.title_en || ""}`.toLowerCase();
    return course.is_open_course && !isCertificationCourseTitle(title);
  });
}

function filterVisibleFixedCourses(courses) {
  return courses.filter((course) => {
    const title = `${course.title_da || ""} ${course.title_en || ""}`.toLowerCase();
    return course.is_fixed_course && !isCertificationCourseTitle(title);
  });
}

function isCertificationCourseTitle(title) {
  return /(foundation|advanced|atm|certificering|certification|certificeringskursus|eksamensforberedelse|exam preparation)/.test(title);
}

function renderOpenCourses(courses) {
  if (!els.openCoursesList) {
    return;
  }

  els.openCoursesList.innerHTML = "";

  if (courses.length === 0) {
    const empty = document.createElement("span");
    empty.className = "open-courses-empty";
    empty.textContent = "Kursuskataloget er under opbygning.";
    els.openCoursesList.append(empty);
    return;
  }

  courses.forEach((course) => {
    const item = document.createElement("span");
    item.textContent = course.title_da;
    els.openCoursesList.append(item);
  });
}

function renderFixedCourses(courses) {
  if (!els.fixedCourseList) {
    return;
  }

  els.fixedCourseList.innerHTML = "";
  setText(els.fixedCourseCount, courses.length ? `${courses.length} kurser` : "");

  if (courses.length === 0) {
    const empty = document.createElement("p");
    empty.className = "module-empty";
    empty.textContent = "Kursuskataloget er under opbygning.";
    els.fixedCourseList.append(empty);
    return;
  }

  courses.forEach((course) => {
    const label = document.createElement("label");
    label.className = "fixed-course-card";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = course.id;
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        state.fixedCourseIds.add(course.id);
      } else {
        state.fixedCourseIds.delete(course.id);
      }
      label.classList.toggle("is-selected", checkbox.checked);
    });

    const content = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = course.title_da;
    const description = document.createElement("small");
    description.textContent = course.description_da || "Kursus fra hylden med praktisk indhold og konkrete øvelser.";

    content.append(title, description);
    label.append(checkbox, content);
    els.fixedCourseList.append(label);
  });
}

function renderOpenCourseVotes(courses) {
  if (!els.openCourseVoteList) {
    return;
  }

  els.openCourseVoteList.innerHTML = "";
  setText(els.openCourseVoteCount, courses.length ? `${courses.length} muligheder` : "");

  if (courses.length === 0) {
    const empty = document.createElement("p");
    empty.className = "module-empty";
    empty.textContent = "Listen over åbne kurser er under opbygning.";
    els.openCourseVoteList.append(empty);
    return;
  }

  courses.forEach((course) => {
    const label = document.createElement("label");
    label.className = "fixed-course-card open-course-vote-card";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = course.id;
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        state.openCourseVoteIds.add(course.id);
      } else {
        state.openCourseVoteIds.delete(course.id);
      }
      label.classList.toggle("is-selected", checkbox.checked);
    });

    const content = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = course.title_da;
    const description = document.createElement("small");
    description.textContent = course.description_da || "Kursus under planlægning.";

    content.append(title, description);
    label.append(checkbox, content);
    els.openCourseVoteList.append(label);
  });
}

function getAgendaModules() {
  return state.modules.filter((module) => module.is_agenda_topic !== false);
}

function getAssistedModules() {
  return state.modules.filter((module) => module.is_assisted_topic !== false);
}

function renderModules() {
  const agendaModules = getAgendaModules();
  if (!els.moduleList || !els.moduleCount) {
    return;
  }
  els.moduleCount.textContent = `${agendaModules.length} emner`;
  els.moduleList.innerHTML = "";

  if (agendaModules.length === 0) {
    const empty = document.createElement("p");
    empty.className = "module-empty";
    empty.textContent = "Der er ingen aktive agenda-emner i databasen endnu.";
    els.moduleList.append(empty);
    return;
  }

  agendaModules.forEach((module) => {
    const isSelected = state.agenda.some((item) => item.id === module.id);
    const card = document.createElement("article");
    card.className = "module-card";
    card.draggable = !isSelected;
    card.setAttribute("aria-disabled", String(isSelected));
    card.dataset.moduleId = module.id;

    const copy = document.createElement("div");
    copy.className = "module-copy";

    const heading = document.createElement("div");
    heading.className = "module-heading";

    const title = document.createElement("span");
    title.className = "module-title";
    title.textContent = module.title;
    heading.append(title);

    copy.append(heading);

    if (module.description) {
      const description = document.createElement("p");
      description.className = "module-description";
      description.textContent = module.description;
      copy.append(description);
    }

    const button = document.createElement("button");
    button.className = "small-button";
    button.type = "button";
    button.textContent = isSelected ? "Valgt" : "Tilføj";
    button.disabled = isSelected;
    button.addEventListener("click", () => addModule(module.id));

    card.addEventListener("dragstart", (event) => {
      if (isSelected) {
        event.preventDefault();
        return;
      }

      state.draggedModuleId = module.id;
      card.classList.add("is-dragging");
      event.dataTransfer.effectAllowed = "copy";
      event.dataTransfer.setData("text/plain", module.id);
    });

    card.addEventListener("dragend", () => {
      state.draggedModuleId = null;
      card.classList.remove("is-dragging");
    });

    card.append(copy, button);
    els.moduleList.append(card);
  });
}

function renderAssistedTopics() {
  if (!els.assistedTopicList || !els.assistedTopicCount) {
    return;
  }

  const assistedModules = getAssistedModules();
  els.assistedTopicCount.textContent = `${assistedModules.length} emner`;
  els.assistedTopicList.innerHTML = "";

  if (assistedModules.length === 0) {
    const empty = document.createElement("p");
    empty.className = "module-empty";
    empty.textContent = "Der er ingen aktive hjælpe-emner i databasen endnu.";
    els.assistedTopicList.append(empty);
    return;
  }

  assistedModules.forEach((module) => {
    const label = document.createElement("label");
    label.className = "assisted-topic-card";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "assisted_topics";
    checkbox.value = module.id;
    checkbox.checked = state.assistedTopicIds.has(module.id);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        state.assistedTopicIds.add(module.id);
      } else {
        state.assistedTopicIds.delete(module.id);
      }
      syncAssistedMessage();
    });

    const title = document.createElement("span");
    title.className = "assisted-topic-title";
    title.textContent = module.title;

    label.append(checkbox, title);
    els.assistedTopicList.append(label);
  });
}

function renderAgenda() {
  if (!els.agendaList || !els.emptyAgenda) {
    return;
  }

  els.agendaList.innerHTML = "";
  els.emptyAgenda.hidden = state.agenda.length > 0;

  state.agenda.forEach((module, index) => {
    const item = document.createElement("li");
    item.className = "agenda-item";
    item.draggable = true;
    item.dataset.index = String(index);

    const number = document.createElement("span");
    number.className = "agenda-number";
    number.textContent = String(index + 1);

    const copy = document.createElement("div");
    copy.className = "module-copy";

    const heading = document.createElement("div");
    heading.className = "module-heading";

    const title = document.createElement("span");
    title.className = "module-title";
    title.textContent = module.title;
    heading.append(title);

    copy.append(heading);

    const controls = document.createElement("div");
    controls.className = "agenda-controls";

    const upButton = createIconButton("↑", "Flyt op", () => moveAgendaItem(index, index - 1));
    const downButton = createIconButton("↓", "Flyt ned", () => moveAgendaItem(index, index + 1));
    const removeButton = createIconButton("×", "Fjern", () => removeModule(index), "remove");

    upButton.disabled = index === 0;
    downButton.disabled = index === state.agenda.length - 1;
    controls.append(upButton, downButton, removeButton);

    item.addEventListener("dragstart", (event) => {
      state.draggedAgendaIndex = index;
      item.classList.add("is-dragging");
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", module.id);
    });

    item.addEventListener("dragover", (event) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
    });

    item.addEventListener("drop", (event) => {
      event.preventDefault();
      if (state.draggedAgendaIndex !== null) {
        moveAgendaItem(state.draggedAgendaIndex, index);
        state.draggedAgendaIndex = null;
      }
    });

    item.addEventListener("dragend", () => {
      state.draggedAgendaIndex = null;
      item.classList.remove("is-dragging");
    });

    item.append(number, copy, controls);
    els.agendaList.append(item);
  });
}

function createIconButton(text, label, onClick, extraClass = "") {
  const button = document.createElement("button");
  button.className = `icon-button ${extraClass}`.trim();
  button.type = "button";
  button.textContent = text;
  button.title = label;
  button.setAttribute("aria-label", label);
  button.addEventListener("click", onClick);
  return button;
}

function handleDragOver(event) {
  event.preventDefault();
  els.dropzone.classList.add("is-over");
  event.dataTransfer.dropEffect = state.draggedAgendaIndex === null ? "copy" : "move";
}

function handleDrop(event) {
  event.preventDefault();
  els.dropzone.classList.remove("is-over");

  if (state.draggedModuleId) {
    addModule(state.draggedModuleId);
    state.draggedModuleId = null;
    return;
  }

  if (state.draggedAgendaIndex !== null) {
    moveAgendaItem(state.draggedAgendaIndex, state.agenda.length - 1);
    state.draggedAgendaIndex = null;
  }
}

function addModule(moduleId) {
  const module = getAgendaModules().find((item) => item.id === moduleId);
  if (!module || state.agenda.some((item) => item.id === moduleId)) {
    return;
  }

  setRequestType("designed_agenda");
  state.agenda.push(module);
  setStatus("");
  renderModules();
  renderAgenda();
}

function removeModule(index) {
  state.agenda.splice(index, 1);
  renderModules();
  renderAgenda();
}

function moveAgendaItem(fromIndex, toIndex) {
  if (toIndex < 0 || toIndex >= state.agenda.length || fromIndex === toIndex) {
    return;
  }

  const [item] = state.agenda.splice(fromIndex, 1);
  state.agenda.splice(toIndex, 0, item);
  renderAgenda();
}

function clearAgenda() {
  state.agenda = [];
  setStatus("");
  renderModules();
  renderAgenda();
}

function setRequestType(requestType) {
  if (["assisted_agenda", "fixed_course", "open_course_vote"].includes(requestType)) {
    state.requestType = requestType;
  } else {
    state.requestType = "designed_agenda";
  }
  els.agendaChoiceButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.agendaChoice === state.requestType);
    button.setAttribute("aria-pressed", String(button.dataset.agendaChoice === state.requestType));
  });
  els.modePanels.forEach((panel) => {
    panel.hidden = panel.dataset.agendaModePanel !== state.requestType;
  });
}

let contactModalOpener = null;

function openContactModal() {
  if (!els.contactModal || !els.contactForm) {
    return;
  }

  contactModalOpener = document.activeElement;
  setContactStatus("");
  els.contactModal.hidden = false;
  updateModalOpenState();

  const firstInput = els.contactForm.querySelector("input, textarea, button");
  if (firstInput) {
    firstInput.focus();
  }
}

function closeContactModal() {
  if (!els.contactModal || els.contactModal.hidden) {
    return;
  }

  els.contactModal.hidden = true;
  updateModalOpenState();

  if (contactModalOpener && document.contains(contactModalOpener) && typeof contactModalOpener.focus === "function") {
    contactModalOpener.focus();
  }
  contactModalOpener = null;
}

// Forståelig besked på dansk, når databasen afviser indsendelsen (HTTP 400 m.fl.). Konstraintnavnet står i error.message.
function contactErrorMessage(error) {
  const code = String((error && error.code) || "");
  const text = String((error && error.message) || "");
  const status = Number(error && error.status) || 0;
  const fallback = " eller " + CONTACT_FALLBACK_TEXT;
  if (code === "23514") {
    if (/name_synlig/.test(text)) return "Skriv dit navn med mindst ét bogstav eller ciffer.";
    if (/company_synlig/.test(text)) return "Skriv firma med mindst ét synligt tegn (fx bogstaver, ciffer eller «-»).";
    if (/message_synlig/.test(text)) return "Skriv en besked med mindst ét synligt tegn.";
    if (/email_/.test(text)) return "Tjek, at e-mailadressen er skrevet rigtigt (fx navn@firma.dk).";
    if (/enkeltlinje/.test(text)) return "Navn, firma, e-mail og telefon må kun stå på én linje.";
    if (/laengde/.test(text)) return "En af teksterne er for lang. Forkort den og prøv igen," + fallback;
    if (/consent/.test(text)) return "Sæt kryds ved, at du accepterer at blive kontaktet, før du sender.";
    return "Nogle af oplysningerne blev ikke godkendt. Tjek felterne og prøv igen," + fallback;
  }
  if (code === "PT400" || status === 400) return "Forespørgslen blev afvist. Tjek felterne og prøv igen," + fallback;
  if (code === "PT429" || status === 429) return "Der er mange henvendelser lige nu. Prøv igen om lidt," + fallback;
  return "Beskeden kunne ikke gemmes lige nu. Prøv igen om lidt," + fallback;
}

async function handleContactSubmit(event) {
  event.preventDefault();

  const formData = new FormData(els.contactForm);
  const payload = {
    name: String(formData.get("name") || "").trim(),
    company: String(formData.get("company") || "").trim(),
    email: String(formData.get("email") || "").trim(),
    phone: String(formData.get("phone") || "").trim(),
    message: String(formData.get("message") || "").trim(),
    // Fælde-felt: har et ikke-sigende HTML-navn (hp_f7), så autoudfyldning ikke gætter på det; sendes som kolonnen «website»
    website: String(formData.get("hp_f7") || ""),
    consent_contact: formData.get("consent") === "on",
    status: "new",
  };

  const validationError = validateContactPayload(payload);
  if (validationError) {
    setContactStatus(validationError, "error");
    return;
  }

  if (!supabaseClient) {
    setContactStatus(CONTACT_FALLBACK_MESSAGE, "error");
    return;
  }

  setContactSubmitState(true);

  const { error } = await supabaseClient
    .from("contact_submissions")
    .insert(payload);

  setContactSubmitState(false);

  if (error) {
    setContactStatus(contactErrorMessage(error), "error");
    return;
  }

  els.contactForm.reset();
  setContactStatus("");
  closeContactModal();
  openConfirmationModal([], "contact_request");
}

async function handleSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  setStatus("", "", form);

  const formData = new FormData(form);
  const requestType = getFormRequestType(form);
  const selectedModules = createSubmissionSelection(requestType);
  const agendaTiming = calculateModuleTiming(selectedModules);
  const payload = {
    request_type: requestType,
    name: String(formData.get("name") || "").trim(),
    company: String(formData.get("company") || "").trim(),
    email: String(formData.get("email") || "").trim(),
    message: String(formData.get("message") || "").trim(),
    selected_modules: selectedModules,
    total_duration_minutes: agendaTiming.totalMinutes,
    consent_contact: formData.get("consent") === "on",
    status: "new",
  };

  const validationError = validatePayload(payload);
  if (validationError) {
    setStatus(validationError, "error", form);
    return;
  }

  if (!supabaseClient) {
    setStatus(CONTACT_FALLBACK_MESSAGE, "error", form);
    return;
  }

  setSubmitState(true, form);

  let { error } = await supabaseClient
    .from("agenda_submissions")
    .insert(payload);

  if (error && requestType === "fixed_course" && isFixedCourseRequestTypeError(error)) {
    const fallbackPayload = {
      ...payload,
      request_type: "assisted_agenda",
      message: [
        "Fast kursusforespørgsel.",
        payload.message,
      ].filter(Boolean).join("\n\n"),
    };
    const fallbackResult = await supabaseClient
      .from("agenda_submissions")
      .insert(fallbackPayload);
    error = fallbackResult.error;
  }

  setSubmitState(false, form);

  if (error) {
    setStatus(requestType === "fixed_course" ? "Kursusforespørgslen kunne ikke gemmes lige nu. Prøv igen om lidt, eller " + CONTACT_FALLBACK_TEXT : "Agendaen kunne ikke gemmes lige nu. Prøv igen om lidt, eller " + CONTACT_FALLBACK_TEXT, "error", form);
    return;
  }

  form.reset();
  if (requestType === "assisted_agenda") {
    state.assistedTopicIds.clear();
    renderAssistedTopics();
    syncAssistedMessage();
  } else if (requestType === "fixed_course") {
    state.fixedCourseIds.clear();
    renderFixedCourses(filterVisibleFixedCourses(state.courses));
  } else if (requestType === "open_course_vote") {
    state.openCourseVoteIds.clear();
    renderOpenCourseVotes(filterVisibleOpenCourses(state.courses));
  } else {
    state.agenda = [];
    renderModules();
    renderAgenda();
  }
  setStatus("", "", form);
  openConfirmationModal(selectedModules, requestType);
}

function isFixedCourseRequestTypeError(error) {
  const text = `${error?.message || ""} ${error?.details || ""} ${error?.hint || ""}`.toLowerCase();
  return text.includes("request_type") || text.includes("fixed_course") || text.includes("agenda_submissions_request_type_valid");
}

function getFormRequestType(form) {
  if (form.dataset.requestForm === "assisted_agenda") {
    return "assisted_agenda";
  }

  if (form.dataset.requestForm === "fixed_course") {
    return "fixed_course";
  }

  if (form.dataset.requestForm === "open_course_vote") {
    return "open_course_vote";
  }

  return "designed_agenda";
}

function createSubmissionSelection(requestType) {
  if (requestType === "assisted_agenda") {
    return createAssistedTopicSnapshot();
  }

  if (requestType === "fixed_course") {
    return createFixedCourseSnapshot();
  }

  if (requestType === "open_course_vote") {
    return createOpenCourseVoteSnapshot();
  }

  return createAgendaSnapshot();
}

function setSubmitState(isSubmitting, form = getActiveForm()) {
  const submitButton = form ? form.querySelector("[data-submit-button]") : null;
  if (submitButton) {
    submitButton.disabled = isSubmitting;
    submitButton.textContent = isSubmitting ? "Sender..." : "Send forespørgsel";
  }
}

function setContactSubmitState(isSubmitting) {
  if (!els.contactSubmit) {
    return;
  }

  els.contactSubmit.disabled = isSubmitting;
  els.contactSubmit.textContent = isSubmitting ? "Sender..." : "Send forespørgsel";
}

function createAgendaSnapshot() {
  return state.agenda.map((module, index) => ({
    position: index + 1,
    module_code: module.module_code || "",
    title: module.title,
    duration_minutes: module.duration_minutes || 0,
  }));
}

function createAssistedTopicSnapshot() {
  return getAssistedModules()
    .filter((module) => state.assistedTopicIds.has(module.id))
    .map((module, index) => ({
      position: index + 1,
      module_code: module.module_code || "",
      title: module.title,
      duration_minutes: module.duration_minutes || 0,
    }));
}

function createFixedCourseSnapshot() {
  return state.courses
    .filter((course) => state.fixedCourseIds.has(course.id))
    .map((course, index) => ({
      position: index + 1,
      module_code: course.course_code || "",
      title: course.title_da,
      duration_minutes: 0,
      item_type: "fixed_course",
      course_format: course.course_format || "",
    }));
}

function createOpenCourseVoteSnapshot() {
  return state.courses
    .filter((course) => state.openCourseVoteIds.has(course.id))
    .map((course, index) => ({
      position: index + 1,
      module_code: course.course_code || "",
      title: course.title_da,
      duration_minutes: 0,
      item_type: "open_course_vote",
      course_format: course.course_format || "",
    }));
}

function calculateAgendaTiming() {
  return calculateModuleTiming(state.agenda);
}

function calculateModuleTiming(modules) {
  const moduleMinutes = modules.reduce((sum, module) => {
    const minutes = Number(module.duration_minutes) || 0;
    return sum + Math.max(0, minutes);
  }, 0);

  return {
    moduleMinutes,
    totalMinutes: moduleMinutes,
  };
}

function validatePayload(payload) {
  if (payload.request_type === "designed_agenda" && payload.selected_modules.length === 0) {
    return "Vælg mindst ét emne til agendaen.";
  }

  if (payload.request_type === "fixed_course" && payload.selected_modules.length === 0) {
    return "Vælg mindst ét fast kursus.";
  }

  if (payload.request_type === "open_course_vote" && payload.selected_modules.length === 0) {
    return "Vælg mindst ét åbent kursus, du gerne vil høre mere om.";
  }

  if (payload.request_type === "assisted_agenda" && payload.selected_modules.length === 0 && !payload.message) {
    return "Skriv en kort besked eller vælg mindst ét emne.";
  }

  if (!payload.name || !payload.company || !payload.email) {
    return "Udfyld navn, firma og email.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    return "Skriv en gyldig emailadresse.";
  }

  if (!payload.consent_contact) {
    return "Accepter kontaktfeltet for at sende forespørgslen.";
  }

  return "";
}

function syncAssistedMessage() {
  if (!els.assistedMessage) {
    return;
  }

  const customText = extractAssistedCustomText(els.assistedMessage.value);
  const selectedTitles = getAssistedModules()
    .filter((module) => state.assistedTopicIds.has(module.id))
    .map((module) => module.title);
  const generatedLine = selectedTitles.length
    ? `Jeg er interesseret i at høre om: ${formatDanishList(selectedTitles)}.`
    : "Jeg er interesseret i at høre om:";

  els.assistedMessage.value = customText
    ? `${generatedLine}\n\n${customText}`
    : generatedLine;
}

function extractAssistedCustomText(value) {
  const text = String(value || "");
  const prefix = "Jeg er interesseret i at høre om:";

  if (!text.trim()) {
    return "";
  }

  if (!text.startsWith(prefix)) {
    return text.trim();
  }

  const separatorIndex = text.indexOf("\n\n");
  if (separatorIndex === -1) {
    return "";
  }

  return text.slice(separatorIndex + 2).trim();
}

function formatDanishList(items) {
  if (items.length <= 1) {
    return items[0] || "";
  }

  if (items.length === 2) {
    return `${items[0]} og ${items[1]}`;
  }

  return `${items.slice(0, -1).join(", ")} og ${items[items.length - 1]}`;
}

function validateContactPayload(payload) {
  if (!payload.name || !payload.company || !payload.email || !payload.message) {
    return "Udfyld navn, firma, email og besked.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    return "Skriv en gyldig emailadresse.";
  }

  if (!payload.consent_contact) {
    return "Accepter kontaktfeltet for at sende beskeden.";
  }

  return "";
}

function getActiveForm() {
  return Array.from(els.forms).find((form) => form.dataset.requestForm === state.requestType) || els.forms[0] || null;
}

function setStatus(message, type = "", form = getActiveForm()) {
  const status = form ? form.querySelector("[data-form-status]") : null;
  if (!status) {
    return;
  }

  status.textContent = message;
  status.className = `form-status ${type}`.trim();
}

function setContactStatus(message, type = "") {
  if (!els.contactStatus) {
    return;
  }

  els.contactStatus.textContent = message;
  els.contactStatus.className = `form-status ${type}`.trim();
}

function createConfirmationModal() {
  const backdrop = document.createElement("div");
  backdrop.className = "agenda-modal-backdrop";
  backdrop.hidden = true;
  backdrop.setAttribute("role", "presentation");

  const dialog = document.createElement("div");
  dialog.className = "agenda-modal";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "agenda-modal-title");

  const closeButton = document.createElement("button");
  closeButton.className = "agenda-modal-close";
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Luk besked");
  closeButton.textContent = "×";
  closeButton.addEventListener("click", closeConfirmationModal);

  const title = document.createElement("h3");
  title.id = "agenda-modal-title";
  title.textContent = "Tak - din agenda er registreret";

  const message = document.createElement("p");
  message.textContent = "Tak for dit agendaønske. Jeg vender tilbage til dig snarest muligt.";

  const list = document.createElement("ol");
  list.className = "agenda-modal-list";

  const footerButton = document.createElement("button");
  footerButton.className = "agenda-modal-button";
  footerButton.type = "button";
  footerButton.textContent = "Luk";
  footerButton.addEventListener("click", closeConfirmationModal);

  dialog.append(closeButton, title, message, list, footerButton);
  backdrop.append(dialog);
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) {
      closeConfirmationModal();
    }
  });
  document.body.append(backdrop);

  return { backdrop, dialog, title, message, list, closeButton };
}

function openConfirmationModal(selectedModules, requestType = "designed_agenda") {
  confirmationModal.list.innerHTML = "";

  if (requestType === "contact_request") {
    confirmationModal.title.textContent = "Tak - din besked er sendt";
    confirmationModal.message.textContent = "Tak for din besked. Jeg vender tilbage til dig snarest muligt.";
    confirmationModal.list.hidden = true;
  } else if (requestType === "assisted_agenda") {
    confirmationModal.title.textContent = "Tak - din forespørgsel er registreret";
    confirmationModal.message.textContent = "Tak for din besked. Jeg vender tilbage til dig snarest muligt og hjælper med at bygge en agenda, der passer til jer.";
    confirmationModal.list.hidden = true;
  } else if (requestType === "fixed_course") {
    confirmationModal.title.textContent = "Tak - din kursusforespørgsel er registreret";
    confirmationModal.message.textContent = "Tak for din forespørgsel. Jeg vender tilbage, så vi kan tale om format, deltagere og datoer.";
    confirmationModal.list.hidden = false;
  } else if (requestType === "open_course_vote") {
    confirmationModal.title.textContent = "Tak - dit kursusønske er registreret";
    confirmationModal.message.textContent = "Tak for din interesse. Jeg bruger ønskerne til at prioritere kommende åbne kurser.";
    confirmationModal.list.hidden = false;
  } else {
    confirmationModal.title.textContent = "Tak - din agenda er registreret";
    confirmationModal.message.textContent = "Tak for dit agendaønske. Jeg vender tilbage til dig snarest muligt.";
    confirmationModal.list.hidden = false;
  }

  selectedModules.forEach((module) => {
    const item = document.createElement("li");
    const title = document.createElement("span");
    title.textContent = module.title;
    item.append(title);

    confirmationModal.list.append(item);
  });

  confirmationModal.backdrop.hidden = false;
  updateModalOpenState();
  confirmationModal.closeButton.focus();
}

function closeConfirmationModal() {
  if (!confirmationModal || confirmationModal.backdrop.hidden) {
    return;
  }

  confirmationModal.backdrop.hidden = true;
  updateModalOpenState();
}

function updateModalOpenState() {
  const isContactOpen = els.contactModal && !els.contactModal.hidden;
  const isConfirmationOpen = confirmationModal && !confirmationModal.backdrop.hidden;
  document.body.classList.toggle("agenda-modal-open", Boolean(isContactOpen || isConfirmationOpen));
}
