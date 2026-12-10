(function () {
  'use strict';
  var root = document.getElementById('pct-app');
  if (!root || root.dataset.tool !== 'epbva') return;
  var PART = Number(root.dataset.part);
  var PARTS = {
    1: { name: 'Ækvivalenspartitionering (EP)', file: 'aekvivalenspartitionering.html' },
    2: { name: 'EP med Each Choice-dækning', file: 'aekvivalenspartitionering-each-choice.html' },
    3: { name: '2-værdi BVA', file: 'graensevaerdianalyse.html' },
    4: { name: '3-værdi BVA', file: 'graensevaerdianalyse-3-vaerdi.html' },
    5: { name: 'Risikobaseret EP og BVA med PRAM', file: 'graensevaerdianalyse-pram.html' }
  };
  var CONF = PARTS[PART];
  if (!CONF) return;
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Udsnittets venstre kant, top og størrelse er målt ved 480 px billedbredde.
  var WELCOME_PHOTOS = {
    1: { src: 'images/demant-kursus-2026-05-aebler-i-vand-960.webp', crop: [54, 100, 360], alt: 'Røde æbler flyder i vand i en glasskål ved vinduet.' },
    2: { src: 'images/demant-kursus-2026-14-samtale-ved-bord-960.webp', crop: [0, 222, 198], alt: 'Hænder skriver noter ved et kursusbord med glas og krus.' },
    3: { src: 'images/1770061970585-960.webp', crop: [168, 373, 230], alt: 'En åben notesbog og en pen ligger på kursusbordet.' },
    4: { src: 'images/demant-kursus-2026-04-deltagere-ved-bord-960.webp', crop: [230, 217, 245], alt: 'En hånd skriver med en pen ved siden af notesblokke og et blåt krus.' },
    5: { src: 'images/1770061972896-960.webp', crop: [140, 330, 180], alt: 'Hænder peger på håndskrevne noter på et flipchart med farvede tuscher.' }
  };

  var ELEMENTS = {
    aktivitet: { name: 'Aktivitet', kind: 'input', ordered: false, parts: [
      { id: 'vand', name: 'På vand', valid: true, rep: 'Kajakroning', eg: ['Kajakroning', 'Sejlads', 'Surfing'], result: 'Sikkerhedsplan kræves' },
      { id: 'land', name: 'På land', valid: true, rep: 'Vandring', eg: ['Vandring', 'Cykling', 'Ridning'], result: 'Ingen ekstra bilag' },
      { id: 'luft', name: 'I luften', valid: true, rep: 'Paragliding', eg: ['Paragliding', 'Ballonflyvning'], result: 'Flyvetilladelse kræves' },
      { id: 'inde', name: 'Indendørs', valid: false, rep: 'Bowling', eg: ['Bowling', 'Fitness'], result: 'Afvises: aktiviteten støttes ikke' }
    ] },
    beloeb: { name: 'Ansøgt beløb', unit: 'kr.', kind: 'input', ordered: true, step: 1, parts: [
      { id: 'under', name: 'Under 10.000 kr.', valid: false, max: 9999, rep: 5000, result: 'Afvises', expected: 'Ansøgningen afvises med besked om mindstebeløbet på 10.000 kr.' },
      { id: 'alm', name: '10.000-500.000 kr.', valid: true, min: 10000, max: 500000, rep: 300000, result: 'Almindelig sagsbehandling', expected: 'Ansøgningen registreres og går til almindelig sagsbehandling.' },
      { id: 'udv', name: '500.001-2.000.000 kr.', valid: true, min: 500001, max: 2000000, rep: 620000, result: 'Udvidet kontrol', expected: 'Ansøgningen registreres og går til udvidet kontrol.' },
      { id: 'over', name: 'Over 2.000.000 kr.', valid: false, min: 2000001, rep: 3000000, result: 'Afvises', expected: 'Ansøgningen afvises med besked om loftet på 2.000.000 kr.' }
    ] },
    frist: { name: 'Dag for modtagelse', unit: 'dag', kind: 'input', ordered: true, step: 1, parts: [
      { id: 'inden', name: 'Inden fristen', valid: true, max: 14, rep: 7, result: 'Ansøgningen opdateres' },
      { id: 'efter', name: 'Fristen overskredet', valid: false, min: 15, rep: 20, result: 'Afvisningsbrev sendes' }
    ] },
    behandling: { name: 'Behandling', kind: 'output', ordered: false, parts: [
      { id: 'afvist', name: 'Afvist' }, { id: 'alm', name: 'Almindelig sagsbehandling' }, { id: 'udv', name: 'Udvidet kontrol' }
    ] }
  };
  var ACT = ELEMENTS.aktivitet;
  var AMOUNT = ELEMENTS.beloeb;
  var DEADLINE = ELEMENTS.frist;
  /* Risiciene ved de tre beløbsgrænser i risikoanalysen (del 5), i samme rækkefølge som grænserne.
     s og e er teamets vurdering af sandsynlighed og effekt på skalaen 1-5; sT og eT er begrundelserne.
     Tallene for udvidet kontrol er de samme som for beløbsgrænsen i PCT del 3. */
  var RISKS = [
    { id: 'min', name: 'Mindstebeløbet', short: 'Mindstebeløb',
      why: 'En ansøgning under mindstebeløbet bliver behandlet, selv om den skal afvises.',
      s: 2, sT: 'Reglen er ikke ændret, men den ligger i samme kode som den nye grænse.',
      e: 2, eT: 'Sagsbehandleren opdager den for lille ansøgning. Det koster lidt ekstra arbejde.' },
    { id: 'udv', name: 'Udvidet kontrol', short: 'Udvidet kontrol',
      why: 'En ansøgning over 500.000 kr. slipper uden om den udvidede kontrol.',
      s: 4, sT: 'Reglen er ny, og koden er skrevet om i denne release.',
      e: 5, eT: 'EU-midler udbetales uden kontrol og kan blive krævet tilbage.' },
    { id: 'loft', name: 'Loftet for tilskud', short: 'Loftet',
      why: 'En ansøgning over loftet bliver behandlet, selv om den skal afvises.',
      s: 2, sT: 'Reglen er ikke ændret, men den ligger i samme kode som den nye grænse.',
      e: 4, eT: 'STYR kan komme til at give tilsagn om mere, end ordningen tillader.' }
  ];
  // Risikoklasser efter risikoprioritet (RPN = S x E, 1-25). De samme som i PCT del 3.
  var RISK_CLASS = {
    high: { name: 'Høj', range: '12-25' },
    mid: { name: 'Middel', range: '5-11' },
    low: { name: 'Lav', range: '1-4' }
  };
  var NOTES = ['Kajakroning', 'Vandring', 'Paragliding', 'Bowling', 'Sejlads', 'Ridning', 'Ballonflyvning', 'Surfing'];
  var DEMO = ['Kajakroning', 'Sejlads', 'Vandring', 'Bowling'];
  function partOf(el, value) {
    return el.parts.find(function (p) { return el.ordered ? (p.min == null || value >= p.min) && (p.max == null || value <= p.max) : p.eg && p.eg.indexOf(value) >= 0; });
  }
  function streger(el) { return el.parts.slice(1).map(function (p, i) { return { left: el.parts[i].max, right: p.min }; }); }
  function unique(list) { return Array.from(new Set(list)); }
  function twoValue(el) { return unique(streger(el).flatMap(function (s) { return [s.left, s.right]; })).sort(function (a, b) { return a - b; }); }
  function threeValue(el) { return unique(twoValue(el).flatMap(function (n) { return [n - el.step, n, n + el.step]; })).sort(function (a, b) { return a - b; }); }
  function covered(el, values) { return unique(values.map(function (v) { return partOf(el, v); }).filter(Boolean).map(function (p) { return p.id; })).length; }
  function fmt(n) { return Number(n).toLocaleString('da-DK'); }
  function money(n) { return fmt(n) + ' kr.'; }
  function pctOf(n, total) { return total ? Math.round(n * 100 / total) : 0; }
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null && c !== false) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function sv(tag, attrs, parent) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(svg, x, y, value, cls, anchor) {
    var t = sv('text', { x: x, y: y, 'class': cls || 'epb-hand', 'text-anchor': anchor || 'middle' }, svg);
    t.textContent = value;
    return t;
  }
  var figId = 0;
  function canvas(width, height, label, interactive) {
    var id = 'epb-' + (++figId);
    var svg = sv('svg', { viewBox: '0 0 ' + width + ' ' + height, 'class': 'epb-svg', role: interactive ? 'group' : 'img', 'aria-label': label });
    var defs = sv('defs', {}, svg);
    defs.innerHTML = '<filter id="' + id + '-rough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4.5" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<pattern id="' + id + '-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#fde8ec"/><path d="M0 0V8" stroke="#f3b6c3" stroke-width="3"/></pattern>';
    return { svg: svg, rough: 'url(#' + id + '-rough)', hatch: 'url(#' + id + '-hatch)' };
  }
  function pickable(el, label, key, action) {
    el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', label); el.setAttribute('data-k', key);
    el.addEventListener('click', action);
    el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); action(); } });
    return el;
  }

  var PHASES = [
    { id: 'understand', name: 'Forstå', desc: 'Partitioner, gyldige værdier og negative test' },
    { id: 'find', name: 'Find', desc: 'Find partitionerne og deres egenskaber' },
    { id: 'cover', name: 'Dækning', desc: 'Se, hvad der tæller i dækningen' },
    { id: 'use', name: 'Brug resultatet', desc: 'Vælg testdata og lav test' }
  ];
  var EP_STEPS = [
    ['sort', 'Sortér værdierne', 'understand'], ['valid', 'Gyldige og ugyldige partitioner', 'understand'],
    ['positive', 'Positive og negative test', 'understand'], ['find', 'Find partitionerne i reglerne', 'find'],
    ['types', 'Typer af partitioner', 'find'], ['coverage', 'Dækning i EP', 'cover'],
    ['values', 'Vælg testværdier', 'use'], ['testcase', 'Test og opskriften', 'use']
  ];
  var PART_STEPS = {
    1: EP_STEPS,
    2: [
      ['sets', 'To sæt af partitioner', 'understand'], ['each-min', 'Én test dækker flere partitioner', 'understand'],
      ['each-demo', 'Dækning med Each Choice', 'cover'], ['each-build', 'Lav test', 'use'],
      ['outputs', 'Tjek outputpartitionerne', 'use'], ['each-defect', 'En defekt i releasen', 'use'], ['recipe', 'Opskriften', 'use']
    ],
    3: [
      ['cut', 'Sæt stregen på tallinjen', 'understand'], ['boundary', 'Find grænseværdierne', 'find'],
      ['bva-coverage', 'Dækning med 2-værdi BVA', 'cover'], ['amount-defect', 'En defekt ved grænsen', 'use'],
      ['bva-results', 'Fra grænseværdi til test', 'use'], ['recipe', 'Opskriften', 'use']
    ],
    4: [
      ['neighbours', 'Grænseværdien og dens naboer', 'understand'], ['bva-coverage', 'Dækning med 3-værdi BVA', 'cover'],
      ['day-defect', 'En defekt, som 2-værdi BVA overser', 'use'], ['impossible', 'Når en værdi virker umulig', 'use'],
      ['bva-results', 'Fra grænseværdi til test', 'use'], ['recipe', 'Opskriften', 'use']
    ],
    5: [
      ['rpn', 'Risikoanalysen', 'risk'], ['effort', 'Fra risikoprioritet til testteknik', 'choose'],
      ['depth', 'Vælg testteknik ved hver grænse', 'choose'], ['defect5', 'En defekt i releasen', 'use'],
      ['recipe', 'Opskriften på risikobaseret EP og BVA', 'use']
    ]
  };
  // Del 5 er en kort udgave af PCT del 3: Risikoanalysen er lavet på forhånd, og vægten ligger på valget af testteknik.
  if (PART === 5) PHASES = [
    { id: 'risk', name: 'Risikoanalyse', desc: 'Se teamets risikoanalyse af de tre grænser, og beregn en risikoprioritet.' },
    { id: 'choose', name: 'Vælg testteknik', desc: 'Lad risikoklassen afgøre, om en grænse testes med kun EP, EP + 2-værdi BVA eller EP + 3-værdi BVA.' },
    { id: 'use', name: 'Brug resultatet', desc: 'Se, om dine valg finder defekten, og få opskriften med hjem.' }
  ];
  PHASES = PHASES.filter(function (phase) { return PART_STEPS[PART].some(function (d) { return d[2] === phase.id; }); });
  var STEP_DEFS = [{ id: 'intro', no: 0, name: 'Velkommen', phase: 'intro' }].concat(PART_STEPS[PART].map(function (d, i) {
    return { id: d[0], no: i + 1, name: d[1], phase: d[2] };
  }));
  var LAST_NO = STEP_DEFS.length - 1;
  var INTRO_PAGES = ['welcome', 'case', 'terms', 'plan'];
  var KEY = 'epbva-styr-v1-del' + PART;
  var MAX_AGE = 60 * 60 * 1000;
  function fresh() {
    return { step: 'intro', ip: 0, sort: {}, sortChecked: false, selected: '', valid: '', positive: {}, positiveChecked: false, find: '', types: {}, typesChecked: false, demo: [], values: [],
      answers: {}, pendingAnswers: {}, scopeValues: [], depths: {}, depthChecked: false, cut: '', eachDemo: [], cases: [], activity: '', amount: '', showOptimization: false, hideRedundantCases: false };
  }
  function pageCount(id) { return id === 'intro' ? INTRO_PAGES.length : id === 'testcase' || id === 'each-build' ? 2 : 1; }
  function lastPage() { return st.step === STEP_DEFS[LAST_NO].id && st.ip === pageCount(st.step) - 1; }
  function load() {
    var d = fresh();
    try {
      var s = JSON.parse(sessionStorage.getItem(KEY));
      if (s && typeof s.savedAt === 'number' && Date.now() >= s.savedAt && Date.now() - s.savedAt < MAX_AGE) {
        Object.keys(d).forEach(function (k) { if (s[k] != null && typeof s[k] === typeof d[k] && Array.isArray(s[k]) === Array.isArray(d[k])) d[k] = s[k]; });
      }
    } catch (e) { /* Lagring kan være slået fra. */ }
    return d;
  }
  function clearSaved() { try { sessionStorage.removeItem(KEY); } catch (e) { /* Ingen lagring. */ } }
  var st = load();
  if (!STEP_DEFS.some(function (d) { return d.id === st.step; }) || !Number.isInteger(st.ip) || st.ip < 0 || st.ip >= pageCount(st.step) || lastPage()) { clearSaved(); st = fresh(); }
  if (PART === 2 && isInvalidPartition(ACT, st.activity) && isInvalidPartition(AMOUNT, st.amount)) st.amount = '';
  st.values = st.values.filter(Number.isSafeInteger);
  st.demo = st.demo.filter(function (v) { return DEMO.indexOf(v) >= 0; });
  var finished = false;
  var msg = null;
  function save() { if (!finished) try { st.savedAt = Date.now(); sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* Ingen lagring. */ } }
  window.addEventListener('pageshow', function (ev) {
    if (!ev.persisted) return;
    var gone = true;
    try { gone = !sessionStorage.getItem(KEY); } catch (e) { /* Ingen lagring. */ }
    if (finished || gone) location.reload();
  });
  function say(value, kind) { msg = { text: value, kind: kind || 'info' }; }
  function fbNode() { return h('p', { 'class': 'pct-fb' + (msg ? ' is-' + msg.kind : ''), role: 'status', 'aria-live': 'polite', text: msg ? msg.text : '' }); }
  function btn(label, action, opts) {
    opts = opts || {};
    return h('button', { type: 'button', 'class': 'pct-btn' + (opts.kind ? ' pct-btn-' + opts.kind : '') + (opts.wrong ? ' pct-answer-wrong' : ''), 'data-k': opts.k || label, disabled: opts.disabled, 'aria-pressed': opts.pressed == null ? null : String(opts.pressed), onclick: action }, [label]);
  }
  function change(action) { action(); save(); render(); }
  function meter(n, total, unit) {
    var p = pctOf(n, total);
    return h('div', { 'class': 'pct-meter' + (n === total ? ' is-full' : '') }, [
      h('span', { 'class': 'pct-meter-bar', 'aria-hidden': 'true' }, [h('span', { style: 'width:' + p + '%' })]),
      h('span', { 'class': 'pct-meter-text', role: 'status' }, ['Dækning: ', h('strong', { text: n + ' af ' + total + ' ' + unit }), ' = ' + p + ' %'])
    ]);
  }
  function coverCard(rows) {
    var kids = [];
    rows.forEach(function (r) { kids.push(h('dt', { text: r[0] }), h('dd', { text: r[1] })); });
    return h('dl', { 'class': 'pct-cover' }, kids);
  }
  function infoBox(head, nodes) { return h('aside', { 'class': 'pct-info' }, [h('p', { 'class': 'pct-info-head', text: head })].concat(nodes)); }
  function closeMore() {
    root.querySelectorAll('.pct-more.is-open').forEach(function (e) { e.classList.remove('is-open'); e.firstChild.setAttribute('aria-expanded', 'false'); });
  }
  function more(html, label) {
    var box = h('div', { 'class': 'pct-more' });
    var b = h('button', { type: 'button', 'class': 'pct-more-btn', 'aria-expanded': 'false', onclick: function (ev) {
      ev.stopPropagation(); var on = !box.classList.contains('is-open'); closeMore(); box.classList.toggle('is-open', on); b.setAttribute('aria-expanded', String(on));
    } }, [label || 'Uddybning']);
    box.append(b, h('div', { 'class': 'pct-more-body', html: html, onclick: function (ev) { ev.stopPropagation(); } }));
    return box;
  }
  function extra(label, html) { return h('div', { 'class': 'pct-has-more pct-point-line' }, [more(html, label)]); }
  function point(html) { return extra('Pointen', '<strong>Pointen:</strong> ' + html); }

  root.innerHTML = '';
  root.classList.add('epb-app');
  var elA = h('div', { 'class': 'pct-a' });
  var elFig = h('div', { 'class': 'pct-figure epb-figure' });
  var elB = h('div', { 'class': 'pct-b' });
  var elNav = h('div', { 'class': 'pct-nav' });
  var elStage = h('div', { 'class': 'pct-stage epb-stage' }, [elA, elFig, elB, elNav]);
  var elSteps = h('div', { 'class': 'pct-steps', role: 'navigation', 'aria-label': 'Trin i gennemgangen' });
  var elTrack = h('div', { 'class': 'pct-track' }, [h('p', { 'class': 'pct-track-label', text: 'Processen' }), h('p', { 'class': 'pct-track-hint', text: 'Del ' + PART + ' af 5: ' + CONF.name + ' i ' + LAST_NO + ' trin.' }), elSteps]);
  var elOverBody = h('div', { 'class': 'pct-over-body' });
  var elOverClose = btn('Luk', closeOver, { k: 'over-close' });
  elOverClose.classList.add('pct-over-close');
  var elOver = h('div', { 'class': 'pct-over', role: 'dialog', 'aria-modal': 'true', hidden: true, onclick: function (e) { if (e.target === elOver) closeOver(); } }, [h('div', { 'class': 'pct-over-box' }, [elOverClose, elOverBody])]);
  var elConfirmNo = btn('Nej, fortsæt', closeConfirm, { k: 'restart-no', kind: 'ghost' });
  var elConfirm = h('div', { 'class': 'pct-over pct-confirm', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'pct-confirm-title', hidden: true }, [h('div', { 'class': 'pct-over-box pct-confirm-box' }, [
    h('h2', { id: 'pct-confirm-title', text: 'Start del ' + PART + ' helt forfra?' }),
    h('p', { text: 'Det, du har lavet i denne del, bliver slettet, og du kommer tilbage til første side.' }),
    h('div', { 'class': 'pct-row' }, [btn('Ja, start forfra', function () { closeConfirm(); clearSaved(); st = fresh(); go('intro'); }, { k: 'restart-yes' }), elConfirmNo])
  ])]);
  root.append(elStage, elTrack, elOver, elConfirm);
  var overFrom = null;
  var confirmFrom = null;
  function openOver(nodes, label) {
    closeMore(); overFrom = document.activeElement; elOverBody.replaceChildren.apply(elOverBody, nodes);
    elOver.setAttribute('aria-label', label); elOver.hidden = false; document.documentElement.classList.add('pct-noscroll'); elOverClose.focus();
  }
  function closeOver() {
    if (elOver.hidden) return;
    elOver.hidden = true; document.documentElement.classList.remove('pct-noscroll');
    if (overFrom && document.contains(overFrom)) overFrom.focus(); overFrom = null;
  }
  function openConfirm() {
    closeMore(); confirmFrom = document.activeElement; elConfirm.hidden = false; document.documentElement.classList.add('pct-noscroll'); elConfirmNo.focus();
  }
  function closeConfirm() {
    if (elConfirm.hidden) return;
    elConfirm.hidden = true; document.documentElement.classList.remove('pct-noscroll');
    if (confirmFrom && document.contains(confirmFrom)) confirmFrom.focus(); confirmFrom = null;
  }
  document.addEventListener('click', closeMore);
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { closeMore(); closeOver(); closeConfirm(); }
    var dialog = !elConfirm.hidden ? elConfirm : !elOver.hidden ? elOver : null;
    if (ev.key !== 'Tab' || !dialog) return;
    var nodes = Array.from(dialog.querySelectorAll('button, [href], input, [tabindex="0"]')).filter(function (e) { return !e.disabled && e.getClientRects().length; });
    var first = nodes[0], last = nodes[nodes.length - 1];
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  });
  function go(id, ip) {
    closeOver(); closeMore(); msg = null; st.step = id; st.ip = ip || 0; save(); render();
    window.scrollTo({ top: 0, behavior: REDUCED ? 'instant' : 'smooth' });
    var head = elA.querySelector('h2'); if (head) { head.setAttribute('tabindex', '-1'); head.focus({ preventScroll: true }); }
  }
  function step(dir) {
    var ip = st.ip + dir;
    if (ip >= 0 && ip < pageCount(st.step)) return go(st.step, ip);
    var i = STEP_DEFS.findIndex(function (d) { return d.id === st.step; }) + dir;
    if (i >= 0 && i < STEP_DEFS.length) go(STEP_DEFS[i].id, dir < 0 ? pageCount(STEP_DEFS[i].id) - 1 : 0);
  }
  function finishPart() { clearSaved(); finished = true; location.href = 'testteknikker.html'; }

  function tree(opts) {
    opts = opts || {};
    var namesOnly = Boolean(opts.pick);
    var showExamples = opts.terms || opts.examples;
    var boxHeight = namesOnly ? 65 : showExamples ? 110 : 88;
    var label = 'Dataelementet Aktivitet med fire ligeværdige partitioner på samme linje.';
    if (!namesOnly) label += ' Indendørs er ugyldig.';
    var c = canvas(720, opts.covered || opts.terms ? 365 : 175 + boxHeight, label, namesOnly);
    var s = c.svg;
    s.classList.add('epb-tree');
    sv('rect', { x: 275, y: 30, width: 170, height: 54, rx: 5, 'class': 'epb-box', filter: c.rough }, s);
    text(s, 360, 67, ACT.name, 'epb-hand epb-root-name');
    if (opts.terms) text(s, 360, 20, 'Dataelement', 'epb-small');
    sv('path', { d: 'M360 85V118 M90 118H630', 'class': 'epb-line', filter: c.rough }, s);
    ACT.parts.forEach(function (p, i) {
      var x = 90 + i * 180;
      sv('path', { d: 'M' + x + ' 118 C' + (x - 1) + ' 132 ' + (x + 1) + ' 145 ' + x + ' 159', 'class': 'epb-line' }, s);
      var g = sv('g', { 'class': 'epb-leaf' + (!namesOnly && !p.valid ? ' epb-invalid' : '') + (opts.selected === p.id ? ' epb-picked' : '') + (opts.wrong === p.id ? ' epb-answer-wrong' : '') }, s);
      sv('rect', { x: x - 82, y: 160, width: 164, height: boxHeight, rx: 7, 'class': 'epb-box', filter: c.rough }, g);
      text(g, x, 202, p.name, 'epb-hand epb-part-name');
      if (showExamples) text(g, x, 234, 'fx ' + p.rep.toLowerCase(), 'epb-small epb-part-example');
      if (!namesOnly) text(g, x, showExamples ? 257 : 231, p.valid ? 'gyldig' : 'ugyldig', 'epb-small');
      if (opts.covered && opts.covered[p.id]) {
        sv('ellipse', { cx: x, cy: 215, rx: 86, ry: 63, transform: 'rotate(-3 ' + x + ' 215)', 'class': 'epb-test-ring' }, g);
        text(g, x, 309, 'TEST:', 'epb-test');
        text(g, x, 339, opts.covered[p.id].toLowerCase(), 'epb-test');
      }
      if (opts.pick) { pickable(g, p.name, 'partition-' + p.id, function () { opts.pick(p); }); g.setAttribute('aria-pressed', String(opts.selected === p.id)); }
      if (opts.dropTarget) opts.dropTarget(g, p);
    });
    if (opts.terms) {
      text(s, 360, 310, 'Sæt af partitioner: alle fire kasser', 'epb-small');
      text(s, 360, 347, 'Partition: hver enkelt kasse', 'epb-small');
    }
    return s;
  }
  function numberLine(values, variant) {
    values = values || []; variant = variant || 'C';
    var box = h('div', { 'class': 'epb-numberline' });
    var valueRows = Math.max.apply(null, [1].concat(AMOUNT.parts.map(function (p) { return values.filter(function (n) { return partOf(AMOUNT, n).id === p.id; }).length; })));
    var c = canvas(920, values.length ? 365 + (valueRows - 1) * 44 : 310, 'Tallinje for Ansøgt beløb. Partitionernes behandling står over linjen. Værdier står på hver side af stregerne. Linjen er ikke i målestok.');
    var s = c.svg;
    var xs = variant === 'A' ? [20, 170, 390, 700] : [20, 160, 370, 570, 700];
    var names = variant === 'A' ? ['Afvises', 'Almindelig sagsbehandling', 'Udvidet kontrol'] : ['Afvises', 'Almindelig sagsbehandling', 'Udvidet kontrol', 'Afvises'];
    names.forEach(function (name, i) {
      sv('rect', { x: xs[i], y: 91, width: xs[i + 1] - xs[i], height: 26, fill: i === 0 || (i === names.length - 1 && variant !== 'A') ? c.hatch : '#dcefd6' }, s);
      var mid = (xs[i] + xs[i + 1]) / 2;
      if (name === 'Almindelig sagsbehandling') { text(s, mid, 57, 'Almindelig'); text(s, mid, 79, 'sagsbehandling'); }
      else text(s, mid, 76, name);
      if (i > 0) {
        sv('path', { d: 'M' + xs[i] + ' 86V156', 'class': 'epb-line epb-boundary-line' }, s);
        var left = streger(AMOUNT)[i - 1].left, right = streger(AMOUNT)[i - 1].right;
        if (variant === 'B' && i === 2) right = left;
        var leftValue = text(s, xs[i] - 12, 146, fmt(left), 'epb-val epb-boundary-value', 'end');
        var rightValue = text(s, xs[i] + 44, 146, fmt(right), 'epb-val epb-boundary-value', 'end');
        leftValue.setAttribute('transform', 'rotate(-90 ' + (xs[i] - 12) + ' 146)');
        rightValue.setAttribute('transform', 'rotate(-90 ' + (xs[i] + 44) + ' 146)');
      }
    });
    sv('path', { d: 'M14 120H708 M700 113L708 120L700 127', 'class': 'epb-line', filter: c.rough }, s);
    sv('rect', { x: 724, y: 49, width: 184, height: 37, rx: 3, 'class': 'epb-box' }, s);
    text(s, 816, 75, 'Behandling', 'epb-small');
    sv('rect', { x: 724, y: 128, width: 184, height: 67, rx: 3, 'class': 'epb-box' }, s);
    text(s, 816, 154, 'Ansøgt beløb,', 'epb-small');
    text(s, 816, 181, 'hele kr.', 'epb-small');
    AMOUNT.parts.forEach(function (p, i) {
      var own = values.filter(function (n) { return partOf(AMOUNT, n).id === p.id; });
      if (!own.length) return;
      var mid = (xs[i] + xs[i + 1]) / 2;
      own.forEach(function (n, j) {
        text(s, mid, 340 + j * 44, fmt(n), 'epb-test');
      });
    });
    box.appendChild(h('div', { 'class': 'epb-line-wide' }, [s]));
    var closeups = h('div', { 'class': 'epb-line-mobile', role: 'group', 'aria-label': 'Tallinjen vist som læsbare udsnit omkring hver grænse' });
    streger(AMOUNT).slice(0, variant === 'A' ? 2 : 3).forEach(function (cut, i) {
      var nearby = values.filter(function (n) { var p = partOf(AMOUNT, n); return p === AMOUNT.parts[i] || p === AMOUNT.parts[i + 1]; });
      var localRows = Math.max(values.filter(function (n) { return partOf(AMOUNT, n) === AMOUNT.parts[i]; }).length, values.filter(function (n) { return partOf(AMOUNT, n) === AMOUNT.parts[i + 1]; }).length);
      var m = canvas(330, 152 + localRows * 36, names[i] + ' til venstre; ' + names[i + 1] + ' til højre. ' + fmt(cut.left) + ' og ' + fmt(variant === 'B' && i === 1 ? cut.left : cut.right) + ' på hver side af stregen.');
      [names[i], names[i + 1]].forEach(function (name, j) {
        var x = j ? 250 : 80;
        if (name === 'Almindelig sagsbehandling') { text(m.svg, x, 28, 'Almindelig'); text(m.svg, x, 49, 'sagsbehandling'); }
        else text(m.svg, x, 43, name);
        sv('rect', { x: j ? 165 : 10, y: 61, width: 155, height: 22, fill: name === 'Afvises' ? m.hatch : '#dcefd6' }, m.svg);
      });
      sv('path', { d: 'M8 87H323 M315 80L323 87L315 94', 'class': 'epb-line', filter: m.rough }, m.svg);
      sv('path', { d: 'M165 57V131', 'class': 'epb-line epb-boundary-line' }, m.svg);
      text(m.svg, 155, 118, fmt(cut.left), 'epb-val', 'end'); text(m.svg, 175, 118, fmt(variant === 'B' && i === 1 ? cut.left : cut.right), 'epb-val', 'start');
      [AMOUNT.parts[i], AMOUNT.parts[i + 1]].forEach(function (p, side) {
        nearby.filter(function (n) { return partOf(AMOUNT, n) === p; }).forEach(function (n, j) {
          text(m.svg, side ? 250 : 80, 155 + j * 36, fmt(n), 'epb-test');
        });
      });
      closeups.appendChild(m.svg);
    });
    box.appendChild(closeups);
    box.appendChild(h('p', { 'class': 'pct-caption', text: 'Ansøgt beløb i hele kroner. Linjen er ikke i målestok.' }));
    return box;
  }

  function rules(which) {
    var activity = '<strong>Aktivitet.</strong> Ordningen støtter udendørs aktiviteter. På vand, fx kajakroning, sejlads og surfing: sikkerhedsplan kræves. På land, fx vandring, cykling og ridning: ingen ekstra bilag. I luften, fx paragliding og ballonflyvning: flyvetilladelse kræves. Indendørs, fx bowling og fitness: ansøgningen afvises.';
    var amount = '<strong>Ansøgt beløb angives i hele kroner.</strong><ul>' + AMOUNT.parts.map(function (p) { return '<li>' + p.name + ': ' + p.result + '.</li>'; }).join('') + '</ul>';
    return which === 'activity' ? activity : which === 'amount' ? amount : activity + '<br><br>' + amount + '<br><strong>Frist.</strong> Supplerende oplysninger skal være modtaget senest 14 dage efter, at STYR har bedt om dem. StøtteStien regner i hele dage.';
  }
  function termsList(items) { return h('ul', { 'class': 'pct-terms' }, items.map(function (t) { return h('li', { html: t }); })); }
  function rowChoices(key, items, options, checked, correct) {
    return h('div', { 'class': 'epb-exercise' }, items.map(function (item, i) {
      var ok = correct(item, st[key][i]);
      return h('div', { 'class': 'epb-choice-row', role: 'group', 'aria-label': item.label }, [
        h('p', { text: item.label }),
        h('div', { 'class': 'pct-row' }, options.map(function (o) { return btn(o, function () { change(function () { st[key][i] = o; st.pendingAnswers[key + i] = true; msg = null; }); }, { kind: 'ghost', k: key + '-' + i + '-' + o, pressed: st[key][i] === o, wrong: st[checked] && !st.pendingAnswers[key + i] && !ok && st[key][i] === o }); })),
        st[checked] && !st.pendingAnswers[key + i] ? h('p', { 'class': ok ? 'pct-mark-ok' : 'pct-mark-no', role: 'status', text: ok ? '✓ Rigtigt' : '✗ ' + item.fb }) : null
      ]);
    }));
  }
  var POSITIVE = [
    { label: 'Kajakroning og ' + money(AMOUNT.parts[1].rep), answer: 'Positiv', fb: 'Begge værdier er gyldige. StøtteStien skal behandle ansøgningen.' },
    { label: 'Bowling og ' + money(AMOUNT.parts[1].rep), answer: 'Negativ', fb: 'Indendørs aktiviteter støttes ikke. Ansøgningen skal afvises, så testen er negativ.' },
    { label: 'Kajakroning og ' + money(AMOUNT.parts[0].rep), answer: 'Negativ', fb: 'Beløbet er under mindstebeløbet. Ansøgningen skal afvises, så testen er negativ.' },
    { label: 'Kajakroning og ' + money(AMOUNT.parts[2].rep), answer: 'Positiv', fb: 'Udvidet kontrol er en behandling, StøtteStien skal udføre. Beløbet er gyldigt, så testen er positiv.' }
  ];
  var TYPE_OPTIONS = [['Kontinuerlig', 'Diskret'], ['Sorteret', 'Usorteret'], ['Endelig', 'Uendelig']];
  var TYPES = [
    { label: 'Aktiviteter på vand (kajakroning, sejlads, surfing)', answer: ['Diskret', 'Usorteret', 'Endelig'], fb: ['Aktiviteterne er enkelte valg på en liste. Partitionen er diskret.', 'Aktiviteter har ingen rækkefølge. Kajakroning er ikke større eller mindre end sejlads. Partitionen er usorteret.', 'Listen over aktiviteter er afgrænset. Partitionen er endelig.'] },
    { label: 'Ansøgt beløb fra 10.000 til 500.000 kr. i hele kroner', answer: ['Diskret', 'Sorteret', 'Endelig'], fb: ['Hele kroner kan tælles én for én. Partitionen er diskret.', 'Beløbene har en rækkefølge. Partitionen er sorteret.', 'Partitionen har både et mindstebeløb og et loft. Den er endelig.'] },
    { label: 'Tidspunktet, når svaret kommer inden fristen (tiden måles løbende)', answer: ['Kontinuerlig', 'Sorteret', 'Endelig'], fb: ['Tiden måles løbende. Værdierne glider over i hinanden. Partitionen er kontinuerlig.', 'Tidspunkterne har en rækkefølge. Partitionen er sorteret.', 'Tiden fra anmodningen til fristen er afgrænset i begge ender. Partitionen er endelig.'] },
    { label: 'Tidspunktet, når svaret kommer efter fristen', answer: ['Kontinuerlig', 'Sorteret', 'Uendelig'], fb: ['Tiden måles her løbende. Partitionen er kontinuerlig.', 'Tidspunkterne har en rækkefølge. Partitionen er sorteret.', 'Der er ingen øvre grænse for tiden efter fristen. Partitionen er uendelig.'] }
  ];
  function testTable(values, markedRows, hiddenRows) {
    var heads = ['Test', 'Partition', 'Testdata', 'Forventet resultat'];
    return h('table', { 'class': 'pct-table pct-table-tc pct-table-stack' }, [
      h('thead', {}, [h('tr', {}, heads.map(function (s) { return h('th', { scope: 'col', text: s }); }))]),
      h('tbody', {}, values.map(function (n, i) {
        if (hiddenRows.includes(i)) return null;
        var p = partOf(AMOUNT, n);
        var marked = markedRows.includes(i);
        return h('tr', { 'class': p.valid ? '' : 'epb-invalid-testcase' },
          ['Test ' + (i + 1), p.name, money(n), p.expected].map(function (value, column) {
            var attrs = column === 0 ? { scope: 'row' } : { 'data-label': heads[column] };
            return h(column === 0 ? 'th' : 'td', attrs, [marked ? h('s', { text: value }) : value]);
          }));
      }))
    ]);
  }
  var RECIPE = [
    ['Find dataelementerne.', 'Input og output, og fx konfiguration, tid og interne værdier.'],
    ['Del hvert dataelement i partitioner.', 'Værdier, der forventes behandlet ens, hører sammen.'],
    ['Tjek sættet.', 'Ingen overlap, ingen tomme partitioner, og hver værdi hører hjemme i én partition.'],
    ['Markér gyldige og ugyldige partitioner.', 'Aftal i teamet, hvad ugyldig betyder.'],
    ['Vælg én testværdi fra hver partition.', 'Test hver ugyldig partition separat med gyldige værdier for de øvrige dataelementer.'],
    ['Lav test.', 'Skriv forudsætning, testdata og forventet resultat.'],
    ['Mål dækningen.', 'Testede partitioner delt med alle identificerede partitioner.']
  ];
  var RECIPE_TITLE = 'Opskriften på EP';
  var LOGO_SRC = 'images/Logo%20Bjorstrup%2013.png';
  var CASE_STRIP = [
    { src: 'images/pct-case-ansoegning.png', alt: 'Tegning af en ansøgning med en kajakroer på forsiden.', label: 'Ansøgning om tilskud', sub: 'fra Fjordpaddel ApS' },
    { arrow: 'sendes til' },
    { src: 'images/pct-case-styr.png', alt: 'Tegning af en styrelsesbygning med skiltet STYR.', label: 'Styrelsen STYR', sub: 'skal behandle sagen i StøtteStien' },
    { arrow: 'men reglerne er ændret' },
    { src: 'images/pct-case-tester.png', alt: 'Tegning af en tester ved en computer med et flowchart på skærmen.', label: 'Testeren Ester', sub: 'tester den nye opsætning, før sagen behandles' }
  ];

  function caseStrip() {
    return h('div', { 'class': 'pct-case' }, CASE_STRIP.map(function (c) {
      if (c.arrow) {
        var arr = sv('svg', { viewBox: '0 0 24 40', 'class': 'pct-case-arrowsvg', 'aria-hidden': 'true' });
        arr.innerHTML = '<path d="M12 3 C10 14 14 24 12 35 M5 28 L12 36 L19 28" fill="none" stroke="#3a7d2b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
        return h('div', { 'class': 'pct-case-arrow' }, [arr, h('span', { text: c.arrow })]);
      }
      return h('figure', { 'class': 'pct-case-item' }, [
        h('img', { src: c.src, alt: c.alt }),
        h('figcaption', {}, [h('strong', { text: c.label }), h('span', { text: c.sub })])
      ]);
    }));
  }


  function recipeDoc(big) {
    var kids = [
      h('p', { 'class': 'pct-doc-kicker', text: CONF.name }),
      h('h3', { 'class': 'pct-doc-title', text: recipeTitle() }),
      h('ol', { 'class': 'pct-doc-list' }, recipeSteps().map(function (r, i) {
        return h('li', {}, [h('span', { 'class': 'pct-doc-no', 'aria-hidden': 'true', text: String(i + 1) }), h('div', {}, [h('strong', { text: r[0] }), h('span', { text: r[1] })])]);
      }))
    ];
    if (big) {
      kids.push(h('div', { 'class': 'pct-doc-foot' }, [
        h('img', { 'class': 'pct-doc-logo', src: LOGO_SRC, alt: 'Bjorstrup.dk' }),
        h('span', { 'class': 'pct-doc-url', text: 'bjorstrup.dk/' + CONF.file }),
        h('button', { type: 'button', 'class': 'pct-btn pct-doc-print', onclick: printRecipe }, ['Udskriv'])
      ]));
    } else {
      kids.push(h('span', { 'class': 'pct-doc-zoom', 'aria-hidden': 'true', text: 'Forstør' }));
    }
    return h('div', { 'class': 'pct-doc' + (big ? ' is-big' : '') }, kids);
  }

  /* Udskriften laves i en skjult ramme med kun opskriften, så resten af siden ikke kommer med.
     Der udskrives først, når sidens stylesheets, skrifter og logo er hentet i rammen; ellers
     kommer opskriften ud uden layout og farver og med logoet i fuld størrelse. Farverne
     tvinges med (print-color-adjust), så udskriften ligner siden. */
  function makePrintFrame(visible) {
    var old = document.getElementById('pct-print-frame');
    if (old) old.parentNode.removeChild(old);
    var fr = document.createElement('iframe');
    fr.id = 'pct-print-frame';
    fr.title = 'Udskrift';
    fr.setAttribute('aria-hidden', 'true');
    fr.tabIndex = -1;
    fr.style.cssText = visible
      ? 'position:fixed;left:0;top:0;width:800px;height:100vh;border:2px solid #999;background:#fff;z-index:5000'
      : 'position:fixed;right:0;bottom:0;width:800px;height:600px;border:0;visibility:hidden;pointer-events:none';
    document.body.appendChild(fr);
    var links = Array.prototype.map.call(document.querySelectorAll('link[rel="stylesheet"]'), function (l) { return '<link rel="stylesheet" href="' + l.href + '">'; }).join('');
    var d = fr.contentWindow.document;
    d.open();
    d.write('<!doctype html><html lang="da"><head><meta charset="utf-8"><base href="' + location.href + '"><title>' + recipeTitle() + '</title>' + links +
      '<style>@page{margin:14mm}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{background:#fff}body{margin:0;padding:12px}' +
      '.pct-doc-print{display:none!important}</style></head><body><div id="pct-app" class="pct-printpage">' +
      recipeDoc(true).outerHTML + '</div></body></html>');
    d.close();
    var w = fr.contentWindow;
    var wait = function (el, ok) {
      if (ok) return Promise.resolve();
      return new Promise(function (r) { el.addEventListener('load', r); el.addEventListener('error', r); setTimeout(r, 5000); });
    };
    var sheets = Array.prototype.map.call(w.document.querySelectorAll('link[rel="stylesheet"]'), function (l) { return wait(l, !!l.sheet); });
    var img = w.document.querySelector('.pct-doc-logo');
    return Promise.all(sheets.concat([wait(img, !img || img.complete)])).then(function () {
      return w.document.fonts && w.document.fonts.ready ? w.document.fonts.ready : null;
    }).then(function () {
      return new Promise(function (r) { w.requestAnimationFrame(function () { w.requestAnimationFrame(r); }); });
    }).then(function () { return fr; });
  }
  function printRecipe() {
    makePrintFrame(false).then(function (fr) { fr.contentWindow.focus(); fr.contentWindow.print(); });
  }
  // Til afprøvning: vis udskriftsrammen på skærmen i stedet for at udskrive.
  window.epbvaPrintPreview = function () { return makePrintFrame(true).then(function () { return 'ok'; }); };

  // Trin 5a: ind/ud, antal og kombinationer


  function stepView() {
    var v = { a: [], b: [], fig: null, interactive: false };
    function title(s) { v.a.push(h('h2', { text: s })); }
    function para(s) { v.a.push(h('p', { html: s })); }
    function rule(which) { v.a.push(extra('Reglerne', rules(which))); }
    var s = st.step;
    if (s === 'intro') {
      var pg = INTRO_PAGES[st.ip];
      if (pg === 'welcome') {
        title('Velkommen til del 1: ' + CONF.name);
        para('Ækvivalenspartitionering (EP) er en black box-teknik. Du deler de data, systemet arbejder med, i partitioner og tester én værdi fra hver.');
        v.a.push(extra('Hvorfor én værdi fra hver partition?', 'Idéen er enkel: Alle værdier i en partition forventes at blive behandlet ens. Finder én af dem en defekt, forventer vi, at de andre ville finde den samme. Derfor er én test pr. partition nok.'));
        para('Kapitlet har fem dele. I denne første del lærer du at finde partitionerne for ét dataelement ad gangen. Det tager 10-15 minutter.');
      }
      if (pg === 'case') {
        title('Casen: STYR (tænkt eksempel)');
        para('STYR, Styrelsen for Tilskud og Ydelser for Rekreation, uddeler EU-støtte til firmaer, der tilbyder rekreative aktiviteter. Ansøgningerne behandles i systemet <strong>StøtteStien</strong>.');
        v.a.push(extra('Baggrunden for testen', 'Reglerne for tilskudsordningen er netop ændret: Ansøgninger om mere end 500.000 kr. skal nu igennem en udvidet kontrol. Derfor er ordningen sat op på en ny måde i StøtteStien, og den nye opsætning skal testes, før den tages i brug.'));
        para('Du er testeren <strong>Ester</strong>. I denne del ser Ester ikke på arbejdsgangen, men på ansøgningsskemaet: hvilke data kan en ansøgning indeholde, og hvordan skal StøtteStien behandle dem?');
        para('Fjordpaddel ApS, der udbyder kajakroning, har netop søgt tilskud til nye havkajakker. Ansøgningen skal behandles efter de nye regler, så den venter, til opsætningen er testet.');
        v.a.push(extra('Uddrag af reglerne for tilskudsordningen', rules('activity') + '<br><br>' + rules('amount'))); v.fig = caseStrip();
      }
      if (pg === 'terms') {
        title('Ordene, vi bruger');
        v.a.push(termsList([
          '<strong>Dataelement:</strong> noget, systemet får ind, giver ud eller regner med, og som kan have forskellige værdier. Her: Aktivitet.',
          '<strong>Partition:</strong> en mængde af værdier, som systemet forventes at behandle ens.',
          '<strong>Sæt af partitioner:</strong> alle partitionerne for ét dataelement.',
          '<strong>Gyldig og ugyldig partition:</strong> gyldige værdier skal systemet behandle. Ugyldige værdier skal det afvise.',
          '<strong>Dækningselement:</strong> det, teknikken kræver dækket. I EP er det partitionen.'
        ]), extra('De tidligere navne', 'En partition hed tidligere en ækvivalensklasse eller bare en klasse. Et sæt af partitioner hed tidligere en klassifikation.'), extra('Hvor kommer ordet fra?', 'Ækvivalent betyder "af samme værdi". Værdierne i en partition er lige gode som testdata.')); v.fig = tree({ terms: true });
      }
      if (pg === 'plan') {
        title('Sådan er del 1 bygget op'); para('Del 1 har ' + LAST_NO + ' trin i ' + PHASES.length + ' faser. Når du går i gang, viser Processen nederst på siden, hvilket trin du er på.');
        v.a.push(h('ol', { 'class': 'pct-plan', style: '--pct-cols:' + PHASES.length }, PHASES.map(function (ph) {
          var ns = STEP_DEFS.filter(function (d) { return d.phase === ph.id; }).map(function (d) { return d.no; });
          return h('li', {}, [h('strong', { text: ph.name }), h('small', { text: 'trin ' + ns[0] + (ns.length > 1 ? '-' + ns[ns.length - 1] : '') }), h('span', { text: ph.desc })]);
        })));
      }
    }
    if (s === 'sort') {
      var canDrag = window.matchMedia('(any-pointer: fine)').matches;
      var draggedNote;
      var activeTarget;
      title('Sortér værdierne');
      para('En ansøger vælger aktivitet på en liste. Reglerne behandler ikke alle aktiviteter ens. <mark>Læg hver seddel i den partition, den hører til.</mark> ' +
        (canDrag ? 'Træk sedlen til en partition, eller vælg først sedlen og derefter partitionen.' : 'Tryk først på en seddel og derefter på en partition.'));
      rule('activity');
      function highlightTarget(target) {
        if (activeTarget) activeTarget.classList.remove('epb-drop-active');
        activeTarget = target;
        if (target) target.classList.add('epb-drop-active');
      }
      function dropTarget(el, p) {
        el.addEventListener('dragover', function (event) {
          if (!draggedNote) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = 'move';
          if (activeTarget !== el) highlightTarget(el);
        });
        el.addEventListener('dragleave', function (event) {
          if (activeTarget === el && !el.contains(event.relatedTarget)) highlightTarget(null);
        });
        el.addEventListener('drop', function (event) {
          if (!draggedNote) return;
          event.preventDefault();
          var note = draggedNote;
          draggedNote = null;
          highlightTarget(null);
          assignNote(p, note);
        });
      }
      var noteButton = function (n) {
        var assigned = st.sort[n], ok = assigned === partOf(ACT, n).id;
        var label = n === 'Ballonflyvning' ? 'Ballon\u00adflyvning' : n;
        var note = btn(label + (st.sortChecked && !st.pendingAnswers["sort-" + n] && assigned ? ok ? ' ✓' : ' ✗' : ''), function () { change(function () { st.selected = n; }); }, { kind: 'ghost', k: 'note-' + n, pressed: st.selected === n, wrong: st.sortChecked && !st.pendingAnswers["sort-" + n] && assigned && !ok });
        if (canDrag) {
          note.draggable = true;
          note.addEventListener('dragstart', function (event) {
            event.dataTransfer.setData('text/plain', n);
            event.dataTransfer.effectAllowed = 'move';
            draggedNote = n;
          });
          note.addEventListener('dragend', function () {
            draggedNote = null;
            highlightTarget(null);
          });
        }
        return note;
      };
      v.a.push(h('div', { 'class': 'pct-row', role: 'group', 'aria-label': 'Sedler, der skal sorteres' }, NOTES.filter(function (n) { return !st.sort[n]; }).map(noteButton)));
      if (st.selected) para('Valgt seddel: <strong>' + st.selected + '</strong>. Vælg en partition.');
      function assignNote(p, note) {
        change(function () {
          if (!note) return say('Vælg først en seddel.', 'info');
          st.sort[note] = p.id; st.pendingAnswers["sort-" + note] = true;
          st.selected = '';
          say(note + ' er lagt under ' + p.name + '.', 'info');
        });
      }
      v.fig = h('div', { 'class': 'epb-sort-figure' }, [tree({
        pick: function (p) { assignNote(p, st.selected); },
        dropTarget: canDrag ? dropTarget : null
      })]); v.interactive = true;
      v.fig.appendChild(h('div', { 'class': 'epb-sorted-notes' }, ACT.parts.map(function (p) {
        var notes = NOTES.filter(function (n) { return st.sort[n] === p.id; }).map(noteButton);
        var bin = h('div', { role: 'group', 'aria-label': 'Sedler i partitionen ' + p.name }, [
          h('div', { 'class': 'epb-sort-mobile-label' }, [
            btn(p.name, function () { assignNote(p, st.selected); }, { kind: 'ghost', k: 'mobile-partition-' + p.id })
          ])
        ].concat(notes));
        if (canDrag) dropTarget(bin, p);
        return bin;
      })));
      var checkSort = function () { st.sortChecked = true; NOTES.forEach(function (n) { delete st.pendingAnswers["sort-" + n]; }); var bad = NOTES.filter(function (n) { return st.sort[n] !== partOf(ACT, n).id; }); say(bad.length ? 'Næsten. Se på ' + bad.join(', ') + ' igen. Spørg for hver aktivitet: Hvilken regel gælder for den?' : 'Rigtigt. ' + NOTES.length + ' aktiviteter, men kun ' + ACT.parts.length + ' partitioner.', bad.length ? 'no' : 'ok'); };
      v.a.push(h('div', { 'class': 'pct-row' }, [btn('Tjek mit resultat', function () { change(checkSort); }), btn('Vis løsningen', function () { change(function () { NOTES.forEach(function (n) { st.sort[n] = partOf(ACT, n).id; }); st.selected = ''; checkSort(); }); }, { kind: 'ghost' })]));
      if (st.sortChecked && NOTES.every(function (n) { return st.sort[n] === partOf(ACT, n).id; })) v.a.push(point('Kajakroning, sejlads og surfing ligger i samme partition, fordi reglerne behandler dem ens. Finder en test med kajakroning en defekt, forventer vi, at sejlads ville finde den samme. Derfor er én test pr. partition nok. Det er hele idéen i ækvivalenspartitionering.'));
    }
    if (s === 'valid') {
      title('Gyldige og ugyldige partitioner'); para('Tre af partitionerne indeholder aktiviteter, som StøtteStien skal behandle. Den fjerde skal afvises. <mark>Klik på den partition i træet, du mener er ugyldig.</mark>');
      v.a.push(extra('Uddybning', 'Hvad der er gyldigt og ugyldigt, aftaler man i teamet. Nogle kalder værdier gyldige, når systemet skal behandle dem. Andre kalder dem gyldige, når specifikationen beskriver, hvad der skal ske. Her er en ugyldig værdi en, som StøtteStien skal afvise.'));
      v.fig = tree({ selected: st.pendingAnswers.valid || st.valid, wrong: isInvalidPartition(ACT, st.valid) ? null : st.valid, pick: function (p) { change(function () { st.pendingAnswers.valid = p.id; st.valid = ''; msg = null; }); } }); v.interactive = true;
      v.a.push(btn('Tjek mit resultat', function () { change(function () { var p = ACT.parts.find(function (part) { return part.id === st.pendingAnswers.valid; }); st.valid = p.id; say(!p.valid ? 'Rigtigt. Indendørs aktiviteter støttes ikke, så StøtteStien skal afvise ansøgningen. Det skal også testes.' : 'Den partition er gyldig. Ansøgningen bliver behandlet, blot med et bestemt krav til bilag. Se efter den aktivitet, ordningen ikke støtter.', !p.valid ? 'ok' : 'no'); }); }, { disabled: !st.pendingAnswers.valid }));
      v.a.push(point('Ugyldige partitioner skal testes lige så omhyggeligt som gyldige. En afvisning er også et forventet resultat.'));
    }
    if (s === 'positive') {
      title('Positive og negative test');
      para('En test med en værdi fra en gyldig partition er en <strong>positiv test</strong>: Du viser, at systemet gør det, det skal. En test med en værdi fra en ugyldig partition er en <strong>negativ test</strong>: Du bruger systemet på en måde, det ikke er tiltænkt, og ser, om det siger nej på en ordentlig måde.');
      para('<mark>Er testen positiv eller negativ?</mark>');
      v.a.push(rowChoices('positive', POSITIVE, ['Positiv', 'Negativ'], 'positiveChecked', function (r, answer) { return r.answer === answer; }));
      var checkPos = function () { st.positiveChecked = true; POSITIVE.forEach(function (_, i) { delete st.pendingAnswers["positive" + i]; }); var ok = POSITIVE.every(function (r, i) { return st.positive[i] === r.answer; }); say(ok ? 'Rigtigt. To positive og to negative test.' : 'Se de markerede test igen. En afvisning kan være det forventede resultat.', ok ? 'ok' : 'no'); };
      v.a.push(h('div', { 'class': 'pct-row' }, [btn('Tjek mit resultat', function () { change(checkPos); }), btn('Vis løsningen', function () { change(function () { POSITIVE.forEach(function (r, i) { st.positive[i] = r.answer; }); checkPos(); }); }, { kind: 'ghost' })]),
        point('I en negativ test er afvisningen det forventede resultat. Afviser StøtteStien bowling med en klar besked, er testen bestået. Det er først en afvigelse, hvis StøtteStien behandler ansøgningen, går ned eller afviser uden forklaring.'),
        extra('Min holdning', 'Negative test hører med i testerens måde at tænke på. Vær nysgerrig, og test også det, systemet ikke er tiltænkt. Der findes uendeligt mange negative test, så du skal vælge: tag én værdi fra hver ugyldig partition, tag værdierne lige uden for grænserne, og læg flest dér, hvor risikoen er størst.'),
        extra('Skal ugyldige partitioner altid testes?', 'Ja, hvis du vil kunne sige, at dækningen er 100 %. Teknikken kræver, at alle de partitioner, du har fundet, bliver testet, også de ugyldige. Tester du kun de gyldige, skal du sige det: fuld dækning af de gyldige partitioner.'),
        extra('Hvorfor ikke alle ugyldige værdier?', 'Du kan ikke teste alt. Der er uendeligt mange forkerte beløb. Ækvivalenspartitionering er netop en måde at vælge på: én værdi fra hver partition.'),
        extra('Hvor står det?', 'Glenford Myers beskriver i The Art of Software Testing, at man finder både gyldige og ugyldige klasser og tester lige uden for det gyldige område. Paul Jorgensen kalder test lige uden for området for robusthedstest i Software Testing: A Craftsman’s Approach.'));
      v.fig = h('div', {}, [tree(), numberLine()]);
    }
    if (s === 'find') {
      title('Find partitionerne i reglerne'); para('Nu til et dataelement med tal. Ester læser reglerne for Ansøgt beløb.');
      v.a.push(infoBox('Reglerne for Ansøgt beløb', [h('div', { html: rules('amount') })])); para('<mark>Hvilken opdeling passer til reglerne?</mark>');
      var answers = [
        { id: 'A', label: 'A. Under 10.000 / 10.000-500.000 / over 500.000', fb: 'Der mangler en grænse. Over 2.000.000 kr. skal ansøgningen afvises, og det er en anden behandling end udvidet kontrol. Værdier, der behandles forskelligt, kan ikke ligge i samme partition.' },
        { id: 'B', label: 'B. Under 10.000 / 10.000-500.000 / 500.000-2.000.000 / over 2.000.000', fb: 'To partitioner overlapper. 500.000 kr. ligger i dem begge, og så ved du ikke, hvilket resultat du skal forvente. Reglen siger over 500.000 kr., så 500.000 kr. hører til almindelig sagsbehandling.' },
        { id: 'C', label: 'C. Under 10.000 / 10.000-500.000 / 500.001-2.000.000 / over 2.000.000', fb: 'Rigtigt. Fire partitioner, der ikke overlapper, og hvert beløb hører hjemme i præcis én af dem.' }
      ];
      v.fig = h('div', { 'class': 'epb-partition-options', role: 'group', 'aria-label': 'Tre mulige opdelinger af Ansøgt beløb' }, answers.map(function (a) {
        return h('div', { 'class': 'epb-option' }, [btn(a.label, function () { change(function () { st.pendingAnswers.find = a.id; st.find = ''; msg = null; }); }, { kind: 'ghost', k: 'find-' + a.id, pressed: (st.pendingAnswers.find || st.find) === a.id, wrong: st.find === a.id && a.id !== 'C' }), numberLine([], a.id)]);
      })); v.interactive = true;
      v.a.push(btn('Tjek mit resultat', function () {
        change(function () {
          var answer = answers.find(function (a) { return a.id === st.pendingAnswers.find; });
          st.find = answer.id;
          say(answer.fb, answer.id === 'C' ? 'ok' : 'no');
        });
      }, { disabled: !st.pendingAnswers.find }));
      if (st.find === 'C') v.fig = numberLine();
      v.a.push(point('Et sæt af partitioner skal overholde tre ting: Partitionerne må ikke overlappe. Ingen partition må være tom. Og hver værdi, dataelementet kan få, skal høre hjemme i én partition.'),
        extra('Hvis reglerne er uklare', 'Står der "omkring 500.000 kr." i reglerne, kan du ikke placere grænsen præcist. Så spørger Ester produktejer Pia O., før hun går videre. At finde den slags uklarheder er en del af gevinsten ved teknikken.'),
        extra('Andet end hele tal', 'Feltet kan også få bogstaver, decimaler eller være tomt. Det er flere ugyldige partitioner. Her holder vi os til beløb i hele kroner.'));
    }
    if (s === 'types') {
      title('Typer af partitioner'); para('Partitioner kan være meget forskellige. De kan beskrives med tre par af egenskaber.');
      v.a.push(extra('De tre par af egenskaber', termsList([
        '<strong>Kontinuerlig eller diskret.</strong> Kontinuerlig: værdierne glider over i hinanden, fx tid og længde. Diskret: værdierne kan tælles én for én, fx hele kroner eller punkterne på en liste.',
        '<strong>Sorteret eller usorteret.</strong> Sorteret: værdierne har en rækkefølge, fx beløb. Usorteret: ingen rækkefølge, fx aktiviteter.',
        '<strong>Endelig eller uendelig.</strong> Endelig: partitionen har en ende i begge retninger. Uendelig: den fortsætter uden ende, fx "over 2.000.000 kr.".'
      ]).outerHTML)); para('<mark>Vælg for hver partition, hvad der passer.</mark>');
      v.fig = h('div', { 'class': 'epb-exercise' }, TYPES.map(function (r, i) {
        return h('div', { 'class': 'epb-choice-row', role: 'group', 'aria-label': r.label }, [h('p', { text: r.label })].concat(TYPE_OPTIONS.map(function (opts, j) {
          var key = i + '-' + j;
          return h('div', { role: 'group', 'aria-label': opts.join(' eller ') }, [h('div', { 'class': 'pct-row' }, opts.map(function (o) { return btn(o, function () { change(function () { st.types[key] = o; st.pendingAnswers["types-" + key] = true; msg = null; }); }, { kind: 'ghost', k: 'types-' + key + '-' + o, pressed: st.types[key] === o, wrong: st.typesChecked && !st.pendingAnswers["types-" + key] && st.types[key] === o && o !== r.answer[j] }); })),
            st.typesChecked && !st.pendingAnswers["types-" + key] ? h('p', { 'class': st.types[key] === r.answer[j] ? 'pct-mark-ok' : 'pct-mark-no', role: 'status', text: st.types[key] === r.answer[j] ? '✓ Rigtigt' : '✗ ' + r.fb[j] }) : null]);
        })));
      })); v.interactive = true;
      var checkTypes = function () { st.typesChecked = true; Object.keys(st.types).forEach(function (key) { delete st.pendingAnswers["types-" + key]; }); var ok = TYPES.every(function (r, i) { return r.answer.every(function (a, j) { return st.types[i + '-' + j] === a; }); }); say(ok ? 'Rigtigt. Du har beskrevet alle fire partitioner.' : 'Se de markerede egenskaber igen. Brug forklaringen ved hvert svar.', ok ? 'ok' : 'no'); };
      v.a.push(h('div', { 'class': 'pct-row' }, [btn('Tjek mit resultat', function () { change(checkTypes); }), btn('Vis løsningen', function () { change(function () { TYPES.forEach(function (r, i) { r.answer.forEach(function (a, j) { st.types[i + '-' + j] = a; }); }); checkTypes(); }); }, { kind: 'ghost' })]),
        point('Det vigtigste par er sorteret eller usorteret. Kun sorterede partitioner har en laveste og en højeste værdi. Derfor kan grænseværdianalyse kun bruges på sorterede partitioner. Det er emnet i del 3.'),
        extra('Samme ting, to modeller', 'Tid kan måles løbende eller tælles i hele dage. StøtteStien regner fristen i hele dage, og så er partitionerne diskrete. Aftal altid, hvad det mindste trin er.'));
    }
    if (s === 'coverage') {
      title('Dækning i EP'); para('Det, en testteknik kræver dækket, kaldes dækningselementer.');
      v.a.push(extra('Sådan regnes dækningen', 'Dækningen regnes som testede partitioner delt med alle identificerede partitioner, gange 100 %.'),
        coverCard([['Dækningselement', 'En partition.'], ['Antal', 'Aktivitet har ' + ACT.parts.length + ' partitioner.'], ['100 % dækning', 'Hver af de ' + ACT.parts.length + ' partitioner er testet med mindst én værdi. Det gælder også den ugyldige.']]));
      para('<mark>Slå testværdierne til én ad gangen, og se dækningen stige.</mark>');
      v.a.push(h('div', { 'class': 'pct-row' }, DEMO.map(function (n) { return btn(n, function () { change(function () { var i = st.demo.indexOf(n); if (i < 0) st.demo.push(n); else st.demo.splice(i, 1); msg = null; }); }, { kind: 'ghost', k: 'demo-' + n, pressed: st.demo.indexOf(n) >= 0 }); })), meter(covered(ACT, st.demo), ACT.parts.length, 'partitioner'));
      var cov = {}; st.demo.forEach(function (n) { var p = partOf(ACT, n); if (!cov[p.id]) cov[p.id] = n; }); v.fig = tree({ covered: cov });
      if (st.demo.indexOf('Kajakroning') >= 0 && st.demo.indexOf('Sejlads') >= 0) para('Sejlads ligger i samme partition som kajakroning. Dækningen stiger ikke.');
      if (st.demo.length === DEMO.length) {
        para('Partitionen I luften er ikke testet endnu.');
        v.a.push(point('Dækning tæller forskellige partitioner, ikke antallet af test. ' + DEMO.length + ' test gav her ' + pctOf(covered(ACT, DEMO), ACT.parts.length) + ' %. To værdier fra samme partition er dobbelt arbejde, hvis målet er dækning.'));
      }
    }
    if (s === 'values') {
      title('Vælg testværdier'); para('Nu vælger du selv testværdier for Ansøgt beløb. <mark>Skriv et beløb, og tryk Tilføj.</mark> Brug så få værdier som muligt til at dække alle ' + AMOUNT.parts.length + ' partitioner.');
      var input = h('input', { id: 'epb-amount', type: 'text', inputmode: 'numeric', autocomplete: 'off', 'data-k': 'amount', 'aria-describedby': 'epb-amount-hint' });
      var add = function (ev) {
        ev.preventDefault(); var raw = input.value.replace(/[.\s]/g, '');
        if (!/^-?\d+$/.test(raw) || !Number.isSafeInteger(Number(raw))) { say('Skriv et beløb i hele kroner, fx 300000.', 'no'); render(); return; }
        var n = Number(raw), p = partOf(AMOUNT, n), prev = st.values.find(function (v) { return partOf(AMOUNT, v).id === p.id; });
        if (st.values.indexOf(n) >= 0) { say(money(n) + ' er allerede tilføjet. Dækningen stiger ikke.', 'info'); render(); return; }
        st.values.push(n);
        var fb = prev != null ? money(n) + ' ligger i samme partition som ' + money(prev) + ' Dækningen stiger ikke.' : money(n) + ' ligger i partitionen ' + p.name + ' Forventet resultat: ' + p.result + '.';
        if (twoValue(AMOUNT).indexOf(n) >= 0) fb += ' Du har valgt en værdi lige ved en grænse. I EP er alle værdier i partitionen lige gode. I del 3 ser du, hvorfor værdierne ved grænserne er særligt interessante.';
        say(fb, prev == null ? 'ok' : 'info'); save(); render();
      };
      v.a.push(h('form', { 'class': 'epb-amount-form', onsubmit: add }, [h('label', { for: 'epb-amount', text: 'Beløb i hele kroner' }), input, h('button', { type: 'submit', 'class': 'pct-btn' }, ['Tilføj'])]), h('p', { id: 'epb-amount-hint', 'class': 'epb-hint', text: 'Du kan skrive fx 300000 eller 300.000.' }));
      v.a.push(meter(covered(AMOUNT, st.values), AMOUNT.parts.length, 'partitioner'));
      v.a.push(h('ul', { 'class': 'epb-values' }, st.values.map(function (n, i) {
        var p = partOf(AMOUNT, n); return h('li', {}, [h('span', { text: money(n) + ' · ' + p.name + ' · ' + p.result }), btn('Fjern ' + money(n), function () { change(function () { st.values.splice(i, 1); msg = null; }); }, { kind: 'ghost', k: 'remove-' + i })]);
      })));
      v.a.push(btn('Vis en løsning', function () { change(function () { st.values = AMOUNT.parts.map(function (p) { return p.rep; }); say('Der er valgt én værdi fra hver partition.', 'ok'); }); }, { kind: 'ghost' }));
      if (covered(AMOUNT, st.values) === AMOUNT.parts.length) para('Alle ' + AMOUNT.parts.length + ' partitioner er dækket. Du har 100 % dækning med ' + st.values.length + ' testværdier.' + (st.values.length > AMOUNT.parts.length ? ' ' + AMOUNT.parts.length + ' havde været nok: én pr. partition.' : ''));
      v.fig = numberLine(st.values);
    }
    if (s === 'testcase' && st.ip === 0) {
      title('Fra testværdi til test'); para('Hver række viser én test med et konkret beløb og et forventet resultat. Alle test har samme forudsætning. <mark>Klik på tabellen for at læse den i stort format.</mark>');
      var values = st.values.length ? st.values : AMOUNT.parts.map(function (p) { return p.rep; });
      var total = AMOUNT.parts.length;
      var byPartition = values.map(function (n) { return partOf(AMOUNT, n).id; });
      var count = unique(byPartition).length;
      var percent = pctOf(count, total);
      var redundantRows = byPartition.flatMap(function (id, i) {
        return byPartition.indexOf(id) < i ? [i] : [];
      });
      var showOptimization = st.showOptimization && redundantRows.length > 0;
      var hideRedundant = showOptimization && st.hideRedundantCases;
      var markedRows = showOptimization ? redundantRows : [];
      var hiddenRows = hideRedundant ? redundantRows : [];
      var coverageLabel = percent + ' % dækning' + (st.values.length ? '' : ' i eksemplet');
      var coverage = ' · ' + count + ' af ' + total + ' beløbspartitioner.';
      var pre = 'Aktivitet: kajakroning. Sikkerhedsplan og øvrige bilag er vedlagt.';
      para('<strong>Forudsætning:</strong> ' + pre);
      if (!st.values.length) para('Du valgte ingen beløb. Tabellen viser et eksempel med én værdi fra hver partition.');
      v.a.push(pickable(h('div', { 'class': 'pct-tablewrap pct-tc-mini' }, [testTable(values, markedRows, hiddenRows)]),
        'Åbn test i stort format', 'test-table', function () {
          openOver([h('h2', { text: 'Fra testværdi til test' }), h('p', { text: pre }), testTable(values, markedRows, hiddenRows),
            h('p', { text: coverageLabel + coverage })], 'Test i stort format');
        }));
      v.a.push(h('p', {}, [h('strong', { text: coverageLabel }), coverage]));
      if (redundantRows.length) v.a.push(h('div', { 'class': 'pct-row' }, [
        btn(showOptimization ? 'Fjern overstregning' : 'Vis en kortere løsning', function () {
          change(function () { st.showOptimization = !showOptimization; st.hideRedundantCases = false; });
        }, { kind: 'ghost', k: 'case-optimization' }),
        showOptimization ? btn(hideRedundant ? 'Vis alle rækker igen' : 'Skjul overflødige rækker', function () {
          change(function () { st.hideRedundantCases = !hideRedundant; });
        }, { kind: 'ghost', k: 'case-redundant-rows' }) : null
      ]));
      v.a.push(extra('Hvad med de andre dataelementer?', 'Hver test har også en aktivitet. Her er den holdt fast på kajakroning. I del 2 ser du, hvordan du dækker flere dataelementer på én gang.'));
    }
    if (s === 'testcase' && st.ip === 1) {
      title(RECIPE_TITLE); para('Klik på opskriften for at læse den i stort format og udskrive den.');
      v.a.push(pickable(recipeDoc(false), 'Åbn opskriften på EP i stort format', 'recipe-doc', function () { openOver([recipeDoc(true)], RECIPE_TITLE + ' i stort format'); }), h('div', { 'class': 'pct-nextpart' }, [h('p', { html: 'Du er nu færdig med denne del. Tryk på <strong>Afslut</strong> for at komme tilbage til oversigten over testteknikkerne.' })]));
    }
    if (s !== 'intro') { if (s !== 'sort' && s !== 'find') rule(); v.a.push(fbNode()); }
    return v;
  }

  function recipeTitle() {
    return PART === 1 ? RECIPE_TITLE : 'Opskriften på ' + (PART === 5 ? 'risikobaseret EP og BVA' : CONF.name);
  }

  function recipeSteps() {
    if (PART === 1) return RECIPE;
    if (PART === 2) return [
      ['Find sættene af partitioner.', 'Ét sæt for hvert dataelement.'],
      ['Dæk de gyldige partitioner.', 'Lad hver ny test dække så mange nye partitioner som muligt.'],
      ['Tilføj de ugyldige partitioner.', 'Én ugyldig partition pr. test med gyldige værdier i resten.'],
      ['Skriv forventet resultat.', 'Gør hver række til en test.'],
      ['Tjek outputpartitionerne.', 'Tilføj en test, hvis en partition mangler.'],
      ['Mål dækningen.', 'Del antallet af dækkede partitioner med antallet i alle sættene.'],
      ['Overvej kombinationerne.', 'Tilføj test for kombinationer, hvor risikoen er størst.']
    ];
    // Del 5 følger opskriften på risikobaseret PCT: forbered, find risici, vurdér, beregn, vælg, test og følg risikodækningen.
    if (PART === 5) return [
      ['Find partitionerne og grænserne.', 'Del dataelementet i partitioner, og sæt en streg ved hver grænse mellem sorterede partitioner. Aftal det mindste trin, fx én krone.'],
      ['Find risiciene.', 'Skriv for hver grænse, hvad der kan gå galt for brugerne eller organisationen. Få både udviklere og forretning med.'],
      ['Vurdér sandsynlighed og effekt.', 'Sandsynlighed: hvor sandsynligt er det, at der er en defekt? Effekt: hvor slemt er det, hvis defekten slipper ud i drift? Begge 1 til 5.'],
      ['Beregn risikoprioriteten.', 'RPN = sandsynlighed x effekt, 1 til 25. Sortér risikoregistret med den højeste øverst.'],
      ['Vælg testteknik ved hver grænse.', 'Aftal, hvilken testteknik hver risikoklasse får. Et eksempel: lav risiko kun EP, middel risiko EP + 2-værdi BVA, høj risiko EP + 3-værdi BVA. Test den højeste risiko først.'],
      ['Saml testværdierne.', 'Tag grænseværdierne med ved 2-værdi og 3-værdi BVA, og naboerne ved 3-værdi BVA. Tilføj én værdi fra hver partition, som ingen grænseværdi rammer. Fjern dubletter.'],
      ['Lav test.', 'Skriv testdata og forventet resultat for hver værdi. Vælg, hvilken indgang værdien testes igennem.'],
      ['Følg risikodækningen.', 'Opgør EP (dækkede partitioner) og BVA (testede grænseværdier) hver for sig. Rapportér testteknikken ved hver grænse, og hvilke risici der ikke er dækket. Opdatér registret, når der sker ændringer.']
    ];
    var method = PART === 3
      ? ['Vælg værdierne ved grænsen.', 'Test værdien lige på hver side af hver streg.']
      : ['Find begge naboer.', 'Tag hver grænseværdi og dens to naboer med. Fjern dubletter.'];
    return [
      ['Find de sorterede partitioner.', 'Aftal det mindste trin, fx én krone eller én dag.'],
      ['Sæt en streg ved hver grænse.', 'Skriv værdierne på hver sin side af stregen.'],
      method,
      ['Vælg, hvor du vil teste værdierne.', 'Test via de relevante indgange. Notér, hvor en værdi bliver stoppet.'],
      ['Lav test.', 'Skriv testdata og forventet resultat for hver værdi.'],
      ['Mål dækningen.', 'Del antallet af testede værdier med antallet af krævede værdier. Beskriv metoden og eventuelle udeladelser.']
    ];
  }

  function sortedValues(values) {
    return unique(values).sort(function (a, b) { return a - b; });
  }

  function riskPriority(risk) { return risk.s * risk.e; }
  function riskKey(priority) { return priority >= 12 ? 'high' : priority >= 5 ? 'mid' : 'low'; }
  function riskLevel(risk) { return RISK_CLASS[riskKey(riskPriority(risk))].name; }
  function riskPill(key, label) { return h('span', { 'class': 'pct-risk pct-risk-' + key, text: label }); }
  /* Metoden ved en grænse i del 5: 1 = kun EP, 2 = EP + 2-værdi BVA, 3 = EP + 3-værdi BVA.
     Fordelingen efter risikoklasse er et eksempel: lav = kun EP, middel = EP + 2-værdi BVA,
     høj = EP + 3-værdi BVA. 0 betyder, at der ikke er valgt endnu. */
  function recommendedDepth(risk) { var level = riskLevel(risk); return level === 'Høj' ? 3 : level === 'Middel' ? 2 : 1; }
  function methodName(depth) { return depth === 1 ? 'Kun EP' : PART === 5 ? 'EP + ' + depth + '-værdi BVA' : depth + '-værdi BVA'; }
  function valuesAtCut(cut, depth, stepSize) {
    if (depth === 2) return [cut.left, cut.right];
    if (depth === 3) return sortedValues([cut.left - stepSize, cut.left, cut.left + stepSize, cut.right - stepSize, cut.right, cut.right + stepSize]);
    return [];
  }
  function bvaPlan(depths, onlyChosen) {
    return streger(AMOUNT).map(function (cut, i) {
      var depth = PART === 5 ? (depths[i] || (onlyChosen ? 0 : recommendedDepth(RISKS[i]))) : PART === 4 ? 3 : 2;
      return { cut: cut, depth: depth, risk: RISKS[i], values: valuesAtCut(cut, depth, AMOUNT.step) };
    });
  }
  function planValues(plan) {
    var values = sortedValues(plan.flatMap(function (item) { return item.values; }));
    return PART === 5 ? sortedValues(values.concat(epValues(values))) : values;
  }
  // Del 5: EP dækker alle partitioner. En partition, som ingen grænseværdi rammer,
  // får sin repræsentative værdi med (fx 5.000 kr., når der kun er valgt EP ved mindstebeløbet).
  function epValues(boundaryValues) {
    return AMOUNT.parts.filter(function (part) {
      return !boundaryValues.some(function (value) { return partOf(AMOUNT, value) === part; });
    }).map(function (part) { return part.rep; });
  }
  function coverageOf(required, tested) {
    return required.filter(function (value) { return tested.indexOf(value) >= 0; }).length;
  }
  function cutLabel(cut) { return fmt(cut.left) + ' | ' + fmt(cut.right); }

  function cutFigure(el, cut, depth) {
    var values = valuesAtCut(cut, depth, el.step);
    var left = partOf(el, cut.left);
    var right = partOf(el, cut.right);
    var showContext = el === DEADLINE && depth === 3;
    var positions = showContext ? [values[0] - el.step].concat(values, [values[values.length - 1] + el.step]) : values;
    var columns = '--epb-positions:' + positions.length;
    var rows = [
      h('div', { 'class': 'epb-axis-treatments' }, [
        h('span', { 'class': left.valid ? 'epb-axis-valid' : 'epb-axis-invalid', text: left.result }),
        h('span', { 'class': right.valid ? 'epb-axis-valid' : 'epb-axis-invalid', text: right.result })
      ]),
      h('div', { 'class': 'epb-axis-values', style: columns }, positions.map(function (value) {
        var boundary = value === cut.left || value === cut.right;
        return h(boundary ? 'strong' : 'span', {
          'class': values.includes(value) ? '' : 'epb-axis-context',
          text: fmt(value)
        });
      }))
    ];
    if (depth === 3) {
      rows.push(h('div', { 'class': 'epb-neighbour-ranges', style: columns }, [cut.left, cut.right].map(function (boundary, index) {
        var neighbours = [boundary - el.step, boundary, boundary + el.step];
        var start = positions.indexOf(neighbours[0]) + 1;
        var label = 'Omkring ' + (el === DEADLINE ? 'dag ' : '') + fmt(boundary);
        return h('div', {
          'class': 'epb-neighbour-range',
          role: 'group',
          'aria-label': label + ': ' + neighbours.map(fmt).join(', '),
          style: 'grid-column:' + start + '/span 3;grid-row:' + (index + 1)
        }, [
          h('span', { 'class': 'epb-neighbour-bracket', 'aria-hidden': 'true' }),
          h('span', { 'aria-hidden': 'true', text: label })
        ]);
      })));
    }
    if (showContext) rows.push(h('p', { 'class': 'epb-axis-note', text: 'Dag 12 og 17 er vist til orientering. De indgår ikke i testen ved fristen.' }));
    return h('div', { 'class': 'epb-cut-figure', role: 'group', 'aria-label': el.name + ', grænse mellem ' + fmt(cut.left) + ' og ' + fmt(cut.right) }, rows);
  }

  /* ---------- Del 5: risikoanalysen. Samme udseende som i PCT del 3. ---------- */

  // De tre grænser som kort under hinanden. mode 'risk' farver kortene efter risikoklasse.
  function riskFigure(mode) {
    var cuts = streger(AMOUNT);
    var cards = RISKS.map(function (risk, i) {
      var key = riskKey(riskPriority(risk));
      return h('div', { 'class': 'epb-riskcard' + (mode === 'risk' ? ' is-' + key : '') }, [
        h('p', { 'class': 'epb-riskcard-head' }, [
          h('strong', { text: risk.name }),
          mode === 'risk' ? riskPill(key, riskPriority(risk) + ' · ' + RISK_CLASS[key].name) : null
        ]),
        cutFigure(AMOUNT, cuts[i], 2)
      ]);
    });
    cards.push(h('p', { 'class': 'pct-caption', text: mode === 'risk' ? 'Grænserne farvet efter risikoklasse.' : 'De tre grænser for Ansøgt beløb i hele kroner.' }));
    return h('div', { 'class': 'epb-riskfig', role: 'group', 'aria-label': 'De tre grænser for Ansøgt beløb' + (mode === 'risk' ? ', farvet efter risikoklasse' : '') }, cards);
  }

  // Risikoregistret: sorteret med den højeste risikoprioritet øverst.
  // hideId er den risiko, hvis risikoprioritet deltageren selv regner ud. Den vises som et spørgsmålstegn.
  function riskRegister(hideId) {
    var cuts = streger(AMOUNT);
    var rows = RISKS.map(function (risk, i) { return { risk: risk, cut: cuts[i] }; });
    rows.sort(function (a, b) { return riskPriority(b.risk) - riskPriority(a.risk); });
    return h('div', { 'class': 'pct-tablewrap' }, [h('table', { 'class': 'pct-table pct-table-risk pct-table-stack' }, [
      h('thead', {}, [h('tr', {}, [['Grænse og risiko'], ['S', 'Sandsynlighed'], ['E', 'Effekt'], ['RPN', 'Risikoprioritet']].map(function (t) {
        return h('th', { scope: 'col' }, t[1] ? [h('abbr', { title: t[1], text: t[0] })] : [t[0]]);
      }))]),
      h('tbody', {}, rows.map(function (row) {
        var risk = row.risk;
        var key = riskKey(riskPriority(risk));
        return h('tr', {}, [
          h('th', { scope: 'row' }, [risk.name, h('small', { text: 'Grænsen ' + cutLabel(row.cut) + ' kr. ' + risk.why })]),
          h('td', { 'data-l': 'Sandsynlighed (S)', 'class': 'pct-num-cell' }, [h('strong', { text: String(risk.s) })]),
          h('td', { 'data-l': 'Effekt (E)', 'class': 'pct-num-cell' }, [h('strong', { text: String(risk.e) })]),
          h('td', { 'data-l': 'Risikoprioritet (RPN)', 'class': 'pct-num-cell' }, risk.id === hideId ? [h('strong', { text: '?' })] : [riskPill(key, String(riskPriority(risk))), h('small', { 'class': 'pct-riskname', text: RISK_CLASS[key].name })])
        ]);
      }))
    ])]);
  }

  /* Risikomatrix 5 x 5, tegnet som SVG: effekt (E) lodret og sandsynlighed (S) vandret,
     med to akser med pilespids. Risiciene står som små sedler i deres felt. */
  var MX_FILL = { high: '#fee2e2', mid: '#fef3c7', low: '#dcfce7' };
  function riskMatrix() {
    var C = 80, X0 = 70, Y0 = 44, N5 = 5; // feltstørrelse og gitterets øverste venstre hjørne
    var XE = X0 + N5 * C, YE = Y0 + N5 * C; // gitterets højre og nederste kant
    var svg = sv('svg', { viewBox: '0 0 530 500', 'class': 'pct-matrixsvg', role: 'img',
      'aria-label': 'Risikomatrix med effekt (E) lodret og sandsynlighed (S) vandret. ' + RISKS.map(function (risk) { return risk.name + ': S ' + risk.s + ', E ' + risk.e + ', risikoprioritet ' + riskPriority(risk); }).join('. ') + '.' });
    var defs = sv('defs', {}, svg);
    defs.innerHTML = '<marker id="epb-mx-arrow" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="9" markerHeight="9" orient="auto"><path d="M1 1 L11 6 L1 11 Z" fill="#111827"/></marker>';
    var t = function (x, y, value, cls, anchor, attrs) {
      var el = sv('text', { x: x, y: y, 'class': cls, 'text-anchor': anchor || 'middle' }, svg);
      Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
      el.textContent = value;
      return el;
    };
    // Felterne med risikoklassens farve.
    for (var e = 1; e <= N5; e++) {
      for (var s = 1; s <= N5; s++) {
        var r = sv('rect', { x: X0 + (s - 1) * C + 2, y: Y0 + (N5 - e) * C + 2, width: C - 4, height: C - 4, rx: 6, fill: MX_FILL[riskKey(s * e)] }, svg);
        sv('title', {}, r).textContent = 'S ' + s + ' x E ' + e + ' = ' + (s * e);
      }
    }
    // Akserne med pilespids, tallene langs akserne og aksernes navne.
    sv('line', { x1: X0, y1: YE, x2: XE + 34, y2: YE, 'class': 'pct-mx-axis', 'marker-end': 'url(#epb-mx-arrow)' }, svg);
    sv('line', { x1: X0, y1: YE, x2: X0, y2: Y0 - 32, 'class': 'pct-mx-axis', 'marker-end': 'url(#epb-mx-arrow)' }, svg);
    for (var n = 1; n <= N5; n++) {
      t(X0 + (n - 0.5) * C, YE + 24, String(n), 'pct-mx-num');
      t(X0 - 14, Y0 + (N5 - n + 0.5) * C + 6, String(n), 'pct-mx-num', 'end');
    }
    t(X0 + N5 * C / 2, YE + 52, 'Sandsynlighed (S)', 'pct-mx-axisname');
    t(24, Y0 + N5 * C / 2, 'Effekt (E)', 'pct-mx-axisname', 'middle', { transform: 'rotate(-90 24 ' + (Y0 + N5 * C / 2) + ')' });
    // Risiciene som sedler i deres felt.
    RISKS.forEach(function (risk) {
      var cx = X0 + (risk.s - 0.5) * C;
      var cy = Y0 + (N5 - risk.e + 0.5) * C;
      var lines = risk.short.split(' ');
      var hgt = lines.length * 16 + 10;
      sv('rect', { x: cx - C / 2 + 3, y: cy - hgt / 2, width: C - 6, height: hgt, rx: 5, 'class': 'pct-mx-note' }, svg);
      lines.forEach(function (ln, i) { t(cx, cy - (lines.length - 1) * 8 + i * 16 + 5, ln, 'pct-mx-notetext'); });
    });
    return h('div', { 'class': 'pct-matrixwrap' }, [
      svg,
      h('p', { 'class': 'pct-muted pct-small' }, ['Farverne viser risikoklassen: ',
        riskPill('high', 'Høj 12-25'), ' ', riskPill('mid', 'Middel 5-11'), ' ', riskPill('low', 'Lav 1-4')])
    ]);
  }

  // Skemaet med eksemplets testteknik for hver risikoklasse, og hvad den kræver ved en grænse.
  function effortTable() {
    var rows = [
      ['high', 3, 'De to grænseværdier og deres naboer: 4 testværdier.'],
      ['mid', 2, 'Værdien lige på hver side af grænsen: 2 testværdier.'],
      ['low', 1, 'Ingen. Én værdi fra hver partition er nok.']
    ];
    var heads = ['Risikoklasse', 'Testteknik (eksempel)', 'Testværdier ved grænsen'];
    return h('div', { 'class': 'pct-tablewrap' }, [h('table', { 'class': 'pct-table pct-table-stack' }, [
      h('thead', {}, [h('tr', {}, heads.map(function (label) { return h('th', { scope: 'col', text: label }); }))]),
      h('tbody', {}, rows.map(function (row) {
        return h('tr', {}, [
          h('th', { scope: 'row' }, [riskPill(row[0], RISK_CLASS[row[0]].name), h('small', { text: 'RPN ' + RISK_CLASS[row[0]].range })]),
          h('td', { 'data-l': heads[1] }, [h('strong', { text: methodName(row[1]) })]),
          h('td', { 'data-l': heads[2], text: row[2] })
        ]);
      }))
    ])]);
  }

  function recordAnswer(key, options) {
    return choicePrompt(key, options);
  }

  function choicePrompt(key, options) {
    var selected = st.pendingAnswers[key] ?? st.answers[key];
    return h('div', { 'class': 'epb-answers' }, [
      h('div', { 'class': 'pct-row' }, options.map(function (option, i) {
        return btn(option.label, function () {
          change(function () { st.pendingAnswers[key] = i; delete st.answers[key]; msg = null; });
        }, { kind: 'ghost', k: key + '-' + i, pressed: selected === i, wrong: st.answers[key] === i && !option.ok });
      })),
      btn('Tjek mit resultat', function () {
        change(function () {
          st.answers[key] = selected;
          say(options[selected].feedback, options[selected].ok ? 'ok' : 'no');
        });
      }, { k: key + '-check', disabled: selected == null })
    ]);
  }
  function cutExercise(el, cut, values, key) {
    var choices = [];
    var selected = st.pendingAnswers[key] || st.cut;
    var feedback = {};
    values.forEach(function (value, i) {
      choices.push(btn(fmt(value), function () {
        change(function () {
          st.pendingAnswers[key] = key + ':value:' + value; st.cut = '';
          msg = null;
        });
      }, { kind: 'ghost', k: key + '-value-' + i, pressed: selected === key + ':value:' + value, wrong: st.cut === key + ':value:' + value }));
      feedback[key + ':value:' + value] = ['En streg står mellem to værdier. Vælg et mellemrum.', 'no'];
      if (i === values.length - 1) return;
      var next = values[i + 1];
      var correct = value === cut.left && next === cut.right;
      feedback[key + ':' + value] = [correct ? 'Rigtigt. Stregen står mellem de to partitioner.' : 'Læs reglen igen. Hvad er den sidste værdi i partitionen til venstre?', correct ? 'ok' : 'no'];
      choices.push(btn('Streg mellem ' + fmt(value) + ' og ' + fmt(next), function () {
        change(function () {
          st.pendingAnswers[key] = key + ':' + value; st.cut = '';
          msg = null;
        });
      }, { kind: 'ghost', k: key + '-gap-' + i, pressed: selected === key + ':' + value, wrong: !correct && st.cut === key + ':' + value }));
    });
    return h('div', { 'class': 'epb-exercise' }, [
      h('div', { 'class': 'pct-row' }, choices.filter(function (_, i) { return i % 2 === 0; })),
      h('div', { 'class': 'pct-row' }, choices.filter(function (_, i) { return i % 2 === 1; })),
      btn('Tjek mit resultat', function () { change(function () { st.cut = selected; say(feedback[selected][0], feedback[selected][1]); }); }, { k: key + '-check', disabled: !feedback[selected] }),
      st.cut === key + ':' + cut.left ? cutFigure(el, cut, 2) : null
    ]);
  }

  function chapterTable(headers, rows) {
    return h('div', { 'class': 'pct-tablewrap' }, [
      h('table', { 'class': 'pct-table pct-table-stack epb-chapter-table' }, [
        h('thead', {}, [h('tr', {}, headers.map(function (label) { return h('th', { scope: 'col', text: label }); }))]),
        h('tbody', {}, rows.map(function (row) {
          return h('tr', {}, row.map(function (value, i) {
            return h(i === 0 ? 'th' : 'td', { scope: i === 0 ? 'row' : null, 'data-l': headers[i], 'data-label': headers[i] }, [value]);
          }));
        }))
      ])
    ]);
  }

  function bvaChoice(value, tested, group) {
    return btn(money(value), function () {
      change(function () {
        var index = st.scopeValues.indexOf(value);
        if (index === -1) st.scopeValues.push(value);
        else st.scopeValues.splice(index, 1);
        msg = null;
      });
    }, { kind: 'ghost', k: 'bva-value-' + value + '-' + group, pressed: tested.indexOf(value) >= 0 });
  }

  function bvaCoverageView(v) {
    var plan = bvaPlan(st.depths);
    var required = planValues(plan);
    var tested = st.scopeValues;
    v.para('Slå værdierne til én ad gangen. Tælleren viser, hvor mange dækningselementer du har testet i øvelsen.');
    v.a.push(meter(coverageOf(required, tested), required.length, 'testværdier'));
    if (PART === 4) {
      v.para('I STYR-casen ligger de tre beløbsgrænser så langt fra hinanden, at ingen testværdier går igen på tværs af grænserne.');
      v.a.push(extra('Sammenlign med 2-værdi BVA', 'De seks grænseværdier giver 100 % dækning med 2-værdi BVA og 50 % med 3-værdi BVA. Naboerne tæller også med ved 3-værdi BVA.'));
      v.a.push(h('details', {}, [
        h('summary', { 'class': 'pct-more-btn epb-figure-summary', text: 'Se naboerne ved hver grænse' })
      ].concat(plan.map(function (item) { return cutFigure(AMOUNT, item.cut, 3); }))));
    }
    v.fig = h('div', { 'class': 'epb-exercise' }, plan.map(function (item, i) {
      return h('div', { 'class': 'epb-choice-row' }, [
        h('p', { text: cutLabel(item.cut) + ' kr. · ' + methodName(item.depth) }),
        item.values.length ? h('div', { 'class': 'pct-row' }, item.values.map(function (value) { return bvaChoice(value, tested, i); })) : null,
        h('p', { text: item.values.length ? coverageOf(item.values, tested) + ' af ' + item.values.length + ' krævede ved denne grænse' : 'Ingen grænseværdier. Partitionerne på begge sider dækkes af EP.' })
      ]);
    }).concat(PART === 3 ? [h('div', { 'class': 'epb-choice-row' }, [
      h('p', { text: 'En værdi midt i en partition' }),
      h('div', { 'class': 'pct-row' }, [bvaChoice(AMOUNT.parts[1].rep, tested, 'ep')]),
      h('p', { text: 'Slå den til, og se, om dækningen stiger.' })
    ])] : []));
    v.interactive = true;
    var missing = required.filter(function (value) { return tested.indexOf(value) < 0; });
    v.a.push(h('p', { role: 'status', text: missing.length ? 'Mangler: ' + missing.map(fmt).join(', ') + ' kr.' : 'Alle krævede værdier er dækket.' }));
    var extraValues = tested.filter(function (value) { return required.indexOf(value) < 0; });
    if (extraValues.length) v.para(extraValues.map(fmt).join(', ') + ' kr. giver ingen ekstra dækning med de valgte metoder.');
    v.a.push(h('div', { 'class': 'pct-row' }, [
      btn('Udfyld kun grænseværdierne', function () { change(function () { st.scopeValues = twoValue(AMOUNT); }); }, { kind: 'ghost' }),
      btn('Vis en løsning', function () { change(function () { st.scopeValues = required.slice(); }); }),
      btn('Ryd', function () { change(function () { st.scopeValues = []; }); }, { kind: 'ghost' })
    ]));
  }

  function bvaView(v) {
    var s = st.step;
    var cuts = streger(AMOUNT);
    var dayCut = streger(DEADLINE)[0];
    if (s === 'cut') {
      v.para('Supplerende oplysninger skal være modtaget senest dag 14. Sæt stregen mellem de to dage, hvor reglen skifter.');
      v.fig = cutExercise(DEADLINE, dayCut, [13, 14, 15, 16], 'day-cut');
      v.interactive = true;
      v.a.push(point('Stregen viser grænsen mellem partitionerne. Værdierne står på hver sin side.'));
    }
    if (s === 'boundary') {
      v.para('Find først grænsen, hvor en ansøgning går fra almindelig sagsbehandling til udvidet kontrol.');
      v.fig = cutExercise(AMOUNT, cuts[1], valuesAtCut(cuts[1], 3, AMOUNT.step), 'amount-cut');
      v.interactive = true;
      v.a.push(extra('Alle tre grænser', cuts.map(function (cut) { return cutLabel(cut) + ' kr.'; }).join('<br>')));
    }
    if (s === 'neighbours') {
      v.para('Fristen ligger mellem dag 14 og 15. Det er de to grænseværdier. Dag 13 og 16 er deres yderste naboer.');
      v.para('Dag 14 og 15 ligger i begge parenteser i figuren. Tæl dem én gang hver. Så får du fire forskellige testværdier: dag 13, 14, 15 og 16.');
      v.fig = cutFigure(DEADLINE, dayCut, 3);
      var exampleCuts = [{ left: 19, right: 20 }, { left: 22, right: 23 }, { left: 29, right: 30 }];
      var exampleValues = exampleCuts.flatMap(function (cut) { return valuesAtCut(cut, 3, AMOUNT.step); });
      var total = unique(exampleValues).length;
      v.a.push(h('h3', { 'class': 'epb-neighbour-question', text: 'Prøv med tre beløbsgrænser' }));
      v.para('Beløbene i dette eksempel er i hele kroner. Grænserne ligger ved ' + exampleCuts.map(function (cut) {
        return '<strong class="epb-cut-label">' + cutLabel(cut) + ' kr.</strong>';
      }).join(', ') + '. Nogle af grænserne ligger tæt på hinanden.');
      v.para('Hvor mange forskellige testværdier får du med 3-værdi BVA, når du tæller hver værdi én gang?');
      v.a.push(recordAnswer('overlap-count', [9, 11, 12].map(function (n) {
        return { label: String(n), ok: n === total, feedback: n === total
          ? 'Rigtigt. De tre grænser giver 18–21, 21–24 og 28–31 kr. Du får 4 + 4 + 4 værdier, men 21 kr. tæller kun én gang. Det giver 11.'
          : n === 12 ? 'Du har fundet fire værdier ved hver grænse. Sammenlign de to første sæt. Hvilken værdi går igen?'
          : 'Find først fire værdier pr. grænse. Saml dem derefter, og tæl hver værdi én gang.' };
      })));
    }
    if (s === 'bva-coverage') bvaCoverageView(v);
    if (s === 'amount-defect' || s === 'day-defect') {
      var el = s === 'amount-defect' ? AMOUNT : DEADLINE;
      var cut = s === 'amount-defect' ? cuts[1] : dayCut;
      var candidates = s === 'amount-defect' ? [cut.left, AMOUNT.parts[1].rep, cut.right] : [cut.left - 1, cut.right + 1];
      var actual = s === 'amount-defect'
        ? function (n) { return n >= cut.left ? AMOUNT.parts[2].result : partOf(el, n).result; }
        : function (n) { return n === cut.left ? DEADLINE.parts[0].result : DEADLINE.parts[1].result; };
      var display = s === 'amount-defect' ? money : function (n) { return 'Dag ' + n; };
      v.para(s === 'amount-defect'
        ? 'Ifølge kravet skal beløb over 500.000 kr. gå til udvidet kontrol. Uffe har ved en fejl skrevet <code>beløb &gt;= 500000</code> i sin kode. Hvilken testværdi afslører defekten?'
        : 'Kravet siger senest dag 14. Uffe har ved en fejl skrevet <code>dag == 14</code> i sin kode. Dag 14 og 15 giver begge det forventede resultat. Hvilken nabo afslører defekten?');
      v.fig = cutFigure(el, cut, s === 'amount-defect' ? 2 : 3);
      v.a.push(recordAnswer(s, candidates.map(function (n) {
        var expected = partOf(el, n).result;
        var result = actual(n);
        return { label: display(n), ok: expected !== result, feedback: expected !== result
          ? 'Rigtigt. Forventet: ' + expected + '. Faktisk: ' + result + '. Det er en afvigelse.'
          : 'Forventet og faktisk resultat er det samme: ' + result + '.' };
      })));
      if (typeof st.answers[s] === 'number') {
        var tested = s === 'amount-defect' ? sortedValues(candidates.concat([AMOUNT.parts[2].rep])) : sortedValues([cut.left, cut.right, candidates[st.answers[s]]]);
        v.b.push(chapterTable(['Testværdi', 'Forventet resultat', 'Faktisk resultat', 'Afvigelse'], tested.map(function (n) {
          var expected = partOf(el, n).result;
          return [display(n), expected, actual(n), expected === actual(n) ? 'Nej' : 'Ja'];
        })));
      }
    }
    if (s === 'impossible') {
      v.para('Skeln mellem det, der fysisk kan ske, og de data, en applikation kan modtage.');
      v.para('<strong>En mobiltelefon kan ikke have et batteriniveau under 0 %.</strong> En app kan alligevel modtage tallet −1 som data, fx fra en forkert måling eller en import. Prøv at give appen værdien, og se, hvordan den håndterer den.');
      v.para('<strong>Prøv at taste −1 i beløbsfeltet.</strong> Et felt, der kun tager cifre, kan fx stoppe minustegnet, så der står 1 tilbage. Se, hvad der faktisk sker. Hvis applikationen også modtager beløb fra fx en filimport eller et API, kan du teste værdien via den indgang.');
      v.para('<strong>Notér, hvor værdien bliver stoppet.</strong> Hvis feltet stopper den, har du testet feltet. Kan du ikke få værdien frem til beløbsreglen via de relevante indgange, så skriv, hvad du forsøgte, og at selve beløbsreglen ikke blev testet med den værdi.');
      v.a.push(extra('EP og BVA i ISTQB', 'Med EP vælger du testværdier fra gyldige og ugyldige partitioner. Med BVA vælger du værdier ved grænserne. I den konkrete test afgør du også, hvordan værdien skal komme ind, og hvilken del af systemet du vil undersøge.'));
      v.a.push(extra('Edge cases', 'En edge case er en situation ved en ydergrænse for, hvad systemet skal håndtere. Det kan fx være<ul>' +
        '<li>En ansøgning på præcis 2.000.000 kr., det højeste tilladte beløb.</li>' +
        '<li>Et svar, der kommer på selve fristdagen, dag 14.</li>' +
        '<li>En fil, der er præcis så stor, som uploadfeltet tillader.</li>' +
        '<li>En søgning med nul resultater, hvor systemet skal vise en tom resultatliste eller en besked.</li></ul>'));
    }
    // ---------- del 5: risikoanalysen er lavet på forhånd. Deltageren regner én risikoprioritet ud. ----------
    if (s === 'rpn') {
      var rpnDone = st.answers.rpn5 === 2;
      v.para('Teamet har lavet en produktrisikoanalyse med PRAM. For hver grænse har de skrevet, hvad der kan gå galt, og vurderet sandsynlighed (S) og effekt (E) fra 1 til 5.');
      v.para('Risikoprioriteten (RPN) er S x E, et tal fra 1 til 25. Den giver risikoklassen: ' + ['low', 'mid', 'high'].map(function (key) {
        return riskPill(key, RISK_CLASS[key].name + ' ' + RISK_CLASS[key].range).outerHTML;
      }).join(' '));
      v.a.push(riskRegister(rpnDone ? null : 'loft'));
      v.para('Loftet for tilskud har S = 2 og E = 4. <mark>Hvad er risikoprioriteten?</mark>');
      v.a.push(recordAnswer('rpn5', [
        { label: '16', feedback: '16 er 4 x 4. Her er det 2 x 4.' },
        { label: '6', feedback: '6 er S plus E. Risikoprioriteten er S gange E.' },
        { label: '8', ok: true, feedback: 'Rigtigt: 2 x 4 = 8. Det giver risikoklassen Middel. Nu er risikoregistret udfyldt.' }
      ]));
      v.a.push(fbNode()); v.fbPlaced = true;
      v.a.push(extra('Teamets begrundelser', 'Sandsynligheden vurderes af dem, der kender systemet, fx udviklerne. Effekten vurderes af dem, der kender forretningen, fx produktejeren.<br>' + RISKS.map(function (risk) {
        return '<strong>' + risk.name + ':</strong> S ' + risk.s + ': ' + risk.sT + ' E ' + risk.e + ': ' + risk.eT;
      }).join('<br>')));
      v.a.push(h('details', { 'class': 'epb-tests-details' }, [
        h('summary', { 'class': 'pct-more-btn epb-figure-summary', text: 'Se risikomatricen' }),
        riskMatrix()
      ]));
    }
    // ---------- del 5: testteknik styret af risikoanalysen ----------
    if (s === 'effort') {
      v.para('Du behøver ikke teste alle grænser lige grundigt. Lad risikoklassen afgøre testteknikken ved hver grænse: Jo højere risiko, jo flere testværdier ved grænsen.');
      v.a.push(effortTable());
      v.para('EP er grundlaget ved alle grænser: Hver partition får mindst én testværdi. BVA lægger testværdier oveni ved grænsen.');
      v.a.push(extra('Et eksempel, ikke en regel', 'Fordelingen er et eksempel. I et rigtigt projekt aftaler I selv, hvilke testteknikker hver risikoklasse skal have. Pointen er, at grundigheden følger risikoen: Flere testværdier finder flere defekter, men koster flere test. Samme idé kan bruges ved andre testteknikker, fx PCT level 1 ved lav og middel risiko og PCT level 2 ved høj.'));
    }
    if (s === 'depth') {
      v.para('Hver grænse har fået sin risikoklasse i risikoregistret. <mark>Vælg testteknik ved hver grænse</mark> ud fra risikoklassen.');
      v.a.push(extra('Fordelingen i eksemplet', 'Lav risiko: kun EP, altså én værdi fra hver partition. Middel risiko: EP + 2-værdi BVA. Høj risiko: EP + 3-værdi BVA.'));
      v.fig = h('div', { 'class': 'epb-exercise' }, bvaPlan(st.depths, true).map(function (item, i) {
        var key = riskKey(riskPriority(item.risk));
        return h('div', { 'class': 'epb-choice-row', role: 'group', 'aria-label': item.risk.name }, [
          h('p', { 'class': 'epb-riskcard-head' }, [h('strong', { text: item.risk.name }), riskPill(key, riskPriority(item.risk) + ' · ' + RISK_CLASS[key].name)]),
          h('p', { 'class': 'epb-hint', text: 'Grænsen ' + cutLabel(item.cut) + ' kr.' }),
          h('div', { 'class': 'pct-row' }, [1, 2, 3].map(function (depth) {
            return btn(methodName(depth), function () {
              change(function () { st.depths[i] = depth; st.pendingAnswers["depth-" + i] = true; delete st.answers.defect5; msg = null; });
            }, { kind: 'ghost', k: 'depth-' + i + '-' + depth, pressed: item.depth === depth, wrong: st.depthChecked && !st.pendingAnswers["depth-" + i] && item.depth === depth && depth !== recommendedDepth(item.risk) });
          })),
          item.depth ? h('p', { text: item.values.length ? 'Testværdier ved grænsen: ' + item.values.map(fmt).join(', ') + ' kr.' : 'Ingen værdier ved grænsen. EP dækker partitionerne på begge sider.' }) : null
        ]);
      }));
      v.interactive = true;
      var plan = bvaPlan(st.depths, true);
      var complete = plan.every(function (item) { return item.depth; });
      v.a.push(h('div', { 'class': 'pct-row' }, [btn('Tjek mit resultat', function () {
        // Vurderingen står i kortet nedenfor; valg, der ikke følger eksemplet, bliver røde.
        change(function () {
          st.depthChecked = true; RISKS.forEach(function (_, i) { delete st.pendingAnswers["depth-" + i]; });
          msg = null;
        });
      }, { disabled: !complete, k: 'depth-check' }), btn('Vis løsningen', function () {
        change(function () {
          RISKS.forEach(function (risk, i) { st.depths[i] = recommendedDepth(risk); delete st.pendingAnswers["depth-" + i]; });
          st.depthChecked = true; delete st.answers.defect5;
          say('Løsningen følger risikovurderingen.', 'info');
        });
      }, { kind: 'ghost', k: 'depth-solution' })]));
      // Vurderingen af valget vises, når det er tjekket. Samme tre udfald som ved valget af level i PCT del 3.
      if (complete && st.depthChecked && !RISKS.some(function (_, i) { return st.pendingAnswers["depth-" + i]; })) {
        var need = planValues(plan).length;
        var all3 = planValues(streger(AMOUNT).map(function (cut, i) { return { cut: cut, depth: 3, risk: RISKS[i], values: valuesAtCut(cut, 3, AMOUNT.step) }; })).length;
        var under = plan.filter(function (item) { return item.depth < recommendedDepth(item.risk); });
        var over = plan.filter(function (item) { return item.depth > recommendedDepth(item.risk); });
        var grade = under.length ? 'bad' : over.length ? 'ok' : 'good';
        var gradeText = { good: 'Godt valg', ok: 'Sikkert, men dyrt', bad: 'Ikke så godt' }[grade];
        var advice = grade === 'good' ? 'Det følger risikoanalysen: Den grundigste test ligger, hvor risikoprioriteten er højest. Du klarer dig med ' + need + ' testværdier i stedet for ' + all3 + ' med EP + 3-værdi BVA ved alle grænser.'
          : grade === 'ok' ? 'Alle grænser testes mindst så grundigt, som risikoklassen kræver. Men ved ' + over.map(function (item) { return item.risk.name.toLowerCase(); }).join(' og ') + ' bruger du flere testværdier, end risikoen lægger op til.'
          : 'Ved ' + under.map(function (item) { return item.risk.name.toLowerCase(); }).join(' og ') + ' testes der mindre grundigt, end risikoklassen kræver.' + (under.some(function (item) { return item.risk.id === 'udv'; }) ? ' Det gælder den grænse, der har den højeste risikoprioritet.' : '');
        v.a.push(h('div', { 'class': 'pct-card pct-card-' + grade }, [
          h('p', {}, [h('strong', { text: gradeText + '. ' }), 'Dine valg kræver ', h('strong', { text: need + ' forskellige testværdier' }), '.']),
          h('p', { text: advice })
        ]));
      } else if (complete) {
        v.a.push(h('p', { role: 'status', text: 'Dine valg kræver ' + planValues(plan).length + ' forskellige testværdier.' }));
      }
    }
    if (s === 'defect5') {
      var bugCut = cuts[1];
      var bugPlan = bvaPlan(st.depths);
      var bugValues = planValues(bugPlan);
      // Defekten: >= i stedet for >. Kun præcis 500.000 kr. får en forkert behandling.
      var actual5 = function (n) { return n === bugCut.left ? AMOUNT.parts[2].result : partOf(AMOUNT, n).result; };
      var hit = bugValues.indexOf(bugCut.left) >= 0;
      var chosenAll = RISKS.every(function (_, i) { return st.depths[i]; });
      v.para('Der er en defekt i koden bag kontrollen af beløbet: En ansøgning på præcis 500.000 kr. går til udvidet kontrol, selv om den skal til almindelig sagsbehandling.');
      v.a.push(extra('Uddybning', 'Uffe, systemudvikler hos IGC, har skrevet kontrollen om, fordi reglen er ny. Undervejs har han begået en fejl og skrevet <code>beløb &gt;= 500000</code>, hvor der skulle stå <code>beløb &gt; 500000</code>. Fejlen har efterladt en defekt i koden. Det er den samme defekt som i del 3.'));
      v.para((chosenAll ? 'Dine valg' : 'Valgene (grænser uden et valg følger risikovurderingen)') + ': ' + bugPlan.map(function (item) { return item.risk.name + ': ' + methodName(item.depth); }).join('. ') + '. De kræver testværdierne ' + bugValues.map(fmt).join(', ') + ' kr.');
      v.para('<mark>Finder testene til dine valg defekten?</mark>');
      v.a.push(recordAnswer('defect5', [
        { label: 'Ja', ok: hit, feedback: hit ? 'Rigtigt. 500.000 kr. er en af dine testværdier. Forventet: ' + AMOUNT.parts[1].result + '. Faktisk: ' + AMOUNT.parts[2].result + '. Det er en afvigelse.' : 'Nej. Ingen af dine testværdier er præcis 500.000 kr., og alle andre beløb giver det forventede resultat.' },
        { label: 'Nej', ok: !hit, feedback: hit ? 'Jo, faktisk. 500.000 kr. er en af dine testværdier, og den giver udvidet kontrol i stedet for almindelig sagsbehandling.' : 'Rigtigt. Ingen af dine testværdier er præcis 500.000 kr., og alle andre beløb giver det forventede resultat.' }
      ]));
      v.a.push(fbNode()); v.fbPlaced = true;
      v.fig = riskFigure('risk');
      v.interactive = true;
      if (typeof st.answers.defect5 === 'number') {
        v.a.push(point(hit
          ? 'Med BVA ved grænsen er 500.000 kr. en krævet testværdi. Derfor finder testene defekten, når de giver 100 % dækning. Det er pointen med risikobaseret EP og BVA: Den grundige test ligger dér, hvor risikoen er størst, og det var også dér, defekten var.'
          : 'Med kun EP ved grænsen kræver dine valg ingen værdi lige ved grænsen. Defekten slipper igennem til drift ved den grænse, der har den højeste risikoprioritet. Prøv at gå tilbage og vælge BVA ved grænsen.'));
        v.a.push(extra('2-værdi eller 3-værdi BVA?', 'Denne defekt findes af både 2-værdi og 3-værdi BVA, fordi 500.000 kr. er en grænseværdi. I del 4 så du en defekt, som kun 3-værdi BVA finder. Derfor får den højeste risikoklasse 3-værdi BVA i eksemplet.'));
        v.b.push(chapterTable(['Testværdi', 'Forventet resultat', 'Faktisk resultat', 'Afvigelse'], bugValues.map(function (n) {
          var expected = partOf(AMOUNT, n).result;
          return [money(n), expected, actual5(n), expected === actual5(n) ? 'Nej' : h('strong', { 'class': 'pct-mark-no', text: 'Ja' })];
        })));
      }
    }
    if (s === 'bva-results') {
      var resultPlan = bvaPlan(st.depths);
      var required = planValues(resultPlan);
      v.para('Forudsætning: Kajakroning med sikkerhedsplan og øvrige bilag. Tabellen viser de krævede test og deres forventede resultater.');
      v.a.push(meter(coverageOf(required, st.scopeValues), required.length, 'testværdier'));
      v.b.push(chapterTable(['Ansøgt beløb', 'Forventet resultat', 'Testet i øvelsen'], required.map(function (n) {
        return [money(n), partOf(AMOUNT, n).expected, st.scopeValues.indexOf(n) >= 0 ? 'Ja' : 'Mangler'];
      })));
    }
  }

  function eachExamples() {
    var activities = ACT.parts.filter(function (p) { return p.valid; });
    var amounts = AMOUNT.parts.filter(function (p) { return p.valid; });
    return activities.map(function (activity, i) {
      return { activity: activity.id, amount: amounts[i % amounts.length].id };
    });
  }

  function exampleRejections() {
    return [{ activity: 'inde', amount: 'alm' }, { activity: 'land', amount: 'under' }, { activity: 'vand', amount: 'over' }];
  }

  function countEach(cases) {
    return unique(cases.map(function (test) { return test.activity; })).length + unique(cases.map(function (test) { return test.amount; })).length;
  }

  function validTestCase(test) {
    return ACT.parts.some(function (p) { return p.id === test.activity && p.valid; }) &&
      AMOUNT.parts.some(function (p) { return p.id === test.amount && p.valid; });
  }

  function isInvalidPartition(element, id) {
    return element.parts.some(function (p) { return p.id === id && !p.valid; });
  }

  function caseOutput(test) {
    var activity = ACT.parts.find(function (p) { return p.id === test.activity; });
    var amount = AMOUNT.parts.find(function (p) { return p.id === test.amount; });
    return ELEMENTS.behandling.parts.find(function (p) { return p.id === (activity.valid && amount.valid ? amount.id : 'afvist'); }).name;
  }

  function eachGrid(cases, showDefect, testNumbers) {
    var headers = ['Ansøgt beløb'].concat(ACT.parts.map(function (p) { return p.name; }));
    var table = h('table', { 'class': 'pct-table epb-each-grid', 'aria-label': 'Kombinationer af aktivitet og ansøgt beløb' }, [
      h('thead', {}, [h('tr', {}, headers.map(function (label, i) {
        var covered = i > 0 && cases.some(function (test) { return test.activity === ACT.parts[i - 1].id; });
        return h('th', { scope: 'col', 'class': covered ? 'epb-grid-covered' : '', text: label });
      }))]),
      h('tbody', {}, AMOUNT.parts.map(function (amount) {
        var covered = cases.some(function (test) { return test.amount === amount.id; });
        return h('tr', {}, [h('th', { scope: 'row', 'class': covered ? 'epb-grid-covered' : '', text: amount.name })].concat(ACT.parts.map(function (activity) {
          var indices = [];
          cases.forEach(function (test, i) {
            if (test.activity === activity.id && test.amount === amount.id) {
              indices.push('Test ' + (testNumbers ? testNumbers[i] : i + 1));
            }
          });
          return h('td', {
            'class': !activity.valid && !amount.valid ? 'epb-grid-excluded' : '',
            text: (showDefect && activity.id === 'vand' && amount.id === 'udv' ? '★ ' : '') + (indices.join(', ') || '–')
          });
        })));
      }))
    ]);
    return h('div', { 'class': 'epb-each-wrap' }, [table]);
  }

  function caseRows(cases, removable) {
    var headers = ['Test', 'Aktivitet', 'Ansøgt beløb', 'Forventet resultat'];
    if (removable) headers.push('Redigér');
    return chapterTable(headers, cases.map(function (test, i) {
      var activity = ACT.parts.find(function (p) { return p.id === test.activity; });
      var amount = AMOUNT.parts.find(function (p) { return p.id === test.amount; });
      var row = ['Test ' + (i + 1), activity.rep, money(amount.rep), caseOutput(test)];
      if (removable) row.push(btn('Fjern test ' + (i + 1), function () {
        change(function () { st.cases.splice(i, 1); st.answers['each-defect'] = null; msg = null; });
      }, { kind: 'ghost', k: 'each-remove-' + i }));
      return row;
    }));
  }

  function eachBuilder(v, includeInvalid) {
    var sets = [{ element: ACT, key: 'activity' }, { element: AMOUNT, key: 'amount' }];
    var visibleCases = includeInvalid ? st.cases : st.cases.filter(validTestCase);
    var total = includeInvalid ? ACT.parts.length + AMOUNT.parts.length : sets.reduce(function (sum, set) {
      return sum + set.element.parts.filter(function (p) { return p.valid; }).length;
    }, 0);
    v.para(includeInvalid ? '<strong>Højst én ugyldig partition pr. test.</strong> Vælg en gyldig partition for det andet dataelement.' : 'Dæk de gyldige partitioner først. Vælg en partition for både aktivitet og beløb.');
    sets.forEach(function (set, i) {
      var other = sets[1 - i];
      var otherInvalid = isInvalidPartition(other.element, st[other.key]);
      v.a.push(h('div', { 'class': 'epb-choice-row', role: 'group', 'aria-label': set.element.name }, [
        h('p', { text: set.element.name }),
        h('div', { 'class': 'pct-row' }, set.element.parts.filter(function (p) { return includeInvalid || p.valid; }).map(function (p) {
          return btn(p.name, function () { change(function () { st[set.key] = p.id; msg = null; }); }, {
            kind: 'ghost', k: set.key + '-' + p.id, pressed: st[set.key] === p.id, disabled: !p.valid && otherInvalid
          });
        }))
      ]));
    });
    v.a.push(h('div', { 'class': 'pct-row' }, [
      btn('Tilføj test', function () {
        change(function () {
          var activity = ACT.parts.find(function (p) { return p.id === st.activity; });
          var amount = AMOUNT.parts.find(function (p) { return p.id === st.amount; });
          if (!activity || !amount || (!includeInvalid && (!activity.valid || !amount.valid))) {
            say('Vælg en partition for både aktivitet og beløb.', 'no');
            return;
          }
          if (!activity.valid && !amount.valid) {
            say('Vælg kun én ugyldig partition pr. test. Den anden skal være gyldig.', 'no');
            return;
          }
          if (st.cases.some(function (test) { return test.activity === activity.id && test.amount === amount.id; })) {
            say('Den kombination er allerede med.', 'info');
            return;
          }
          var previous = countEach(st.cases);
          st.cases.push({ activity: activity.id, amount: amount.id });
          say(countEach(st.cases) === previous ? 'Testen dækker en ny kombination. Partitionsdækningen stiger ikke.' : 'Test tilføjet.', 'ok');
          st.answers['each-defect'] = null;
        });
      }),
      btn('Vis en løsning', function () {
        change(function () {
          if (includeInvalid) {
            var existing = st.cases.filter(validTestCase);
            var known = countEach(existing) === countEach(eachExamples()) ? existing : eachExamples();
            st.cases = known.concat(exampleRejections());
          } else {
            st.cases = eachExamples().concat(st.cases.filter(function (test) { return !validTestCase(test); }));
          }
          st.answers['each-defect'] = null;
          msg = null;
        });
      }, { kind: 'ghost' }),
      btn('Ryd', function () {
        change(function () {
          st.cases = includeInvalid ? st.cases.filter(validTestCase) : st.cases.filter(function (test) { return !validTestCase(test); });
          st.answers['each-defect'] = null;
          st.activity = '';
          st.amount = '';
          msg = null;
        });
      }, { kind: 'ghost' })
    ]), meter(countEach(visibleCases), total, includeInvalid ? 'partitioner' : 'gyldige partitioner'));
    if (includeInvalid) v.a.push(extra('Hvorfor kun én ugyldig ad gangen?', 'Hvis du vælger bowling og 5.000 kr. i samme test, kan StøtteStien afvise beløbet, før den kontrollerer aktiviteten. En defekt i aktivitetskontrollen kan derfor være skjult. Det kaldes <strong>defektmaskering (defect masking)</strong>. Test bowling med et gyldigt beløb, og test 5.000 kr. med en gyldig aktivitet.'));
    if (countEach(visibleCases) === total) v.para('Alle ' + total + ' partitioner i dette trin er dækket med ' + visibleCases.length + ' test.');
    if (!includeInvalid && countEach(visibleCases) < total) v.para('Dæk de ' + total + ' gyldige partitioner, hvis du vil løse øvelsen.');
    v.fig = eachGrid(visibleCases, false);
    v.interactive = true;
    if (visibleCases.length) v.b.push(caseRows(st.cases, true));
  }

  function eachView(v) {
    var s = st.step;
    var total = ACT.parts.length + AMOUNT.parts.length;
    var examples = eachExamples();
    if (s === 'sets') {
      v.para('Du bruger partitionerne fra <a href="aekvivalenspartitionering.html">del 1</a>. Hvert dataelement har sit eget sæt.');
      v.fig = h('div', {}, [tree({ examples: true }), numberLine()]);
    }
    if (s === 'each-min') {
      v.para('Kajakroning og 300.000 kr. dækker På vand og 10.000-500.000 kr. Hvor mange test skal der mindst til for at dække alle gyldige partitioner?');
      v.fig = eachGrid(examples.slice(0, 1), false);
      v.a.push(recordAnswer('each-min', [
        { label: '6', feedback: 'Det er alle kombinationer. Her skal hver partition bare være med mindst én gang.' },
        { label: '5', feedback: 'En test dækker både en aktivitet og et beløb.' },
        { label: String(examples.length), ok: true, feedback: 'Rigtigt. Tre test dækker de tre gyldige aktiviteter. De to gyldige beløbspartitioner kommer med undervejs.' }
      ]));
    }
    if (s === 'each-demo') {
      var testNumbers = examples.map(function (_, i) { return i + 1; }).filter(function (n) { return st.eachDemo.includes(n - 1); });
      var selected = testNumbers.map(function (n) { return examples[n - 1]; });
      v.para('Slå testene til én ad gangen. Hver test dækker én aktivitetspartition og én beløbspartition. Når alle tre er slået til, er de fem gyldige partitioner dækket. De tre ugyldige tester du i næste trin.');
      v.a.push(h('div', { 'class': 'pct-row' }, examples.map(function (test, i) {
        var activity = ACT.parts.find(function (p) { return p.id === test.activity; });
        var amount = AMOUNT.parts.find(function (p) { return p.id === test.amount; });
          return btn('Test ' + (i + 1) + ' · ' + activity.rep + ' og ' + money(amount.rep), function () {
          change(function () {
            var index = st.eachDemo.indexOf(i);
            if (index >= 0) st.eachDemo.splice(index, 1);
            else st.eachDemo.push(i);
          });
        }, { kind: 'ghost', k: 'each-demo-' + i, pressed: st.eachDemo.indexOf(i) >= 0 });
      })), meter(countEach(selected), total, 'partitioner'));
      v.a.push(h('p', { text: 'Valgte kombinationer: ' + selected.length + '.' }));
      v.fig = eachGrid(selected, false, testNumbers);
    }
    if (s === 'each-build') eachBuilder(v, st.ip === 1);
    var cases = st.cases.length ? st.cases : examples.concat(exampleRejections());
    if ((s === 'outputs' || s === 'each-defect') && !st.cases.length) v.para('Her bruger vi et eksempel, hvis du sprang over at lave dine egne test.');
    if (s === 'outputs') {
      var names = unique(cases.map(caseOutput));
      var missing = ELEMENTS.behandling.parts.filter(function (p) { return names.indexOf(p.name) < 0; });
      v.para('Tjek, om testene giver alle de behandlinger, du forventer, at StøtteStien kan give.');
      v.a.push(meter(names.length, ELEMENTS.behandling.parts.length, 'outputpartitioner'));
      if (missing.length) v.para('Mangler: ' + missing.map(function (p) { return p.name; }).join(', ') + '.');
      if (cases.length) v.b.push(caseRows(cases, false));
    }
    if (s === 'each-defect') {
      var match = cases.findIndex(function (test) { return test.activity === 'vand' && test.amount === 'udv'; });
      v.para('Uffe har lavet en fejl, da han tilføjede kontrollen af sikkerhedsplanen. For aktiviteter på vand går en ansøgning, der kræver udvidet kontrol, i stedet til almindelig sagsbehandling. Finder dine test defekten?');
      v.a.push(recordAnswer('each-defect', ['Ja', 'Nej'].map(function (label, index) {
        var ok = (index === 0) === (match >= 0);
        return { label: label, ok: ok, feedback: (ok ? 'Rigtigt. ' : 'Se på gitteret. ') + (match >= 0
          ? 'Test ' + (match + 1) + ' kombinerer en aktivitet på vand med et beløb, der kræver udvidet kontrol. Den afslører afvigelsen.'
          : 'Ingen af dine test har kombinationen På vand og et beløb, der kræver udvidet kontrol.') };
      })), meter(countEach(cases), total, 'partitioner'));
      var answered = typeof st.answers['each-defect'] === 'number';
      if (answered) v.para('Stjernen viser Fjordpaddels kombination: kajakroning og 620.000 kr.');
      v.fig = eachGrid(cases, answered);
      v.a.push(point('Each Choice dækker effektivt hver partition med mindst én testværdi og tester de valgte kombinationer. Selv ved 100 % partitionsdækning kan en afvigelse ligge i en kombination, du ikke har testet.'));
    }
  }

  function chapterView() {
    var v = { a: [], b: [], fig: null, interactive: false };
    v.para = function (value) { v.a.push(h('p', { html: value })); };
    var current = STEP_DEFS.find(function (d) { return d.id === st.step; });
    if (st.step === 'intro') {
      var intro = INTRO_PAGES[st.ip];
      var headings = { welcome: 'Velkommen til del ' + PART + ': ' + CONF.name, case: 'Casen: STYR (tænkt eksempel)', terms: 'Ordene, vi bruger', plan: 'Sådan er del ' + PART + ' bygget op' };
      v.a.push(h('h2', { text: headings[intro] }));
      if (intro === 'welcome') {
        var lead = {
          2: 'En ansøgning har både en aktivitet og et beløb. Med Each Choice dækker du partitioner fra begge sæt i samme test.',
          3: 'Med 2-værdi grænseværdianalyse tester du værdien lige på hver side af en grænse. Du finder værdierne på tallinjen og ser, hvad de afslører.',
          4: 'Med 3-værdi grænseværdianalyse tester du hver grænseværdi og begge dens naboer. Du ser, hvilke ekstra værdier der kan finde en defekt.',
          5: 'I denne sidste del kombinerer du teknikkerne. Du bruger en produktrisikoanalyse med <strong>PRAM</strong> (Pragmatic Risk Analysis and Management) til at vælge testteknik ved hver grænse: kun <strong>EP</strong>, EP + <strong>2-værdi BVA</strong> eller EP + <strong>3-værdi BVA</strong>.'
        };
        v.para(lead[PART]);
        if (PART === 5) {
          v.para('Så ligger den grundige test dér, hvor risikoen er størst, og resten testes lettere. Risikoanalysen er lavet for dig på forhånd.');
          v.para('Det er en god idé at have lavet del 1, 3 og 4 først. Det tager cirka 10 minutter.');
        }
      }
      if (intro === 'case') {
        v.para('STYR behandler ansøgninger om tilskud i StøtteStien. Fjordpaddel har søgt tilskud til havkajakker. Ester tester de ændrede regler.');
        if (PART === 5) v.para('Releasen skal i drift om tre uger. Ester kan ikke nå at teste alle grænser lige grundigt, så hun skal vælge, hvor indsatsen gør mest gavn.');
        v.a.push(extra('Uddrag af reglerne', rules()));
        v.fig = caseStrip();
      }
      if (intro === 'terms' && PART === 5) {
        v.para('Risikoanalysen bruger fem ord. Figuren viser de tre grænser, risikoanalysen handler om.');
        v.a.push(termsList([
          '<strong>Produktrisiko:</strong> noget, der kan gå galt i det system, der testes, og som rammer brugerne eller organisationen.',
          '<strong>Sandsynlighed (S):</strong> hvor sandsynligt det er, at der er en defekt i koden bag en grænse. Vurderes fra 1 til 5.',
          '<strong>Effekt (E):</strong> hvor slemt det er, hvis defekten slipper ud i drift. Vurderes fra 1 til 5.',
          '<strong>Risikoprioritet (RPN):</strong> sandsynlighed gange effekt, et tal fra 1 til 25.',
          '<strong>Risikoklasse:</strong> risikoprioriteten delt i lav (1-4), middel (5-11) og høj (12-25). Risikoklassen afgør testteknikken.'
        ]));
        v.a.push(extra('Ordene fra del 3 og 4', termsList([
          '<strong>Grænse:</strong> overgangen mellem to sorterede partitioner, markeret med en streg.',
          '<strong>Grænseværdi:</strong> værdien lige på den ene side af stregen.',
          '<strong>Nabo:</strong> værdien ét trin fra en grænseværdi.'
        ]).outerHTML));
        v.fig = riskFigure('plain');
        v.interactive = true;
      } else if (intro === 'terms') {
        var definitions = PART === 2 ? [
          '<strong>Sæt af partitioner:</strong> alle partitioner for ét dataelement.',
          '<strong>Each Choice-dækning:</strong> hver partition fra hvert sæt er med mindst én gang.',
          '<strong>Kombination:</strong> én partition fra hvert sæt i samme test.',
          '<strong>Outputpartition:</strong> en partition for noget, systemet giver ud.'
        ] : [
          '<strong>Grænse:</strong> overgangen mellem to sorterede partitioner, markeret med en streg.',
          '<strong>Grænseværdi:</strong> værdien lige på den ene side af stregen.',
          '<strong>Nabo:</strong> værdien ét trin fra en grænseværdi.',
          '<strong>Dækning:</strong> andelen af de krævede værdier, du har testet.'
        ];
        v.a.push(termsList(definitions));
        if (PART === 3 || PART === 4) v.a.push(extra('Find partitionerne først', 'Se <a href="aekvivalenspartitionering.html">del 1 om ækvivalenspartitionering</a> for at øve dig i at finde partitioner.'));
      }
      if (intro === 'plan' && PART === 5) {
        v.para('Del ' + PART + ' har ' + LAST_NO + ' trin i ' + PHASES.length + ' faser. Når du går i gang, viser Processen nederst på siden, hvilket trin du er på.');
        v.a.push(h('ol', { 'class': 'pct-plan', style: '--pct-cols:' + PHASES.length }, PHASES.map(function (phase) {
          var nos = STEP_DEFS.filter(function (d) { return d.phase === phase.id; }).map(function (d) { return d.no; });
          return h('li', {}, [h('strong', { text: phase.name }), h('small', { text: 'trin ' + nos[0] + (nos.length > 1 ? '-' + nos[nos.length - 1] : '') }), h('span', { text: phase.desc })]);
        })));
      } else if (intro === 'plan') {
        v.para('Gennemgangen har ' + LAST_NO + ' trin. Du kan bruge Processen nederst på siden til at skifte trin.');
        v.a.push(h('ol', { 'class': 'pct-plan' }, PHASES.map(function (phase) {
          return h('li', {}, [h('strong', { text: phase.name }), h('span', { text: PART_STEPS[PART].filter(function (step) { return step[2] === phase.id; }).map(function (step) { return step[1]; }).join(' · ') })]);
        })));
      }
      return v;
    }
    var pageTitle = st.step === 'recipe' ? recipeTitle() : current.name;
    v.a.push(h('h2', { text: pageTitle }));
    if (st.step === 'recipe') {
      v.para('Klik på opskriften for at læse den i stort format og udskrive den.');
      v.a.push(pickable(recipeDoc(false), 'Åbn opskriften i stort format', 'recipe-doc', function () {
        openOver([recipeDoc(true)], recipeTitle());
      }), h('div', { 'class': 'pct-nextpart' }, [h('p', { html: 'Du er nu færdig med denne del. Tryk på <strong>Afslut</strong> for at komme tilbage til oversigten over testteknikkerne.' })]));
      return v;
    }
    if (PART === 2) eachView(v);
    else bvaView(v);
    v.a.push(extra('Reglerne', rules()));
    if (!v.fbPlaced) v.a.push(fbNode());
    return v;
  }

  function welcomePhoto() {
    var photo = WELCOME_PHOTOS[PART];
    var x = photo.crop[0], y = photo.crop[1], size = photo.crop[2];
    return h('figure', { 'class': 'pct-figure-photo' }, [
      h('div', { 'class': 'epb-photo-frame' }, [
        h('img', { src: photo.src, alt: photo.alt, decoding: 'async',
          style: 'width:' + (480 / size * 100) + '%;left:' + (-x / size * 100) + '%;top:' + (-y / size * 100) + '%' })
      ]),
      h('figcaption', { 'class': 'pct-figure-cap', text: 'Foto fra et af mine kurser' })
    ]);
  }

  function render() {
    var key = document.activeElement && document.activeElement.getAttribute('data-k');
    var v = PART === 1 ? stepView() : chapterView(); var cur = STEP_DEFS.find(function (d) { return d.id === st.step; }); var pages = pageCount(st.step);
    var first = st.step === 'intro' && st.ip === 0;
    if (first) v.fig = welcomePhoto();
    elA.replaceChildren(h('p', { 'class': 'pct-kicker', text: st.step === 'intro' ? 'Intro · ' + (st.ip + 1) + ' af ' + pages : 'Trin ' + cur.no + ' af ' + LAST_NO + (pages > 1 ? ' · side ' + (st.ip + 1) + ' af ' + pages : '') }));
    v.a.forEach(function (n) { if (n) elA.appendChild(n); }); elB.replaceChildren(); v.b.forEach(function (n) { elB.appendChild(n); }); elB.hidden = !v.b.length;
    var isCaseView = st.step === 'intro' && INTRO_PAGES[st.ip] === 'case';
    elStage.classList.toggle('epb-split', Boolean(v.fig) && !isCaseView);
    elStage.classList.toggle('epb-case-view', isCaseView);
    elStage.classList.toggle('is-photo', first);
    elFig.replaceChildren();
    elFig.hidden = !v.fig;
    if (v.fig) {
      if (!first && !v.interactive && !v.fig.classList.contains('pct-case')) elFig.appendChild(h('button', { type: 'button', 'class': 'pct-zoombtn', 'data-k': 'zoom', onclick: function () { openOver([v.fig.cloneNode(true)], 'Figuren i stort format'); } }, ['Forstør']));
      elFig.appendChild(v.fig);
    }
    elSteps.replaceChildren();
    PHASES.forEach(function (ph) {
      elSteps.appendChild(h('div', { 'class': 'pct-phase' + (cur.phase === ph.id ? ' is-now' : '') }, [h('span', { 'class': 'pct-phase-name', text: ph.name }), h('ol', { 'class': 'pct-phase-steps' }, STEP_DEFS.filter(function (d) { return d.phase === ph.id; }).map(function (d) {
        return h('li', {}, [h('button', { type: 'button', 'class': 'pct-stepbtn' + (d.no < cur.no ? ' is-past' : ''), 'aria-current': d.id === cur.id ? 'step' : null, 'aria-label': 'Trin ' + d.no + ': ' + d.name, title: d.name, onclick: function () { go(d.id); } }, [String(d.no)])]);
      }))]));
    });
    elTrack.hidden = st.step === 'intro';
    var last = lastPage();
    elNav.replaceChildren(first ? h('span') : btn('Tilbage', function () { step(-1); }, { kind: 'ghost', k: 'nav-back' }), first ? h('span') : btn('Start helt forfra', openConfirm, { kind: 'ghost', k: 'restart' }), last ? btn('Afslut', finishPart, { k: 'nav-finish' }) : btn(st.step === 'intro' && st.ip === pages - 1 ? 'Kom i gang' : 'Videre', function () { step(1); }, { k: 'nav-next' }));
    var note = document.querySelector('.pct-source'); if (note) note.hidden = !first;
    if (key) { var focused = Array.from(root.querySelectorAll('[data-k]')).find(function (n) { return n.getAttribute('data-k') === key; }); if (focused) focused.focus({ preventScroll: true }); }
  }
  window.epbvaSelfCheck = function () {
    if (PART === 2) {
      var valid = ACT.parts.filter(function (p) { return p.valid; }).length + AMOUNT.parts.filter(function (p) { return p.valid; }).length;
      return { del: PART, partitioner: ACT.parts.length + AMOUNT.parts.length, gyldige: valid,
        mindsteAntalTestcases: eachExamples().length + exampleRejections().length,
        kombinationer: ACT.parts.length * AMOUNT.parts.length, outputpartitioner: ELEMENTS.behandling.parts.length,
        daekkedePartitioner: countEach(st.cases), daekkedeKombinationer: st.cases.length,
        finderDefekten: st.cases.some(function (test) { return test.activity === 'vand' && test.amount === 'udv'; }) };
    }
    if (PART >= 3) {
      var plan = bvaPlan(st.depths, true);
      var ready = plan.every(function (item) { return item.depth; });
      var required = ready ? planValues(plan) : [];
      var tested = coverageOf(required, st.scopeValues);
      return { del: PART, trin: LAST_NO, risici: PART === 5 ? RISKS.map(function (risk) { return { navn: risk.name, s: risk.s, e: risk.e, rpn: riskPriority(risk), klasse: riskLevel(risk), metode: recommendedDepth(risk) }; }) : null,
        metodeValgtVedAlleSkel: ready, skel: plan.map(function (item) {
        return { skel: cutLabel(item.cut), metode: item.depth || null, vaerdier: item.values, testede: coverageOf(item.values, st.scopeValues) };
      }), kraevedeVaerdier: required, testedeVaerdier: sortedValues(st.scopeValues), daekkede: tested,
        daekningProcent: ready ? pctOf(tested, required.length) : null, toVaerdiFrist: twoValue(DEADLINE), treVaerdiFrist: threeValue(DEADLINE) };
    }
    function counts(el) { return { iAlt: el.parts.length, gyldige: el.parts.filter(function (p) { return p.valid; }).length, ugyldige: el.parts.filter(function (p) { return !p.valid; }).length }; }
    return { del: PART, trin: LAST_NO, aktivitet: counts(ACT), beloeb: counts(AMOUNT), brugerensVaerdier: st.values.slice(), daekkedeBeloebspartitioner: covered(AMOUNT, st.values), daekningProcent: pctOf(covered(AMOUNT, st.values), AMOUNT.parts.length), stregerBeloeb: streger(AMOUNT), toVaerdiBeloeb: twoValue(AMOUNT), treVaerdiBeloeb: threeValue(AMOUNT), toVaerdiFrist: twoValue(ELEMENTS.frist), treVaerdiFrist: threeValue(ELEMENTS.frist) };
  };
  render();
})();
