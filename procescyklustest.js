/* Procescyklustest (PCT) - læringsværktøj til bjorstrup.dk
   Alt kører i browseren. Intet sendes nogen steder hen.

   Gennemgangen har tre dele, der hver har sin egen html-side og deler
   denne fil. Siden vælger del med data-part på #pct-app:
     1 = PCT level 1, 2 = PCT level 2, 3 = risikobaseret PCT med PRAM
     (risikoanalysen og derefter PCT level 1 og 2 kombineret efter den).
   Den tidligere del 4 (procescyklustest-pram.html) er lagt ind i del 3.

   Terminologi: hele diagrammet er en arbejdsgang. Den består af beslutninger
   (altid to udgange), instruktioner og data. Hver pil mellem start, beslutninger
   og slut er en forgrening. Et testscenarie går fra start til slut. */
(function () {
  'use strict';

  var root = document.getElementById('pct-app');
  if (!root) return;
  var PART = parseInt(root.getAttribute('data-part'), 10);
  if (!(PART >= 1 && PART <= 3)) PART = 1;

  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
     1. Arbejdsgangen som data. Diagram, skema, byggeklodser og gyldige
        testscenarier udledes herfra.
     ------------------------------------------------------------------ */
  var START = 'S';
  var END = 'E_';
  var VB_W = 590;
  var VB_H = 1050;
  var END_Y = 1000;

  var DEC = {
    A: { q: 'Er ansøgningen komplet?', x: 245, y: 255, lab: { x: 200, y: 251, anchor: 'end', lines: ['Er ansøgningen', 'komplet?'] } },
    B: { q: 'Er oplysningerne modtaget inden fristen?', x: 405, y: 410, lab: { x: 362, y: 399, anchor: 'end', lines: ['Er oplysningerne', 'modtaget inden', 'fristen?'] } },
    C: { q: 'Er det ansøgte beløb over 500.000 kr.?', x: 245, y: 540, lab: { x: 290, y: 567, anchor: 'start', lines: ['Er det ansøgte beløb', 'over 500.000 kr.?'] } },
    D: { q: 'Er der vedlagt mindst to tilbud?', x: 80, y: 705, lab: { x: 120, y: 729, anchor: 'start', lines: ['Er der vedlagt', 'mindst to tilbud?'] } },
    E: { q: 'Gives der tilsagn?', x: 245, y: 850, lab: { x: 290, y: 838, anchor: 'start', lines: ['Gives der tilsagn?'] } }
  };
  var DEC_IDS = Object.keys(DEC);
  var R = 34; // halv diagonal i beslutningsruden

  // Forgreningerne. label = valgtekst, short = kort tekst, eg = eksempel på konkrete data.
  var PATHS = [
    { id: 1, from: START, to: 'A', label: 'Fra start', short: '', pts: [[245, 52], [245, 221]], num: [226, 140] },
    { id: 2, from: 'A', to: 'C', label: 'Ja, ansøgningen er komplet', short: 'komplet', eg: 'fx budget og tilbud er vedlagt fra start', ex: 'Ja', exAt: [254, 310, 'start'], pts: [[245, 289], [245, 506]], num: [227, 408] },
    { id: 3, from: 'A', to: 'B', label: 'Nej, ansøgningen mangler oplysninger', short: 'mangler oplysninger', eg: 'fx budgettet mangler', ex: 'Nej', exAt: [288, 248, 'start'], pts: [[279, 255], [405, 255], [405, 376]], num: [345, 241] },
    { id: 4, from: 'B', to: 'C', label: 'Ja, oplysningerne er modtaget inden fristen', short: 'modtaget inden fristen', eg: 'fx modtaget på dag 10', ex: 'Ja', exAt: [414, 462, 'start'], pts: [[405, 444], [405, 540], [279, 540]], num: [424, 510] },
    { id: 5, from: 'B', to: END, label: 'Nej, fristen er overskredet', short: 'fristen overskredet', eg: 'fx intet svar efter 14 dage', ex: 'Nej', exAt: [446, 403, 'start'], pts: [[439, 410], [520, 410], [520, END_Y]], num: [538, 520] },
    { id: 6, from: 'C', to: 'E', label: 'Nej, beløbet er under eller lig med 500.000 kr.', short: 'højst 500.000 kr.', eg: 'fx 450.000 kr.', ex: 'Nej', exAt: [236, 595, 'end'], pts: [[245, 574], [245, 816]], num: [264, 672] },
    { id: 7, from: 'C', to: 'D', label: 'Ja, beløbet er over 500.000 kr.', short: 'over 500.000 kr.', eg: 'fx 620.000 kr.', ex: 'Ja', exAt: [200, 533, 'end'], pts: [[211, 540], [80, 540], [80, 671]], num: [60, 660] },
    { id: 8, from: 'D', to: 'E', label: 'Ja, der er vedlagt mindst to tilbud', short: 'tilbud vedlagt', eg: 'fx to tilbud på havkajakker', ex: 'Ja', exAt: [120, 697, 'start'], pts: [[114, 705], [245, 705], [245, 816]], base: 2, num: [180, 693] },
    { id: 9, from: 'D', to: 'E', label: 'Nej, der mangler tilbud', short: 'tilbud mangler', eg: 'fx kun ét tilbud', ex: 'Nej', exAt: [72, 756, 'end'], pts: [[80, 739], [80, 850], [211, 850]], num: [150, 838] },
    { id: 10, from: 'E', to: END, label: 'Ja, der gives tilsagn', short: 'tilsagn', ex: 'Ja', exAt: [236, 904, 'end'], pts: [[245, 884], [245, END_Y]], num: [268, 912] },
    { id: 11, from: 'E', to: END, label: 'Nej, der gives afslag', short: 'afslag', ex: 'Nej', exAt: [288, 866, 'start'], pts: [[279, 850], [405, 850], [405, END_Y]], num: [426, 912] }
  ];
  var P = {};
  PATHS.forEach(function (p) { P[p.id] = p; });

  var INSTR = [
    { id: 'act1', x: 245, y: 100, w: 150, t: 'Registrér ansøgning og send kvittering' },
    { id: 'act2', x: 245, y: 170, w: 150, t: 'Slå CVR-nummer op i CVR-registret' },
    { id: 'act3', x: 405, y: 318, w: 146, t: 'Anmod om supplerende oplysninger (frist 14 dage)' },
    { id: 'act4', x: 405, y: 492, w: 146, t: 'Opdatér ansøgningen med de nye oplysninger' },
    { id: 'act5', x: 520, y: 730, w: 118, t: 'Send afvisningsbrev' },
    { id: 'act6', x: 245, y: 630, w: 150, t: 'Almindelig sagsbehandling' },
    { id: 'act7', x: 80, y: 604, w: 136, t: 'Udvidet kontrol af budget og tilbud' },
    { id: 'act9', x: 80, y: 794, w: 136, t: 'Indhent de manglende tilbud' },
    { id: 'act10', x: 245, y: 950, w: 150, t: 'Send tilsagnsbrev og opret udbetaling' },
    { id: 'act11', x: 405, y: 950, w: 146, t: 'Send afslagsbrev' }
  ];
  var DATA = [
    { id: 'dat1', x: 457, y: 100, w: 124, t: 'Ansøgningsskema', link: [[320, 100], [395, 100]] },
    { id: 'dat2', x: 412, y: 630, w: 112, t: 'Budget og tilbud', link: [[320, 630], [356, 630]] }
  ];

  /* Delene af arbejdsgangen i risikoanalysen (del 3). pts er området i
     diagrammet, lab er placeringen af navnet. s og e er teamets vurdering af
     sandsynlighed og effekt på skalaen 1-5. */
  var AREAS = [
    {
      id: 'AB', dec: 'A og B', name: 'Komplethed og frist', short: 'Komplethed og frist',
      pts: [[90, 206], [492, 206], [492, 528], [322, 528], [322, 300], [90, 300]], lab: [490, 200, 'end'],
      risk: 'En komplet ansøgning afvises, eller fristen for de supplerende oplysninger regnes forkert.',
      s: 1, sT: 'Koden er ikke ændret i flere år.',
      e: 3, eT: 'En ansøger afvises forkert og klager.'
    },
    {
      id: 'CD', dec: 'C og D', name: 'Beløbsgrænse og udvidet kontrol', short: 'Beløbsgrænse',
      pts: [[8, 498], [314, 498], [314, 536], [462, 536], [462, 804], [150, 804], [150, 822], [8, 822]], lab: [454, 796, 'end'],
      risk: 'En ansøgning over 500.000 kr. slipper uden om den udvidede kontrol.',
      s: 4, sT: 'Reglen er ny, og koden er skrevet om i denne release.',
      e: 5, eT: 'EU-midler udbetales uden kontrol og kan blive krævet tilbage.'
    },
    {
      id: 'E', dec: 'E', name: 'Afgørelse og breve', short: 'Afgørelse',
      pts: [[170, 812], [486, 812], [486, 994], [170, 994]], lab: [478, 988, 'end'],
      risk: 'Afgørelsen registreres forkert, eller der sendes et forkert brev.',
      s: 2, sT: 'Sagsbehandleren træffer afgørelsen; systemet registrerer den og sender brev.',
      e: 3, eT: 'Et forkert brev kan rettes dagen efter.'
    }
  ];
  AREAS.forEach(function (a) { a.rpn = a.s * a.e; });
  // Risikoklasser efter risikoprioritet (RPN = S x E, 1-25).
  function riskClass(rpn) { return rpn >= 12 ? 'high' : rpn >= 5 ? 'mid' : 'low'; }
  var RISK_CLASS = {
    high: { name: 'Høj', range: '12-25' },
    mid: { name: 'Middel', range: '5-11' },
    low: { name: 'Lav', range: '1-4' }
  };

  function nodeName(n) { return n === START ? 'Start' : n === END ? 'Slut' : n; }
  function outsOf(n) { return PATHS.filter(function (p) { return p.from === n; }).map(function (p) { return p.id; }); }
  function insOf(n) { return PATHS.filter(function (p) { return p.to === n; }).map(function (p) { return p.id; }); }

  var ROUTES = [];
  (function walk(node, seq) {
    if (node === END) { ROUTES.push(seq); return; }
    outsOf(node).forEach(function (id) { walk(P[id].to, seq.concat(id)); });
  })(START, []);

  /* ------------------------------------------------------------------
     2. Byggeklodser og dækning. Et level N betyder: alle sekvenser af N
        forgreninger i træk skal gennemløbes. Level 1 og 2 er i brug;
        funktionen virker også for level 3 og højere.
     ------------------------------------------------------------------ */
  var GROUP_ORDER = [START].concat(DEC_IDS).concat(['*']);

  function sortReqs(list) {
    return list.sort(function (a, b) {
      var g = GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group);
      if (g) return g;
      for (var i = 0; i < Math.max(a.seq.length, b.seq.length); i++) {
        var d = (a.seq[i] || 0) - (b.seq[i] || 0);
        if (d) return d;
      }
      return 0;
    });
  }

  function reqUniform(level) {
    var seen = {};
    var list = [];
    function add(w) {
      var key = w.join('-');
      if (seen[key]) return;
      seen[key] = true;
      var group = level === 1 ? P[w[0]].from : level === 2 && w.length === 2 ? P[w[0]].to : '*';
      list.push({ key: key, seq: w, group: group });
    }
    ROUTES.forEach(function (r) {
      if (r.length < level) add(r);
      for (var i = 0; i + level <= r.length; i++) add(r.slice(i, i + level));
    });
    return sortReqs(list);
  }

  // Blandet: level pr. beslutning (1 eller 2). Start har ingen forgrening ind og er altid level 1.
  function reqMixed(levels) {
    var list = [];
    [START].concat(DEC_IDS).forEach(function (n) {
      if (levels[n] === 2) {
        insOf(n).forEach(function (i) {
          outsOf(n).forEach(function (o) { list.push({ key: i + '-' + o, seq: [i, o], group: n }); });
        });
      } else {
        outsOf(n).forEach(function (o) { list.push({ key: String(o), seq: [o], group: n }); });
      }
    });
    return sortReqs(list);
  }

  function covers(seq, block) {
    for (var i = 0; i + block.length <= seq.length; i++) {
      var ok = true;
      for (var j = 0; j < block.length; j++) { if (seq[i + j] !== block[j]) { ok = false; break; } }
      if (ok) return true;
    }
    return false;
  }

  function allCovered(reqs, seqs) {
    return reqs.every(function (r) { return seqs.some(function (s) { return covers(s, r.seq); }); });
  }

  function coveredCount(reqs, seqs) {
    return reqs.filter(function (r) { return seqs.some(function (s) { return covers(s, r.seq); }); }).length;
  }

  // Mindste antal testscenarier ved udtømmende søgning over alle ruter.
  // avoid: en sekvens, løsningen helst ikke skal gennemløbe (fx defekten 4-7), når
  // det kan gøres med lige så få testscenarier. Bruges til "Vis en løsning".
  var minCache = {};
  function minCover(reqs, avoid) {
    var ck = reqs.map(function (r) { return r.key; }).join('|') + (avoid ? '/' + avoid.join('-') : '');
    if (minCache[ck]) return minCache[ck];
    var plain = avoid ? minCover(reqs) : null;
    var routes = avoid ? ROUTES.filter(function (r) { return !covers(r, avoid); }) : ROUTES;
    var n = routes.length;
    var best = null;
    function rec(startIdx, chosen, size) {
      if (best) return;
      if (chosen.length === size) {
        if (allCovered(reqs, chosen)) best = chosen.slice();
        return;
      }
      for (var i = startIdx; i < n; i++) {
        chosen.push(routes[i]);
        rec(i + 1, chosen, size);
        chosen.pop();
        if (best) return;
      }
    }
    for (var size = 1; size <= (plain ? plain.length : n) && !best; size++) rec(0, [], size);
    minCache[ck] = best || plain || ROUTES.slice();
    return minCache[ck];
  }

  /* ------------------------------------------------------------------
     3. Små hjælpere
     ------------------------------------------------------------------ */
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k === 'html') e.innerHTML = v;
        else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
        else e.setAttribute(k, v === true ? '' : v);
      });
    }
    (kids || []).forEach(function (c) {
      if (c == null || c === false) return;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return e;
  }

  var NS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }

  function wrap(text, max) {
    var words = text.split(' ');
    var lines = [];
    var cur = '';
    words.forEach(function (w) {
      if (cur && (cur + ' ' + w).length > max) { lines.push(cur); cur = w; }
      else cur = cur ? cur + ' ' + w : w;
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function dOf(pts) {
    return pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join(' ');
  }

  function seqText(seq) { return seq.join(' - '); }

  function meaning(seq) {
    return seq.filter(function (id) { return P[id].short; }).map(function (id) { return P[id].short; }).join(' · ');
  }

  var COLORS = ['#e11d48', '#16a34a', '#7c3aed', '#f59e0b', '#0284c7', '#db2777', '#0d9488', '#84cc16', '#92400e', '#475569'];
  var OFFSETS = [0, -5, 5, -10, 10, -15, 15, -20, 20, -25];
  function color(ci) { return COLORS[ci % COLORS.length]; }

  /* ------------------------------------------------------------------
     4. Diagrammet (inline SVG). Samme geometri bruges til den fulde og
        den forenklede arbejdsgang, så forenklingen kan vises som en toning.
     ------------------------------------------------------------------ */
  function Diagram(host, onPick) {
    var svg = sv('svg', { viewBox: '0 0 ' + VB_W + ' ' + VB_H, 'class': 'pct-svg', role: 'group', 'aria-label': 'Flowchart over arbejdsgangen Behandling af tilskudsansøgning' }, host);
    var defs = sv('defs', {}, svg);
    defs.innerHTML =
      '<filter id="pct-rough" filterUnits="userSpaceOnUse" x="0" y="0" width="' + VB_W + '" height="' + VB_H + '">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="11" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="4.5" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<filter id="pct-blur" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="2.4"/></filter>' +
      '<marker id="pct-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      '<path d="M1 1 L9 5 L1 9" fill="none" stroke="#111827" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></marker>' +
      '<marker id="pct-arrow-call" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
      '<path d="M1 1 L9 5 L1 9" fill="none" stroke="#28571e" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></marker>';

    function pickable(el, type, id, label) {
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', label);
      el.addEventListener('click', function (ev) { if (ev.detail > 0 && el.blur) el.blur(); onPick(type, id); });
      el.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onPick(type, id); }
      });
    }

    function textLines(parent, cls, x, y, lines, anchor, lh) {
      var t = sv('text', { 'class': cls, x: x, y: y, 'text-anchor': anchor || 'middle' }, parent);
      lines.forEach(function (ln, i) {
        var ts = sv('tspan', { x: x, dy: i ? lh : 0 }, t);
        ts.textContent = ln;
      });
      return t;
    }

    // Lag 0: delene af arbejdsgangen i risikoanalysen (vises kun i del 3)
    var gArea = sv('g', { 'class': 'pct-areas', 'aria-hidden': 'true' }, svg);
    AREAS.forEach(function (a) {
      var cls = riskClass(a.rpn);
      sv('polygon', { points: a.pts.map(function (p) { return p.join(','); }).join(' '), 'class': 'pct-area pct-area-' + cls }, gArea);
      textLines(gArea, 'pct-area-label pct-area-label-' + cls, a.lab[0], a.lab[1], [a.short], a.lab[2], 0);
    });

    // Lag 1: forgreningerne
    var gLines = sv('g', { 'class': 'pct-lines', filter: 'url(#pct-rough)' }, svg);
    PATHS.forEach(function (p) {
      var pts = p.base ? p.pts.slice(0, p.base) : p.pts;
      sv('path', { d: dOf(pts), 'class': 'pct-line', 'marker-end': 'url(#pct-arrow)' }, gLines);
    });

    // Lag 2: instruktioner og data (tones ned ved forenkling)
    var gFade = sv('g', { 'class': 'pct-fade' }, svg);
    var gFadeShapes = sv('g', { filter: 'url(#pct-rough)' }, gFade);
    var gFadeText = sv('g', { 'class': 'pct-blurable' }, gFade);
    INSTR.forEach(function (a) {
      var lines = wrap(a.t, Math.floor((a.w - 14) / 6.5));
      var hh = lines.length * 15 + 16;
      var rect = sv('rect', { x: a.x - a.w / 2, y: a.y - hh / 2, width: a.w, height: hh, rx: 3, 'class': 'pct-act pct-el' }, gFadeShapes);
      pickable(rect, 'act', a.id, 'Element i arbejdsgangen: ' + a.t);
      textLines(gFadeText, 'pct-t pct-t-act', a.x, a.y - (lines.length - 1) * 7.5 + 4.5, lines, 'middle', 15);
    });
    DATA.forEach(function (d) {
      sv('path', { d: dOf(d.link), 'class': 'pct-dotted' }, gFadeShapes);
      var x0 = d.x - d.w / 2;
      var x1 = d.x + d.w / 2;
      var poly = sv('polygon', { points: (x0 + 10) + ',' + (d.y - 17) + ' ' + (x1 + 6) + ',' + (d.y - 17) + ' ' + (x1 - 10) + ',' + (d.y + 17) + ' ' + (x0 - 6) + ',' + (d.y + 17), 'class': 'pct-data pct-el' }, gFadeShapes);
      pickable(poly, 'data', d.id, 'Element i arbejdsgangen: ' + d.t);
      textLines(gFadeText, 'pct-t pct-t-data', d.x, d.y + 4.5, [d.t], 'middle', 15);
    });

    // Lag 3: start, beslutninger og slut
    var gNodes = sv('g', { filter: 'url(#pct-rough)' }, svg);
    var startShape = sv('rect', { x: 115, y: 16, width: 260, height: 36, rx: 18, 'class': 'pct-term pct-el' }, gNodes);
    pickable(startShape, 'term', 'start', 'Start: Ansøgning modtaget i StøtteStien');
    var endShape = sv('rect', { x: 30, y: END_Y, width: 530, height: 38, rx: 19, 'class': 'pct-term pct-el' }, gNodes);
    pickable(endShape, 'term', 'end', 'Slut: Sagen er afsluttet');
    var decG = {};
    DEC_IDS.forEach(function (id) {
      var d = DEC[id];
      var g = sv('g', { 'class': 'pct-decg' }, gNodes);
      sv('circle', { cx: d.x + 2, cy: d.y + 1, r: R + 5, 'class': 'pct-blob' }, g);
      var poly = sv('polygon', { points: d.x + ',' + (d.y - R) + ' ' + (d.x + R) + ',' + d.y + ' ' + d.x + ',' + (d.y + R) + ' ' + (d.x - R) + ',' + d.y, 'class': 'pct-dec pct-el' }, g);
      pickable(poly, 'dec', id, 'Element i arbejdsgangen: ' + d.q);
      decG[id] = g;
    });

    // Lag 4: testscenariernes streger
    var gScen = sv('g', { 'class': 'pct-scen', filter: 'url(#pct-rough)' }, svg);

    // Lag 5: tekster
    var gText = sv('g', { 'class': 'pct-texts' }, svg);
    var gBlurText = sv('g', { 'class': 'pct-blurable' }, gText);
    textLines(gBlurText, 'pct-t pct-t-term pct-full', 245, 39, ['Ansøgning modtaget i StøtteStien'], 'middle', 15);
    textLines(gText, 'pct-t pct-t-term pct-simple', 245, 39, ['Start'], 'middle', 15);
    textLines(gBlurText, 'pct-t pct-t-term pct-full', 295, END_Y + 24, ['Sagen er afsluttet'], 'middle', 15);
    textLines(gText, 'pct-t pct-t-term pct-simple', 295, END_Y + 24, ['Slut'], 'middle', 15);
    var letters = {};
    DEC_IDS.forEach(function (id) {
      var d = DEC[id];
      textLines(gBlurText, 'pct-t pct-t-q', d.lab.x, d.lab.y, d.lab.lines, d.lab.anchor, 14);
      letters[id] = textLines(gText, 'pct-letter', d.x, d.y + 11, [id], 'middle', 0);
    });
    PATHS.forEach(function (p) {
      if (p.ex) textLines(gBlurText, 'pct-t pct-t-ex', p.exAt[0], p.exAt[1], [p.ex], p.exAt[2], 14);
    });
    var nums = {};
    PATHS.forEach(function (p) {
      nums[p.id] = textLines(gText, 'pct-num', p.num[0], p.num[1], [String(p.id)], 'middle', 0);
    });

    // Lag 6: klikflader til forgreningerne (kun aktive, når de skal nummereres)
    var gHit = sv('g', { 'class': 'pct-hits' }, svg);
    PATHS.forEach(function (p) {
      var hit = sv('path', { d: dOf(p.base ? p.pts.slice(0, p.base) : p.pts), 'class': 'pct-hit' }, gHit);
      pickable(hit, 'path', p.id, 'Forgrening fra ' + nodeName(p.from) + ' til ' + nodeName(p.to));
    });

    // Lag 7: forklaringer til introsiden "Ordene, vi bruger". Pile peger ind i diagrammet.
    var gCall = sv('g', { 'class': 'pct-calls', 'aria-hidden': 'true' }, svg);
    sv('rect', { x: 6, y: 6, width: VB_W - 12, height: VB_H - 12, rx: 14, 'class': 'pct-call-frame' }, gCall);
    [
      { t: 'Arbejdsgang', sub: 'hele diagrammet', x: 70, y: 100, a: 'M40 74 L14 42' },
      { t: 'Beslutning', x: 92, y: 200, a: 'M146 202 Q196 204 222 233' },
      { t: 'Instruktion', x: 530, y: 262, a: 'M530 271 Q522 302 483 313' },
      { t: 'Forgrening', x: 100, y: 398, a: 'M158 392 L236 398' },
      { t: 'Testscenarie', sub: 'én tur fra start til slut', x: 408, y: 792, a: 'M468 785 L512 785' }
    ].forEach(function (c) {
      sv('path', { d: c.a, 'class': 'pct-call-line', 'marker-end': 'url(#pct-arrow-call)' }, gCall);
      // Gul overstregning bag ordet, som med en tusch.
      var mw = c.t.length * 12.5 + 16;
      sv('rect', { x: c.x - mw / 2, y: c.y - 22, width: mw, height: 29, rx: 5, 'class': 'pct-call-mark', transform: 'rotate(-1.5 ' + c.x + ' ' + c.y + ')' }, gCall);
      textLines(gCall, 'pct-call pct-call-main', c.x, c.y, [c.t], 'middle', 0);
      if (c.sub) textLines(gCall, 'pct-call pct-call-sub', c.x, c.y + 21, [c.sub], 'middle', 0);
    });

    function has(setOrAll, id) { return setOrAll === 'all' || (setOrAll && setOrAll.indexOf(id) >= 0); }

    this.set = function (o) {
      svg.classList.toggle('is-terms', !!o.terms);
      svg.classList.toggle('is-areas', !!o.areas);
      svg.classList.toggle('is-risk', o.areas === 'risk');
      svg.classList.toggle('is-simple', !!o.simple);
      svg.classList.toggle('is-ghost', !!o.ghost);
      svg.classList.toggle('is-blur', !!o.blur);
      svg.classList.toggle('pick-el', o.pick === 'el');
      svg.classList.toggle('pick-paths', o.pick === 'paths');
      DEC_IDS.forEach(function (id) {
        var on = has(o.marks, id);
        decG[id].classList.toggle('on', on);
        letters[id].classList.toggle('on', on);
      });
      PATHS.forEach(function (p) { nums[p.id].classList.toggle('on', has(o.nums, p.id)); });
      var tab = function (list, on) { Array.prototype.forEach.call(list, function (el) { el.setAttribute('tabindex', on ? '0' : '-1'); }); };
      tab(svg.querySelectorAll('.pct-el'), o.pick === 'el');
      tab(svg.querySelectorAll('.pct-hit'), o.pick === 'paths');
    };

    // list: [{ seq: [forgrening-id], ci: farveindeks, anim: [segmentindeks], delay: ms, fresh: bool }]
    this.scen = function (list) {
      while (gScen.firstChild) gScen.removeChild(gScen.firstChild);
      (list || []).forEach(function (sc) {
        var off = OFFSETS[sc.ci % OFFSETS.length];
        var g = sv('g', { transform: 'translate(' + off + ' ' + off + ')', stroke: color(sc.ci), 'class': 'pct-scline' + (sc.fresh && !REDUCED ? ' is-fresh' : '') }, gScen);
        sc.seq.forEach(function (id, k) {
          var pts = P[id].pts;
          if (k > 0) {
            var prev = P[sc.seq[k - 1]].pts;
            pts = [prev[prev.length - 1]].concat(pts);
          }
          var el = sv('path', { d: dOf(pts) }, g);
          if (!REDUCED && sc.anim && sc.anim.indexOf(k) >= 0) {
            var len = el.getTotalLength();
            el.style.strokeDasharray = len + ' ' + len;
            el.style.strokeDashoffset = len;
            el.getBoundingClientRect();
            el.style.transition = 'stroke-dashoffset ' + Math.max(350, Math.min(900, len * 3)) + 'ms ease-in-out ' + (sc.delay || 0) + 'ms';
            el.style.strokeDashoffset = '0';
          }
        });
      });
    };
  }

  /* ------------------------------------------------------------------
     5. Tilstand
     ------------------------------------------------------------------ */
  // Hver del gemmer sin egen tilstand, så delene ikke påvirker hinanden.
  // Del 3 har fået nye trin (den tidligere del 4 er lagt ind), så den har en ny nøgle.
  var KEY = PART === 3 ? 'pct-styr-v5-del3' : 'pct-styr-v4-del' + PART;
  var OLD_KEYS = ['pct-styr-v3', 'pct-styr-v4-del4', 'pct-styr-v4-del3'];
  var MAX_AGE = 60 * 60 * 1000; // gemt tilstand ignoreres efter 60 minutter
  var IO_EDIT = ['C', 'E']; // beslutninger, brugeren selv udfylder i skemaet
  function fresh() {
    return {
      // step er trinnets id (se PARTS). ip er siden i trinnet (se pageCount).
      step: 'intro', ip: 0, found: [], simple: false, ghost: true, nums: [], blur: false, sound: true,
      io: { C: { i: [], o: [] }, E: { i: [], o: [] } }, ioOk: false, cntOk: false,
      sc: { l1: [], l2: [], mix: [] }, mix: { C: 0, E: 0 }, bug: '', demo: [],
      // Del 3: brugerens egne vurderinger og svar.
      pram: { area: '', s: { AB: 0, CD: 0, E: 0 }, e: { AB: 0, CD: 0, E: 0 }, sDone: false, eDone: false, rpn: '', first: '', cov: '' }
    };
  }
  // Tilstanden ligger i sessionStorage: den overlever F5, men er væk, når fanen lukkes.
  // Den ældre localStorage-nøgle fra tidligere versioner ryddes væk her.
  function load() {
    var d = fresh();
    try {
      window.localStorage.removeItem(KEY);
      OLD_KEYS.forEach(function (k) { window.localStorage.removeItem(k); window.sessionStorage.removeItem(k); });
      var raw = window.sessionStorage.getItem(KEY);
      var s = JSON.parse(raw);
      if (s && typeof s === 'object' && typeof s.savedAt === 'number' && Date.now() - s.savedAt < MAX_AGE) {
        Object.keys(d).forEach(function (k) { if (s[k] != null && typeof s[k] === typeof d[k]) d[k] = s[k]; });
      }
    } catch (e) { /* ingen lagring tilgængelig */ }
    return d;
  }
  var finished = false; // sat, når delen er afsluttet med "Afslut"
  // Kommer man tilbage til siden med browserens Tilbage-knap, kan browseren vise den gamle side
  // fra hukommelsen med de gamle svar. Er delen afsluttet, eller er den gemte tilstand væk,
  // genindlæses siden, så den begynder forfra.
  window.addEventListener('pageshow', function (ev) {
    if (!ev.persisted) return;
    var gone = true;
    try { gone = !window.sessionStorage.getItem(KEY); } catch (e) { /* ingen lagring */ }
    if (finished || gone) window.location.reload();
  });
  function save() {
    if (finished) return;
    try {
      st.savedAt = Date.now();
      window.sessionStorage.setItem(KEY, JSON.stringify(st));
    } catch (e) { /* ignoreres */ }
  }
  function clearSaved() {
    try { window.sessionStorage.removeItem(KEY); window.localStorage.removeItem(KEY); } catch (e) { /* ignoreres */ }
  }
  var st = load();
  var msg = null; // { text, kind } vises i trinnets tilbagemeldingsfelt
  var build = {}; // midlertidig byggetilstand pr. byggetrin
  function B(key) {
    if (!build[key]) build[key] = { cur: [], solo: null, onlyCur: false, anims: null, justDone: null, open: false };
    return build[key];
  }

  // En lille, afdæmpet lyd, når et testscenarie er færdigt.
  var audioCtx = null;
  function ding(final) {
    if (!st.sound) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = audioCtx || new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var t0 = audioCtx.currentTime;
      (final ? [784, 988, 1319] : [988, 1319]).forEach(function (f, i) {
        var o = audioCtx.createOscillator();
        var g = audioCtx.createGain();
        var t = t0 + i * 0.09;
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.05, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start(t);
        o.stop(t + 0.32);
      });
    } catch (e) { /* lyd er ikke vigtig */ }
  }

  /* De tre dele som data. Hver del har sine faser og trin. Trinnene nummereres
     automatisk 1, 2, 3 ... efter introen (trin 0). prep fortæller, hvor langt
     diagrammet er forberedt, når trinnet begynder: 0 = som tegnet, 1 = beslutningerne
     har bogstaver, 2 = også forenklet, 3 = også nummererede forgreninger. */
  var PARTS = {
    1: {
      name: 'PCT level 1', file: 'procescyklustest.html', minutes: '10 minutter',
      intro: ['welcome', 'case', 'terms', 'plan'], prep: 3,
      phases: [
        { id: 'prep', name: 'Forbered', desc: 'Markér beslutningerne, forenkl arbejdsgangen, og nummerér forgreningerne.' },
        { id: 'cover', name: 'Dækning', desc: 'Find dækningselementerne, og se, hvad der skal til for at nå 100 % dækning.' },
        { id: 'build', name: 'Byg testscenarier', desc: 'Byg testscenarier, til alle forgreninger er dækket.' },
        { id: 'use', name: 'Brug resultatet', desc: 'Brug et testscenarie til at lave en konkret test, og få opskriften med hjem.' }
      ],
      steps: [
        { id: 'mark', name: 'Markér beslutningerne', phase: 'prep', prep: 0 },
        { id: 'simplify', name: 'Forenkl arbejdsgangen', phase: 'prep', prep: 1 },
        { id: 'number', name: 'Nummerér forgreningerne', phase: 'prep', prep: 2 },
        { id: 'cover1', name: 'Dækning på PCT level 1', phase: 'cover' },
        { id: 'l1build', name: 'Byg testscenarier', phase: 'build' },
        { id: 'testcase', name: 'Fra testscenarie til test', phase: 'use' }
      ]
    },
    2: {
      name: 'PCT level 2', file: 'procescyklustest-level-2.html', minutes: '10-15 minutter',
      intro: ['welcome', 'case', 'terms', 'plan'], prep: 3,
      phases: [
        { id: 'prep', name: 'Udgangspunkt', desc: 'Den samme arbejdsgang som i del 1, allerede forberedt med bogstaver og numre.' },
        { id: 'cover', name: 'Dækning', desc: 'Sæt kombinationerne i skema, og se, hvad der skal til for at nå 100 % dækning.' },
        { id: 'build', name: 'Byg testscenarier', desc: 'Byg testscenarier, til alle kombinationer er dækket.' },
        { id: 'use', name: 'Brug resultatet', desc: 'Se en defekt, som kun level 2 finder, og lav en konkret test ud fra et testscenarie.' }
      ],
      steps: [
        { id: 'prepared', name: 'Den forberedte arbejdsgang', phase: 'prep' },
        { id: 'l2table', name: 'Sæt kombinationerne i skema', phase: 'cover' },
        { id: 'cover2', name: 'Dækning på PCT level 2', phase: 'cover' },
        { id: 'l2build', name: 'Byg testscenarier', phase: 'build' },
        { id: 'bug2', name: 'En defekt i releasen', phase: 'use' },
        { id: 'testcase', name: 'Fra testscenarie til test', phase: 'use' }
      ]
    },
    3: {
      name: 'Risikobaseret PCT med PRAM', file: 'risikoanalyse-pram.html', minutes: '20 minutter',
      intro: ['welcome', 'case', 'terms', 'plan'], prep: 1,
      phases: [
        { id: 'risk', name: 'Risikoanalyse', desc: 'Del arbejdsgangen op, vurdér sandsynlighed og effekt, og beregn risikoprioriteten.' },
        { id: 'choose', name: 'Vælg PCT level', desc: 'Lad risikoklassen afgøre, om hver beslutning testes på PCT level 1 eller PCT level 2.' },
        { id: 'build', name: 'Byg testscenarier', desc: 'Byg testscenarierne til dit valg, til der er 100 % dækning.' },
        { id: 'use', name: 'Brug resultatet', desc: 'Se, om dit valg finder defekten, følg dækningen af risiciene, og få opskriften med hjem.' }
      ],
      steps: [
        { id: 'areas', name: 'Del arbejdsgangen op', phase: 'risk' },
        { id: 'likely', name: 'Vurdér sandsynligheden', phase: 'risk' },
        { id: 'impact', name: 'Vurdér effekten', phase: 'risk' },
        { id: 'rpn', name: 'Beregn risikoprioriteten', phase: 'risk' },
        { id: 'effort', name: 'Fra risikoprioritet til PCT level', phase: 'choose' },
        { id: 'mix', name: 'Vælg level for hver beslutning', phase: 'choose', prep: 3 },
        { id: 'cover4', name: 'Dækning med level pr. beslutning', phase: 'choose', prep: 3 },
        { id: 'mixbuild', name: 'Byg testscenarier', phase: 'build', prep: 3 },
        { id: 'bug4', name: 'En defekt i releasen', phase: 'use', prep: 3 },
        { id: 'cover3', name: 'Dækning af risici', phase: 'use', prep: 3 },
        { id: 'recipe', name: 'Opskriften på risikobaseret PCT', phase: 'use', prep: 3 }
      ]
    }
  };
  var CONF = PARTS[PART];
  var PHASES = CONF.phases;
  var STEP_DEFS = [{ id: 'intro', no: '0', name: 'Velkommen', phase: 'intro', prep: 0 }].concat(CONF.steps.map(function (d, i) {
    return { id: d.id, no: String(i + 1), name: d.name, phase: d.phase, prep: d.prep == null ? CONF.prep : d.prep };
  }));
  var LAST_NO = STEP_DEFS[STEP_DEFS.length - 1].no;

  /* Introen er delt i sider, der vises én ad gangen. Billeder kan lægges ind her:
     skriv fx { src: 'images/pct-velkommen.jpg', alt: 'Kort beskrivelse' }. Uden
     billede viser siden "welcome" diagrammet, og siden "case" de tre tegninger i CASE_STRIP.
     Hver del har sit eget foto på Velkommen (WELCOME_IMG). */
  var INTRO_PAGES = CONF.intro;
  var WELCOME_IMG = {
    1: { src: 'images/pct-velkommen.jpg', alt: 'Kursister tegner og diskuterer en arbejdsgang på papir. En hånd med en lyserød pen peger på diagrammet.', caption: 'Foto fra et af mine kurser i test af arbejdsgange' },
    2: { src: 'images/pct-velkommen-2.jpg', alt: 'Kursister arbejder ved et bord med en lang arbejdsgang tegnet på papir. Hænder peger på diagrammet, og der ligger tape og tuscher.', caption: 'Foto fra et af mine kurser i test af arbejdsgange' },
    3: { src: 'images/pct-velkommen-3.jpg', alt: 'En åben notesbog med håndtegnede skitser og noter fra et kursus. Bagved står en vandflaske og en vase.', caption: 'Foto fra et af mine kurser' }
  };
  var INTRO_IMG = {
    welcome: WELCOME_IMG[PART],
    'case': null
  };

  function stepDef(id) { return STEP_DEFS.filter(function (d) { return d.id === id; })[0]; }
  function stepIdx(id) { return STEP_DEFS.indexOf(stepDef(id)); }
  function neighbour(dir) {
    var i = stepIdx(st.step);
    return STEP_DEFS[Math.max(0, Math.min(STEP_DEFS.length - 1, i + dir))].id;
  }
  // Nogle trin er delt i sider, der vises én ad gangen, så hver side kun handler om én ting.
  function pageCount(id) {
    if (id === 'intro') return INTRO_PAGES.length;
    if (id === 'testcase') return 2; // testcasen, opskriften
    if (id === 'rpn') return 3; // udregningen, risikoregistret, risikomatricen
    if (id === 'areas') return 2; // delene, spørgsmålet om den nye regel
    if (id === 'effort') return 2; // risikoklasserne, hvad testes først
    return 1;
  }
  // Er delen gennemført (den gemte tilstand står på sidste side), begynder den forfra.
  function isLastPage() {
    var last = STEP_DEFS[STEP_DEFS.length - 1];
    return st.step === last.id && st.ip === pageCount(last.id) - 1;
  }
  if (isLastPage()) { clearSaved(); st = fresh(); }

  // Sørger for, at gemt trin og valg passer sammen.
  (function () {
    var d = stepDef(st.step);
    if (!d) st.step = 'intro';
    if (!(st.ip >= 0 && st.ip < pageCount(st.step))) st.ip = 0;
  })();

  /* ------------------------------------------------------------------
     6. Sidens skelet
     ------------------------------------------------------------------ */
  root.innerHTML = '';
  var elSteps = h('div', { 'class': 'pct-steps', role: 'navigation', 'aria-label': 'Trin i gennemgangen' });
  var elA = h('div', { 'class': 'pct-a' });
  // Diagrammet vises så lille, at hele arbejdsgangen kan være på skærmen. Det kan forstørres.
  var elZoom = h('button', { type: 'button', 'class': 'pct-zoombtn', 'data-k': 'zoom', 'aria-pressed': 'false', onclick: function (ev) { ev.stopPropagation(); setZoom(!zoomed); } }, ['Forstør']);
  var elDiagram = h('div', { 'class': 'pct-diagram' }, [elZoom]);
  var elFig = h('div', { 'class': 'pct-figure', hidden: true }); // billede eller skitse på introsiderne
  var elB = h('div', { 'class': 'pct-b' });
  var elNav = h('div', { 'class': 'pct-nav' });
  // Videre og Tilbage ligger i scenen under teksten og klæber til bunden af skærmen.
  var elStage = h('div', { 'class': 'pct-stage' }, [elA, elDiagram, elFig, elB, elNav]);
  // Trinrækken ligger i sin egen ramme under scenen, så diagrammet får pladsen øverst.
  // På introsiden om gennemgangens opbygning flyttes den op i teksten.
  var elTrack = h('div', { 'class': 'pct-track' }, [
    h('p', { 'class': 'pct-track-label', text: 'Processen' }),
    h('p', { 'class': 'pct-track-hint', text: 'Del ' + PART + ' af ' + Object.keys(PARTS).length + ': ' + CONF.name + ' i ' + LAST_NO + ' trin.' }),
    elSteps
  ]);
  root.appendChild(elStage);
  root.appendChild(elTrack);

  var diagram = new Diagram(elDiagram, onPick);
  var elCaption = h('p', { 'class': 'pct-caption' });
  elDiagram.appendChild(elCaption);

  // Håndskrevet hjælpetekst med en buet pil op til Luk i de forstørrede visninger.
  function backHint() {
    var el = h('div', { 'class': 'pct-backhint', 'aria-hidden': 'true' }, [h('span', { text: 'Tryk her, når du vil tilbage' })]);
    var arr = sv('svg', { viewBox: '0 0 80 56', 'class': 'pct-backhint-arrow' });
    arr.innerHTML = '<path d="M5 50 C3 30 22 11 47 9 C57 8 66 10 74 10" /><path d="M64 2.5 L75 10 L64.5 18" />';
    el.appendChild(arr);
    return el;
  }
  elDiagram.appendChild(backHint());

  var zoomed = false;
  var curPick = null; // om diagrammet lige nu bruges til at klikke i
  function setZoom(on) {
    zoomed = !!on;
    elDiagram.classList.toggle('is-zoom', zoomed);
    document.documentElement.classList.toggle('pct-noscroll', zoomed);
    elZoom.textContent = zoomed ? 'Luk' : 'Forstør';
    elZoom.setAttribute('aria-pressed', String(zoomed));
    elZoom.setAttribute('aria-label', zoomed ? 'Luk det forstørrede diagram' : 'Forstør diagrammet');
    if (zoomed) elDiagram.scrollTop = 0;
  }
  setZoom(false);
  // Et klik på diagrammet forstørrer det, når der ikke skal klikkes på dets dele.
  // I den forstørrede visning lukker et klik uden for tegningen.
  elDiagram.addEventListener('click', function (ev) {
    var inSvg = ev.target.closest && ev.target.closest('svg');
    if (zoomed) { if (!inSvg) setZoom(false); }
    else if (inSvg && !curPick) setZoom(true);
  });
  document.addEventListener('keydown', function (ev) { if (zoomed && ev.key === 'Escape') { setZoom(false); elZoom.focus(); } });

  // Stor visning oven på siden, fx af testcasen i bredt format.
  var elOverBody = h('div', { 'class': 'pct-over-body' });
  var elOverClose = h('button', { type: 'button', 'class': 'pct-over-close', onclick: function () { closeOver(); } }, ['Luk']);
  var elOver = h('div', { 'class': 'pct-over', hidden: true, role: 'dialog', 'aria-modal': 'true', onclick: function (ev) { if (ev.target === elOver) closeOver(); } }, [
    h('div', { 'class': 'pct-over-box' }, [elOverClose, backHint(), elOverBody])
  ]);
  root.appendChild(elOver);

  // Dialog på siden: Start helt forfra? Ja nulstiller delen og går til første side af introen.
  var elConfirmNo = h('button', { type: 'button', 'class': 'pct-btn pct-btn-ghost', 'data-k': 'restart-no', onclick: function () { closeConfirm(); } }, ['Nej, fortsæt']);
  var elConfirm = h('div', {
    'class': 'pct-over pct-confirm', hidden: true, role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'pct-confirm-title',
    onclick: function (ev) { if (ev.target === elConfirm) closeConfirm(); }
  }, [h('div', { 'class': 'pct-over-box pct-confirm-box' }, [
    h('h2', { id: 'pct-confirm-title', text: 'Start del ' + PART + ' helt forfra?' }),
    h('p', { text: 'Det, du har lavet i denne del, bliver slettet, og du kommer tilbage til første side.' }),
    h('div', { 'class': 'pct-row' }, [
      h('button', { type: 'button', 'class': 'pct-btn', 'data-k': 'restart-yes', onclick: function () { closeConfirm(true); restartPart(); } }, ['Ja, start forfra']),
      elConfirmNo
    ])
  ])]);
  root.appendChild(elConfirm);
  var confirmFrom = null;
  function openConfirm() {
    confirmFrom = document.activeElement;
    elConfirm.hidden = false;
    document.documentElement.classList.add('pct-noscroll');
    elConfirmNo.focus();
  }
  function closeConfirm(silent) {
    if (elConfirm.hidden) return;
    elConfirm.hidden = true;
    document.documentElement.classList.toggle('pct-noscroll', zoomed);
    if (!silent && confirmFrom && confirmFrom.focus && document.contains(confirmFrom)) confirmFrom.focus();
    confirmFrom = null;
  }
  function restartPart() {
    clearSaved(); st = fresh(); build = {};
    go('intro');
  }
  // Afslut på sidste side: delen nulstilles, og man springer til oversigten over testteknikkerne.
  function finishPart() {
    clearSaved();
    finished = true;
    window.location.href = 'testteknikker.html';
  }
  var overFrom = null;
  function openOver(nodes, label) {
    elOverBody.innerHTML = '';
    nodes.forEach(function (n) { elOverBody.appendChild(n); });
    elOver.setAttribute('aria-label', label);
    overFrom = document.activeElement;
    elOver.hidden = false;
    document.documentElement.classList.add('pct-noscroll');
    elOverClose.focus();
  }
  function closeOver() {
    if (elOver.hidden) return;
    elOver.hidden = true;
    document.documentElement.classList.toggle('pct-noscroll', zoomed);
    if (overFrom && overFrom.focus && document.contains(overFrom)) overFrom.focus();
    overFrom = null;
  }

  // Uddybning: en lille knap, der folder en forklaring ud oven på siden, når musen er over den, eller når den klikkes.
  function closeMore() {
    Array.prototype.forEach.call(root.querySelectorAll('.pct-more.is-open'), function (m) {
      m.classList.remove('is-open');
      m.firstChild.setAttribute('aria-expanded', 'false');
    });
  }
  function more(html, label) {
    var box = h('span', { 'class': 'pct-more' });
    var b = h('button', {
      type: 'button', 'class': 'pct-more-btn', 'aria-expanded': 'false',
      onclick: function (ev) {
        ev.stopPropagation();
        var on = !box.classList.contains('is-open');
        closeMore();
        box.classList.toggle('is-open', on);
        b.setAttribute('aria-expanded', String(on));
      }
    }, [label || 'Uddybning']);
    box.appendChild(b);
    box.appendChild(h('span', { 'class': 'pct-more-body', html: html, onclick: function (ev) { ev.stopPropagation(); } }));
    return box;
  }
  document.addEventListener('click', closeMore);
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    closeMore();
    closeOver();
    closeConfirm();
  });

  // Går til et trin.
  function go(id, ip) {
    var d = stepDef(id) || STEP_DEFS[0];
    msg = null;
    setZoom(false);
    closeOver();
    st.ip = ip || 0;

    st.step = d.id;
    st.ip = Math.max(0, Math.min(st.ip, pageCount(d.id) - 1));
    save();
    render();
    // Rul til sidens overskrift, så overskrift, tekst og hele diagrammet kan ses på én gang.
    var anchor = root.parentNode || root;
    var top = anchor.getBoundingClientRect().top + window.pageYOffset - 12;
    window.scrollTo({ top: top, behavior: REDUCED ? 'auto' : 'smooth' });
    var head = elA.querySelector('h2');
    if (head) { head.setAttribute('tabindex', '-1'); head.focus({ preventScroll: true }); }
  }

  // Videre og Tilbage. Har trinnet flere sider, bladres de igennem først.
  function step(dir) {
    var ip = st.ip + dir;
    if (ip >= 0 && ip < pageCount(st.step)) return go(st.step, ip);
    var to = neighbour(dir);
    if (to === st.step) return;
    go(to, dir < 0 ? pageCount(to) - 1 : 0);
  }

  function btn(text, onclick, opts) {
    opts = opts || {};
    return h('button', { type: 'button', 'class': 'pct-btn' + (opts.kind ? ' pct-btn-' + opts.kind : '') + (opts.wrong ? ' pct-answer-wrong' : ''), 'data-k': opts.k || text, disabled: opts.disabled, 'aria-pressed': opts.pressed == null ? null : String(opts.pressed), onclick: onclick, title: opts.title }, [text]);
  }

  function fbNode(floating) {
    return h('p', { 'class': 'pct-fb' + (msg ? ' is-' + msg.kind : '') + (floating ? ' pct-fb-float' : ''), role: 'status', 'aria-live': 'polite' }, [msg ? msg.text : '']);
  }

  function say(text, kind) { msg = { text: text, kind: kind || 'info' }; }

  // Pointen ligger bag en lille knap og folder sig ud ved mus over eller klik, så den ikke fylder i teksten.
  function point(html) { return h('p', { 'class': 'pct-has-more pct-point-line' }, [more('<strong>Pointen:</strong> ' + html, 'Pointen')]); }

  // Dækning i procent, afrundet til helt tal.
  function pctOf(n, total) { return Math.round(n * 100 / total); }

  // Dækningsmåler: en bjælke og "Dækning: x af y = z %".
  function meter(n, total, unit) {
    var p = pctOf(n, total);
    return h('div', { 'class': 'pct-meter' + (n === total ? ' is-full' : '') }, [
      h('span', { 'class': 'pct-meter-bar', 'aria-hidden': 'true' }, [h('span', { style: 'width:' + p + '%' })]),
      h('span', { 'class': 'pct-meter-text', role: 'status' }, ['Dækning: ', h('strong', { text: n + ' af ' + total + ' ' + unit }), ' = ' + p + ' %'])
    ]);
  }

  // Kort med dækningselement, antal og kravet til 100 % dækning. rows: [[overskrift, html], ...]
  function coverCard(rows) {
    var kids = [];
    rows.forEach(function (r) { kids.push(h('dt', { text: r[0] })); kids.push(h('dd', { html: r[1] })); });
    return h('dl', { 'class': 'pct-cover' }, kids);
  }

  // En linje med en knap, der folder ekstra forklaring ud (samme mønster som Uddybning og Pointen).
  function extra(label, html) { return h('p', { 'class': 'pct-has-more pct-point-line' }, [more(html, label)]); }

  // Lille infoboks i teksten.
  function infoBox(head, nodes) {
    return h('aside', { 'class': 'pct-info' }, [h('p', { 'class': 'pct-info-head', text: head })].concat(nodes));
  }

  // Et spørgsmål med svarknapper. answers: [{ t: tekst, ok: bool, fb: tilbagemelding }].
  // Svaret gemmes i st.pram[key] (eller st[key]), så siden husker det.
  function quiz(key, answers, onOk) {
    var store = key in st.pram ? st.pram : st;
    build.pendingQuiz = build.pendingQuiz || {};
    var pending = build.pendingQuiz[key];
    return h('div', { 'class': 'pct-row' }, answers.map(function (a, i) {
      return btn(a.t, function () {
        build.pendingQuiz[key] = i;
        store[key] = '';
        msg = null;
        save(); render();
      }, { kind: 'ghost', k: 'q-' + key + i, pressed: pending === i || store[key] === (a.ok ? 'ok' : 'no' + i), wrong: !a.ok && store[key] === 'no' + i });
    }).concat(btn('Tjek mit resultat', function () {
      var answer = answers[pending];
      delete build.pendingQuiz[key];
      store[key] = answer.ok ? 'ok' : 'no' + pending;
      say(answer.fb, answer.ok ? 'ok' : 'no');
      if (answer.ok && onOk) onOk();
      save(); render();
    }, { k: 'check-' + key, disabled: pending == null })));
  }
  // Eksempler på testscenarier, der kan slås til og fra, med dækningsmåler.
  function demoBlock(v, reqs, demos, unit) {
    var on = st.demo.filter(function (i) { return i < demos.length; });
    var seqs = on.map(function (i) { return demos[i]; });
    v.a.push(h('ul', { 'class': 'pct-demo' }, demos.map(function (s, i) {
      var isOn = on.indexOf(i) >= 0;
      return h('li', {}, [h('button', {
        type: 'button', 'class': 'pct-demo-btn', style: '--c:' + color(i), 'data-k': 'demo' + i, 'aria-pressed': String(isOn),
        onclick: function () {
          var k = st.demo.indexOf(i);
          if (k >= 0) st.demo.splice(k, 1); else st.demo.push(i);
          msg = null; save(); render();
        }
      }, [h('span', { 'class': 'pct-demo-dot', 'aria-hidden': 'true' }), h('span', { 'class': 'pct-hand', text: seqText(s) }), h('small', { text: isOn ? 'med' : 'ikke med' })])]);
    })));
    v.a.push(meter(coveredCount(reqs, seqs), reqs.length, unit));
    v.scen = on.map(function (i) { return { seq: demos[i], ci: i }; });
    return { on: on, seqs: seqs, cov: coverage(reqs, on.map(function (i) { return { seq: demos[i], ci: i }; })) };
  }

  // Risikoregistret: sorteret med den højeste risikoprioritet øverst.
  function riskTable() {
    var rows = AREAS.slice().sort(function (x, y) { return y.rpn - x.rpn; });
    return h('div', { 'class': 'pct-tablewrap' }, [h('table', { 'class': 'pct-table pct-table-risk pct-table-stack' }, [
      h('thead', {}, [h('tr', {}, [['Del af arbejdsgangen og risiko'], ['S', 'Sandsynlighed'], ['E', 'Effekt'], ['RPN', 'Risikoprioritet']].map(function (t) {
        return h('th', { scope: 'col' }, t[1] ? [h('abbr', { title: t[1], text: t[0] })] : [t[0]]);
      }))]),
      h('tbody', {}, rows.map(function (r) {
        return h('tr', {}, [
          h('th', { scope: 'row' }, [r.name, h('small', { text: 'Beslutning ' + r.dec + '. ' + r.risk }), h('small', { 'class': 'pct-why', text: 'S: ' + r.sT + ' E: ' + r.eT })]),
          h('td', { 'data-l': 'Sandsynlighed (S)', 'class': 'pct-num-cell' }, [h('strong', { text: String(r.s) })]),
          h('td', { 'data-l': 'Effekt (E)', 'class': 'pct-num-cell' }, [h('strong', { text: String(r.e) })]),
          h('td', { 'data-l': 'Risikoprioritet (RPN)', 'class': 'pct-num-cell' }, [h('span', { 'class': 'pct-risk pct-risk-' + riskClass(r.rpn), text: String(r.rpn) }), h('small', { 'class': 'pct-riskname', text: RISK_CLASS[riskClass(r.rpn)].name })])
        ]);
      }))
    ])]);
  }

  /* Risikomatrix 5 x 5, tegnet som SVG: effekt (E) lodret og sandsynlighed (S) vandret,
     med to akser med pilespids. Delene står som små sedler i deres felt. */
  var MX_FILL = { high: '#fee2e2', mid: '#fef3c7', low: '#dcfce7' };
  function riskMatrix() {
    var C = 80, X0 = 70, Y0 = 44, N5 = 5; // feltstørrelse og gitterets øverste venstre hjørne
    var XE = X0 + N5 * C, YE = Y0 + N5 * C; // gitterets højre og nederste kant
    var svg = sv('svg', { viewBox: '0 0 530 500', 'class': 'pct-matrixsvg', role: 'img',
      'aria-label': 'Risikomatrix med effekt (E) lodret og sandsynlighed (S) vandret. ' + AREAS.map(function (a) { return a.name + ': S ' + a.s + ', E ' + a.e + ', risikoprioritet ' + a.rpn; }).join('. ') + '.' });
    var defs = sv('defs', {}, svg);
    defs.innerHTML = '<marker id="pct-mx-arrow" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="9" markerHeight="9" orient="auto"><path d="M1 1 L11 6 L1 11 Z" fill="#111827"/></marker>';
    var t = function (x, y, txt, cls, anchor, extra) {
      var el = sv('text', { x: x, y: y, 'class': cls, 'text-anchor': anchor || 'middle' }, svg);
      if (extra) Object.keys(extra).forEach(function (k) { el.setAttribute(k, extra[k]); });
      el.textContent = txt;
      return el;
    };
    // Felterne med risikoklassens farve.
    for (var e = 1; e <= N5; e++) {
      for (var s = 1; s <= N5; s++) {
        var r = sv('rect', { x: X0 + (s - 1) * C + 2, y: Y0 + (N5 - e) * C + 2, width: C - 4, height: C - 4, rx: 6, fill: MX_FILL[riskClass(s * e)] }, svg);
        sv('title', {}, r).textContent = 'S ' + s + ' x E ' + e + ' = ' + (s * e);
      }
    }
    // Akserne med pilespids. Aksernes navne står langs akserne (se nedenfor).
    sv('line', { x1: X0, y1: YE, x2: XE + 34, y2: YE, 'class': 'pct-mx-axis', 'marker-end': 'url(#pct-mx-arrow)' }, svg);
    sv('line', { x1: X0, y1: YE, x2: X0, y2: Y0 - 32, 'class': 'pct-mx-axis', 'marker-end': 'url(#pct-mx-arrow)' }, svg);
    // Tallene langs akserne og aksernes navne.
    for (var n = 1; n <= N5; n++) {
      t(X0 + (n - 0.5) * C, YE + 24, String(n), 'pct-mx-num');
      t(X0 - 14, Y0 + (N5 - n + 0.5) * C + 6, String(n), 'pct-mx-num', 'end');
    }
    t(X0 + N5 * C / 2, YE + 52, 'Sandsynlighed (S)', 'pct-mx-axisname');
    t(24, Y0 + N5 * C / 2, 'Effekt (E)', 'pct-mx-axisname', 'middle', { transform: 'rotate(-90 24 ' + (Y0 + N5 * C / 2) + ')' });
    // Delene som sedler i deres felt.
    AREAS.forEach(function (a) {
      var cx = X0 + (a.s - 0.5) * C;
      var cy = Y0 + (N5 - a.e + 0.5) * C;
      var lines = wrap(a.short, 11);
      var hgt = lines.length * 16 + 10;
      sv('rect', { x: cx - C / 2 + 5, y: cy - hgt / 2, width: C - 10, height: hgt, rx: 5, 'class': 'pct-mx-note' }, svg);
      lines.forEach(function (ln, i) { t(cx, cy - (lines.length - 1) * 8 + i * 16 + 5, ln, 'pct-mx-notetext'); });
    });
    return h('div', { 'class': 'pct-matrixwrap' }, [
      svg,
      h('p', { 'class': 'pct-muted pct-small' }, ['Farverne viser risikoklassen: ',
        h('span', { 'class': 'pct-risk pct-risk-high', text: 'Høj 12-25' }), ' ',
        h('span', { 'class': 'pct-risk pct-risk-mid', text: 'Middel 5-11' }), ' ',
        h('span', { 'class': 'pct-risk pct-risk-low', text: 'Lav 1-4' })])
    ]);
  }

  function ghostBtn() {
    return btn(st.ghost ? 'Vis kun den forenklede arbejdsgang' : 'Vis den oprindelige arbejdsgang svagt bagved', function () { st.ghost = !st.ghost; save(); render(); }, { kind: 'ghost', k: 'ghost' });
  }

  /* ------------------------------------------------------------------
     7. Klik i diagrammet
     ------------------------------------------------------------------ */
  function onPick(type, id) {
    if (st.step === 'mark') {
      if (type === 'dec') {
        if (st.found.indexOf(id) < 0) st.found.push(id);
        say(st.found.length === DEC_IDS.length
          ? 'Alle fem er fundet. Beslutningerne hedder nu A, B, C, D og E.'
          : 'Rigtigt. "' + DEC[id].q + '" er en beslutning: her deler arbejdsgangen sig i to forgreninger (her ja og nej). Den hedder nu ' + id + '.', 'ok');
      } else if (type === 'act') {
        var a = INSTR.filter(function (x) { return x.id === id; })[0];
        say(id === 'act2'
          ? 'Tæt på, men nej. CVR-opslaget lyder som et tjek, men uanset resultatet fortsætter arbejdsgangen samme sted hen. Det er en instruktion. En beslutning er et sted, hvor arbejdsgangen deler sig i to forgreninger.'
          : '"' + a.t + '" er en instruktion. Her bliver der udført noget, men arbejdsgangen deler sig ikke.', 'info');
      } else if (type === 'data') {
        say('Det er data, som en instruktion bruger. Arbejdsgangen deler sig ikke her.', 'info');
      } else {
        say(id === 'start' ? 'Her begynder arbejdsgangen. Der er kun én forgrening videre.' : 'Her slutter arbejdsgangen.', 'info');
      }
      save();
      render();
    } else if (st.step === 'number' && type === 'path') {
      if (st.nums.indexOf(id) < 0) st.nums.push(id);
      say(st.nums.length === PATHS.length
        ? 'Alle ' + PATHS.length + ' forgreninger har fået et nummer.'
        : 'Forgrening ' + id + ' går fra ' + nodeName(P[id].from) + ' til ' + nodeName(P[id].to) + '.', 'ok');
      save();
      render();
    }
  }

  /* ------------------------------------------------------------------
     8. Skema med byggeklodser
     ------------------------------------------------------------------ */
  function coverage(reqs, list) {
    // list: [{ seq, ci }] i den rækkefølge, de skal farve efter
    var cov = {};
    reqs.forEach(function (r) {
      for (var i = 0; i < list.length; i++) {
        if (covers(list[i].seq, r.seq)) { cov[r.key] = list[i].ci; break; }
      }
    });
    return cov;
  }

  function chipEl(r, cov, miss, pickId, pickFn, kPrefix) {
    var ci = cov ? cov[r.key] : undefined;
    var done = ci !== undefined;
    if (pickId != null && pickFn) {
      return h('button', {
        type: 'button', 'data-k': kPrefix + r.key,
        'class': 'pct-chip is-avail' + (done ? ' is-done' : ''),
        style: done ? '--c:' + color(ci) : null,
        'aria-label': 'Vælg byggeklods ' + r.key + (done ? ' (allerede dækket)' : ''),
        title: 'Vælg forgrening ' + pickId,
        onclick: function () { pickFn(pickId); }
      }, [r.key]);
    }
    return h('span', {
      'class': 'pct-chip' + (done ? ' is-done' : '') + (miss && !done ? ' is-miss' : ''),
      style: done ? '--c:' + color(ci) : null,
      'aria-label': r.key + (done ? ' (dækket)' : ' (mangler)')
    }, [r.key]);
  }

  function reqTable(reqs, cov, opts) {
    opts = opts || {};
    var groups = [];
    reqs.forEach(function (r) {
      var g = groups.filter(function (x) { return x.id === r.group; })[0];
      if (!g) { g = { id: r.group, items: [] }; groups.push(g); }
      g.items.push(r);
    });
    var head = [h('th', { scope: 'col', text: opts.io ? 'Beslutning' : 'Fra' })];
    if (opts.io) { head.push(h('th', { scope: 'col', text: 'Ind' })); head.push(h('th', { scope: 'col', text: 'Ud' })); }
    head.push(h('th', { scope: 'col', text: opts.label || 'Byggeklodser' }));
    var rows = groups.map(function (g) {
      var name = g.id === '*' ? 'Sekvenser' : nodeName(g.id);
      var cells = [h('th', { scope: 'row' }, [name, opts.levels && opts.levels[g.id] ? h('small', { text: 'level ' + opts.levels[g.id] }) : null])];
      if (opts.io) {
        cells.push(h('td', { text: insOf(g.id).join(', ') || '–' }));
        cells.push(h('td', { text: outsOf(g.id).join(', ') }));
      }
      cells.push(h('td', {}, [h('span', { 'class': 'pct-chips' }, g.items.map(function (r) { return chipEl(r, cov, opts.miss, opts.avail ? opts.avail(r) : null, opts.pick, (opts.k || '') + '-tchip'); }))]));
      return h('tr', {}, cells);
    });
    return h('div', { 'class': 'pct-tablewrap' }, [
      h('table', { 'class': 'pct-table' }, [h('thead', {}, [h('tr', {}, head)]), h('tbody', {}, rows)])
    ]);
  }

  /* ------------------------------------------------------------------
     9. Byggeværktøjet: testscenarier bygges forgrening for forgrening
     ------------------------------------------------------------------ */
  function nextColor(key) {
    var used = st.sc[key].map(function (s) { return s.c; });
    for (var i = 0; i < 50; i++) { if (used.indexOf(i) < 0) return i; }
    return 0;
  }

  function builder(key, reqs, opts) {
    var b = B(key);
    var list = st.sc[key];
    var seqs = function () { return list.map(function (s) { return s.p; }); };
    var complete = allCovered(reqs, seqs());
    var min = minCover(reqs, opts.avoid);

    if (!complete && !b.cur.length) {
      b.cur = [outsOf(START)[0]];
      if (!b.anims) b.anims = { cur: [0], delay: 150 };
    }
    if (complete) b.cur = [];
    if (b.solo != null && !list[b.solo]) b.solo = null;

    var curCi = nextColor(key);
    var covList = list.map(function (s) { return { seq: s.p, ci: s.c }; });
    if (b.cur.length) covList.push({ seq: b.cur, ci: curCi });
    var cov = coverage(reqs, covList);
    function rerender() { save(); render(); }

    function pick(id) {
      b.cur.push(id);
      b.solo = null;
      if (P[id].to !== END) {
        b.anims = { cur: [b.cur.length - 1] };
        msg = null;
        return rerender();
      }
      var seq = b.cur;
      b.cur = [];
      var dup = list.some(function (s) { return s.p.join('-') === seq.join('-'); });
      if (dup) {
        say('Testscenariet ' + seqText(seq) + ' har du allerede bygget. Vælg andre forgreninger denne gang.', 'no');
        b.anims = null;
        return rerender();
      }
      var before = coveredCount(reqs, seqs());
      list.push({ p: seq, c: curCi, on: true });
      var gained = coveredCount(reqs, seqs()) - before;
      var allDone = allCovered(reqs, seqs());
      b.anims = { done: list.length - 1, seg: [seq.length - 1], cur: [0], delay: 650 };
      b.justDone = list.length - 1;
      ding(allDone);
      if (allDone) msg = null;
      else if (!gained) say('Testscenariet ' + seqText(seq) + ' er gyldigt, men det dækker ingen nye byggeklodser. Du kan fjerne det igen.', 'no');
      else say('Testscenarie ' + seqText(seq) + ' er færdigt og dækkede ' + gained + ' ' + (gained === 1 ? 'ny byggeklods' : 'nye byggeklodser') + '.', 'ok');
      rerender();
    }

    // En byggeklods kan vælges direkte, når den passer som næste skridt.
    function avail(r) {
      if (complete || !b.cur.length) return null;
      var last = r.seq[r.seq.length - 1];
      var node = P[b.cur[b.cur.length - 1]].to;
      if (outsOf(node).indexOf(last) < 0) return null;
      var pre = r.seq.slice(0, -1);
      if (pre.length > b.cur.length) return null;
      return pre.join('-') === b.cur.slice(b.cur.length - pre.length).join('-') ? last : null;
    }

    // --- stakken af færdige testscenarier (øverst) ---
    var rows = list.map(function (s, i) {
      var visible = b.solo != null ? b.solo === i : s.on && !(b.onlyCur && !complete);
      return h('li', { 'class': 'pct-sc' + (b.solo === i ? ' is-solo' : '') + (visible ? '' : ' is-off') + (b.justDone === i ? ' is-new' : ''), style: '--c:' + color(s.c) }, [
        h('button', {
          type: 'button', 'class': 'pct-sc-dot', 'data-k': key + '-dot' + i, 'aria-pressed': String(s.on),
          'aria-label': (s.on ? 'Skjul' : 'Vis') + ' testscenarie ' + seqText(s.p) + ' i diagrammet', title: 'Slå testscenariet til og fra i diagrammet',
          onclick: function () { s.on = !s.on; b.solo = null; b.anims = null; rerender(); }
        }),
        h('button', {
          type: 'button', 'class': 'pct-sc-seq', 'data-k': key + '-seq' + i, 'aria-pressed': String(b.solo === i),
          title: 'Vis kun dette testscenarie i diagrammet',
          onclick: function () { b.solo = b.solo === i ? null : i; b.anims = null; rerender(); }
        }, [h('span', { 'class': 'pct-sc-no', text: String(i + 1) }), h('span', { 'class': 'pct-hand', text: seqText(s.p) }), h('small', { text: meaning(s.p) })]),
        h('button', {
          type: 'button', 'class': 'pct-sc-del', 'data-k': key + '-del' + i, 'aria-label': 'Fjern testscenarie ' + seqText(s.p),
          onclick: function () { list.splice(i, 1); b.solo = null; b.anims = null; msg = null; rerender(); }
        }, ['Fjern'])
      ]);
    });

    var out = [];
    // --- det testscenarie, der bygges nu: én linje, der folder sig ud ---
    var curRow = null;
    if (!complete) {
      var node = P[b.cur[b.cur.length - 1]].to;
      var choices = outsOf(node).map(function (id) {
        return h('button', { type: 'button', 'class': 'pct-choice', 'data-k': key + '-c' + id, onclick: function () { pick(id); } }, [
          h('span', { 'class': 'pct-choice-num', text: String(id) }),
          h('span', { 'class': 'pct-choice-text' }, [P[id].label, P[id].eg ? h('small', { text: ' ' + P[id].eg }) : null])
        ]);
      });
      curRow = h('li', { 'class': 'pct-sc pct-sc-cur pct-fold' + (b.open ? ' is-open' : ''), style: '--c:' + color(curCi) }, [
        h('div', { 'class': 'pct-sc-line' }, [
          h('span', { 'class': 'pct-sc-dot is-static' }),
          h('button', {
            type: 'button', 'class': 'pct-sc-seq', 'data-k': key + '-cur', 'aria-expanded': String(!!b.open),
            title: 'Se, hvad du vælger imellem',
            onclick: function () { b.open = !b.open; b.anims = null; rerender(); }
          }, [
            h('span', { 'class': 'pct-sc-no', text: String(list.length + 1) }),
            h('span', { 'class': 'pct-hand', text: seqText(b.cur) + ' - …' }),
            h('small', { text: 'Ved beslutning ' + node }),
            h('span', { 'class': 'pct-fold-caret', 'aria-hidden': 'true' })
          ]),
          b.cur.length > 1 ? h('button', {
            type: 'button', 'class': 'pct-sc-del', 'data-k': key + '-undo',
            onclick: function () { b.cur.pop(); b.anims = null; msg = null; rerender(); }
          }, ['Fortryd']) : null
        ]),
        h('div', { 'class': 'pct-fold-body' }, [h('div', { 'class': 'pct-fold-in' }, [h('div', { 'class': 'pct-build' }, [
          h('p', { 'class': 'pct-build-q' }, ['Beslutning ', h('strong', { text: node }), ': ' + DEC[node].q + ' Vælg næste forgrening:']),
          h('div', { 'class': 'pct-choices' }, choices),
          // På brede skærme står skemaet med byggeklodser lige nedenunder, så rækken her vises kun på smalle.
          h('p', { 'class': 'pct-muted pct-small pct-narrow', text: 'Du kan også klikke direkte på en fremhævet byggeklods:' }),
          h('div', { 'class': 'pct-strip pct-narrow' }, reqs.map(function (r) { return chipEl(r, cov, false, avail(r), pick, key + '-chip'); }))
        ])])])
      ]);
    }
    out.push(h('div', { 'class': 'pct-stack' }, [
      h('h3', { text: 'Testscenarier' }),
      h('ul', { 'class': 'pct-sclist' }, rows.concat([curRow])),
      b.solo != null ? h('p', { 'class': 'pct-muted pct-small', text: 'Du ser kun ét testscenarie. Klik på det igen for at se alle.' }) : null
    ]));
    out.push(meter(coveredCount(reqs, seqs()), reqs.length, opts.unit || 'dækningselementer'));
    if (complete) {
      var n = list.length;
      var doneText = n <= min.length
        ? 'Alle ' + reqs.length + ' byggeklodser er dækket, altså 100 % dækning, med ' + n + ' testscenarier, og det kan ikke gøres med færre.'
        : 'Alle ' + reqs.length + ' byggeklodser er dækket, altså 100 % dækning. Du brugte ' + n + ' testscenarier; det kan gøres med ' + min.length + '. Fjern et par og prøv igen, eller gå videre.';
      out.push(h('div', { 'class': 'pct-done' }, [h('p', {}, [h('strong', { text: n <= min.length ? 'Flot. ' : 'Godt. ' }), doneText]), opts.why ? h('p', { html: opts.why }) : null]));
    }
    out.push(fbNode());

    out.push(h('h3', { text: opts.tableTitle || 'Byggeklodser' }));
    if (!complete) out.push(h('p', { 'class': 'pct-muted pct-small', html: '<mark class="pct-do">Klik på en fremhævet byggeklods for at vælge den.</mark> Den bliver streget ud i testscenariets farve.' }));
    var tOpts = {};
    Object.keys(opts.table || {}).forEach(function (k2) { tOpts[k2] = opts.table[k2]; });
    tOpts.avail = avail; tOpts.pick = pick; tOpts.k = key;
    out.push(reqTable(reqs, cov, tOpts));

    out.push(h('div', { 'class': 'pct-row pct-tools' }, [
      rows.length ? btn('Vis alle', function () { list.forEach(function (s) { s.on = true; }); b.solo = null; b.onlyCur = false; b.anims = null; rerender(); }, { kind: 'ghost', k: key + '-all' }) : null,
      rows.length ? btn('Skjul alle', function () { list.forEach(function (s) { s.on = false; }); b.solo = null; b.anims = null; rerender(); }, { kind: 'ghost', k: key + '-none' }) : null,
      rows.length ? btn('Ryd alle', function () { list.length = 0; b.cur = []; b.solo = null; b.anims = null; msg = null; rerender(); }, { kind: 'ghost', k: key + '-clear' }) : null,
      btn('Vis en løsning', function () {
        list.length = 0;
        min.forEach(function (r, i) { list.push({ p: r.slice(), c: i, on: true }); });
        b.cur = []; b.solo = null; b.anims = null; msg = null; rerender();
      }, { kind: 'ghost', k: key + '-solve' }),
      btn(st.sound ? 'Lyd: til' : 'Lyd: fra', function () { st.sound = !st.sound; b.anims = null; if (st.sound) ding(false); rerender(); }, { kind: 'ghost', k: key + '-sound', pressed: st.sound })
    ]));
    if (!complete) {
      out.push(h('label', { 'class': 'pct-check' }, [
        h('input', { type: 'checkbox', 'data-k': key + '-only', checked: b.onlyCur, onchange: function (ev) { b.onlyCur = ev.target.checked; b.solo = null; b.anims = null; rerender(); } }),
        ' Vis kun det testscenarie, jeg er ved at bygge'
      ]));
    }
    // --- diagram ---
    var scen = [];
    list.forEach(function (s, i) {
      var visible = b.solo != null ? b.solo === i : s.on && !(b.onlyCur && !complete);
      if (!visible) return;
      var isDone = b.anims && b.anims.done === i;
      scen.push({ seq: s.p, ci: s.c, anim: isDone ? b.anims.seg : null, fresh: isDone });
    });
    if (b.cur.length && b.solo == null) {
      scen.push({ seq: b.cur, ci: curCi, anim: b.anims ? b.anims.cur : null, delay: b.anims ? b.anims.delay : 0 });
    }
    b.anims = null;
    b.justDone = null;

    return { nodes: out, scen: scen };
  }

  /* ------------------------------------------------------------------
     10. De enkelte trin
     ------------------------------------------------------------------ */
  var FACIT_L1 = [[1, 3, 5], [1, 2, 7, 8, 10], [1, 3, 4, 6, 11], [1, 2, 7, 9, 10]];
  var DEMO_L1 = [[1, 3, 5], [1, 2, 6, 10], [1, 3, 4, 6, 11]]; // eksempler på dækningssiden i del 1
  var BUG = [4, 7];
  var TC_SEQ = [1, 3, 4, 7, 8, 10];

  function levelsOf() { return { A: 1, B: 1, C: st.mix.C || 2, D: 1, E: st.mix.E || 1 }; }
  function combosPerDec() { return DEC_IDS.map(function (d) { return insOf(d).length * outsOf(d).length; }); }

  function stepView() {
    var s = st.step;
    var def = stepDef(s);
    var pr = def.prep;
    var v = { a: [], b: [], dia: { simple: pr >= 2, ghost: false, marks: pr >= 1 ? 'all' : [], nums: pr >= 3 ? 'all' : [], blur: false, pick: null, areas: null }, scen: [], caption: '' };
    var title = function (t) { v.a.push(h('h2', { text: (s === 'intro' ? '' : def.no + '. ') + t })); };
    // moreHtml: uddybning, der først vises, når læseren beder om den.
    var para = function (html, moreHtml) {
      var el = h('p', { html: html });
      if (moreHtml) { el.className = 'pct-has-more'; el.appendChild(document.createTextNode(' ')); el.appendChild(more(moreHtml)); }
      v.a.push(el);
      return el;
    };

    if (s === 'intro') introView(v, title, para);

    if (s === 'mark') {
      title('Markér beslutningerne');
      para('En beslutning er et sted, hvor arbejdsgangen deler sig i to forgreninger, fx ja og nej. <mark class="pct-do">Klik på de elementer i diagrammet, du mener er beslutninger.</mark> Der er fem.');
      if (st.found.length) v.a.push(h('p', { 'class': 'pct-status' }, ['Fundet: ', h('strong', { text: st.found.length + ' af ' + DEC_IDS.length })]));
      v.a.push(fbNode(true));
      v.a.push(h('div', { 'class': 'pct-row' }, [
        btn(st.blur ? 'Vis teksten igen' : 'Slør teksten', function () { st.blur = !st.blur; save(); render(); }, { kind: 'ghost', k: 'blur', pressed: st.blur }),
        btn('Vis løsningen', function () { st.found = DEC_IDS.slice(); say('Beslutningerne er de fem ruder: A, B, C, D og E.', 'ok'); save(); render(); }, { kind: 'ghost', k: 'solve1' })
      ]));
      if (st.blur) para('Med sløret tekst kan du stadig finde beslutningerne. Teknikken bruger kun arbejdsgangens struktur, ikke indholdet i boksene.');
      if (st.found.length === DEC_IDS.length) v.a.push(point('Beslutningerne er de steder, hvor arbejdsgangen deler sig. Det er dem, resten af teknikken bygger på. En beslutning har altid præcis to udgange, fx ja og nej eller godkendt og afvist. Et valg med flere udfald tegnes som flere beslutninger efter hinanden.'));
      v.dia.marks = st.found;
      v.dia.blur = st.blur;
      v.dia.pick = 'el';
      v.caption = 'Klik på et element for at vælge det.';
    }

    if (s === 'simplify') {
      title('Forenkl arbejdsgangen');
      para('Til procescyklustest har du kun brug for start, beslutninger, slut og forgreningerne imellem dem. Instruktioner og data kan tones ned.' + (st.simple ? '' : ' <mark class="pct-do">Klik på knappen, og se, hvad der sker med diagrammet.</mark>'));
      if (!st.simple) {
        v.a.push(h('div', { 'class': 'pct-row' }, [btn('Forenkl arbejdsgangen', function () { st.simple = true; say('Instruktioner og data er tonet ned. Tilbage står skelettet: start, beslutninger, slut og forgreninger.', 'ok'); save(); render(); }, { k: 'simplify' })]));
      } else {
        v.a.push(fbNode());
        v.a.push(point('Instruktionerne forsvinder ikke fra testen. De bliver udført undervejs, når et testscenarie følger den forgrening, de ligger på. De er bare ikke nødvendige for at finde testscenarierne.'));
        para(st.ghost ? 'Den oprindelige arbejdsgang ligger svagt bagved, så du kan se, hvad der er sket.' : 'Du ser nu kun den forenklede arbejdsgang.');
        v.a.push(h('div', { 'class': 'pct-row' }, [
          ghostBtn(),
          btn('Vis den fulde arbejdsgang igen', function () { st.simple = false; msg = null; save(); render(); }, { kind: 'ghost', k: 'unsimplify' })
        ]));
      }
      v.dia.simple = st.simple;
      v.dia.ghost = st.simple && st.ghost;
      v.dia.blur = st.blur && !st.simple;
    }

    if (s === 'number') {
      var allNum = st.nums.length === PATHS.length;
      title('Nummerér forgreningerne');
      para('En forgrening går fra start eller en beslutning til den næste beslutning eller til slut. Hver pil i den forenklede arbejdsgang er én forgrening. <mark class="pct-do">Klik på forgreningerne, så de får et nummer.</mark>');
      if (st.nums.length) v.a.push(h('p', { 'class': 'pct-status' }, ['Nummereret: ', h('strong', { text: st.nums.length + ' af ' + PATHS.length })]));
      v.a.push(fbNode(true));
      v.a.push(h('div', { 'class': 'pct-row' }, [
        !allNum ? btn('Vis resten af numrene', function () { st.nums = PATHS.map(function (p) { return p.id; }); say('Alle ' + PATHS.length + ' forgreninger har fået et nummer.', 'ok'); save(); render(); }, { kind: 'ghost', k: 'numall' }) : null,
        ghostBtn()
      ]));
      if (allNum) v.a.push(point('Numrene er tilfældige. Du kan nummerere i den rækkefølge, du vil; det vigtige er, at hver forgrening får sit eget unikke nummer. To forgreninger, der ender i samme beslutning, er stadig to forskellige forgreninger. Se forgrening 6 og 8, som begge ender i E.'));
      v.dia.nums = st.nums;
      v.dia.ghost = st.ghost;
      v.dia.pick = allNum ? null : 'paths';
      v.caption = allNum ? '' : 'Klik på en forgrening for at give den et nummer.';
    }

    // ---------- del 1: PCT level 1 ----------
    if (s === 'cover1') {
      var rc1 = reqUniform(1);
      title('Dækning på PCT level 1');
      para('Det, en testteknik kræver dækket, kaldes <strong>dækningselementer</strong>.', 'Før du bygger testscenarier, skal du vide, hvad der skal dækkes. I skemaerne her kaldes dækningselementerne byggeklodser. Dækningen regnes som gennemløbne forgreninger delt med alle forgreninger, gange 100 %.');
      v.a.push(coverCard([
        ['Dækningselement', 'En forgrening, dvs. en pil i den forenklede arbejdsgang.'],
        ['Antal', 'Arbejdsgangen har ' + rc1.length + ' forgreninger.'],
        ['100 % dækning', 'Hver af de ' + rc1.length + ' forgreninger er gennemløbet af mindst ét testscenarie.']
      ]));
      para('<mark class="pct-do">Slå eksemplerne til ét ad gangen, og se dækningen stige.</mark>');
      var d1 = demoBlock(v, rc1, DEMO_L1, 'forgreninger');
      if (d1.on.length) {
        var miss1 = rc1.filter(function (r) { return d1.cov[r.key] === undefined; }).map(function (r) { return r.key; });
        para(miss1.length ? 'Forgreningerne <strong class="pct-hand">' + miss1.join(', ') + '</strong> er ikke gennemløbet endnu. Dem dækker du, når du bygger testscenarierne i næste trin.' : 'Alle forgreninger er gennemløbet.');
      }
      if (d1.on.length === DEMO_L1.length) v.a.push(point('Et testscenarie hæver kun dækningen, hvis det gennemløber en forgrening, der ikke er dækket i forvejen. Forgrening 1 er med i alle testscenarier, men tæller kun én gang. Derfor skal hvert nyt testscenarie helst dække noget nyt.'));
      // Infoboksen om forgreningstest ligger bag en knap, så siden ikke bliver for lang.
      v.a.push(extra('PCT level 1 og forgreningstest i ISTQB',
        '<strong>PCT level 1 og forgreningstest i ISTQB</strong><br>De to ligner hinanden: Dækningselementet er en forgrening, og 100 % dækning kræver, at alle forgreninger er gennemløbet. Forskellen er, hvor forgreningerne ligger.' +
        '<ul><li><strong>Forgreningstest</strong> er white box-test af koden. Forgreningerne er overgangene i kodens kontrolflow, både de betingede og de ubetingede.</li>' +
        '<li><strong>PCT level 1</strong> bruger arbejdsgangen, som den er tegnet. Forgreningerne går fra start eller en beslutning til næste beslutning eller til slut. Du behøver ikke kende koden.</li></ul>' +
        '100 % på PCT level 1 er derfor ikke det samme som 100 % forgreningsdækning af koden bag StøtteStien. Én beslutning i arbejdsgangen kan svare til mange beslutninger i koden, og koden kan have forgreninger, som arbejdsgangen ikke viser.'));
      v.b.push(h('h3', { text: 'Dækningselementerne: forgreningerne' }));
      v.b.push(reqTable(rc1, d1.cov, { label: 'Forgreninger ud', miss: d1.on.length > 0 }));
      if (d1.on.length) v.b.push(h('p', { 'class': 'pct-muted pct-small', text: 'Forgreninger med stiplet kant er ikke gennemløbet af de valgte testscenarier.' }));
      v.caption = d1.on.length ? 'De valgte eksempler er tegnet ind.' : 'Den forberedte arbejdsgang med ' + rc1.length + ' forgreninger.';
    }

    if (s === 'l1build') {
      var r1 = reqUniform(1);
      title('Byg testscenarier på PCT level 1');
      para('Hver forgrening skal gennemløbes mindst én gang. Så har du 100 % dækning. De ' + r1.length + ' forgreninger er dine byggeklodser. Brug så få testscenarier som muligt.',
        'Et testscenarie er én tur gennem arbejdsgangen fra start til slut. Byg testscenarierne forgrening for forgrening, og tænk på konkrete data imens: hvilket beløb søger Fjordpaddel om, og hvornår kommer oplysningerne? Hver forgrening, du vælger, bliver tegnet i diagrammet og streget ud blandt byggeklodserne.');
      var b1 = builder('l1', r1, {
        tableTitle: 'Byggeklodser på level 1: forgreningerne',
        table: { io: false, label: 'Forgreninger ud' },
        unit: 'forgreninger',
        why: 'Hvorfor ikke færre? E har tre forgreninger ind (6, 8 og 9), og et testscenarie går højst gennem E én gang. Det giver tre testscenarier. Dertil kommer 1-3-5, som slutter, før det når E.'
      });
      v.b = b1.nodes; v.scen = b1.scen; v.build = true;
    }

    // ---------- del 2: PCT level 2 ----------
    if (s === 'l2table') {
      title('Sæt kombinationerne i skema');
      para('På <strong>PCT level 2</strong> er det ikke nok at teste hver forgrening for sig: hver forgrening <em>ind</em> i en beslutning skal testes sammen med hver forgrening <em>ud</em> af den. Byggeklodserne er kombinationer af to forgreninger i træk.');
      para('Først skal du vide, hvilke forgreninger der går ind i og ud af hver beslutning.');
      v.b = ioStep();
    }

    if (s === 'prepared') {
      title('Den forberedte arbejdsgang');
      para('Du bruger samme arbejdsgang som i <a href="procescyklustest.html">del 1</a>, og den er forberedt på samme måde:');
      v.a.push(h('ul', { 'class': 'pct-terms' }, [
        h('li', { html: '<strong>Beslutningerne er markeret:</strong> de ' + DEC_IDS.length + ' beslutninger hedder A, B, C, D og E. Hver har to udgange.' }),
        h('li', { html: '<strong>Arbejdsgangen er forenklet:</strong> kun start, beslutninger, slut og forgreningerne imellem er tilbage.' }),
        h('li', { html: '<strong>Forgreningerne er nummereret:</strong> de ' + PATHS.length + ' forgreninger har numrene 1 til ' + PATHS.length + '.' })
      ]));
      para('Vil du øve forberedelsen, så gør det i del 1.');
      v.a.push(h('div', { 'class': 'pct-row' }, [ghostBtn()]));
      v.a.push(point('Forberedelsen er den samme, uanset hvilket level du tester på. Forskellen kommer først nu, når du finder dækningselementerne.'));
      v.dia.ghost = st.ghost;
      v.caption = 'Den forberedte arbejdsgang: ' + DEC_IDS.length + ' beslutninger og ' + PATHS.length + ' forgreninger.';
    }

    if (s === 'cover2') {
      var rc2 = reqUniform(2);
      var per = combosPerDec();
      title('Dækning på PCT level 2');
      para('I skemaet fandt du de ' + rc2.length + ' kombinationer. De er <strong>dækningselementerne</strong> på PCT level 2.', 'Dækningen regnes som gennemløbne kombinationer delt med alle kombinationer, gange 100 %.');
      v.a.push(coverCard([
        ['Dækningselement', 'En kombination af en forgrening ind i en beslutning og en forgrening ud af den (dvs. en pil ind i en beslutning og en pil ud af den). Det er to forgreninger lige efter hinanden, fx 4-7: pil 4 ind i C og pil 7 ud af C.'],
        ['Antal', 'Arbejdsgangen har ' + rc2.length + ' kombinationer: ' + per.join(' + ') + ' for beslutning ' + DEC_IDS.join(', ') + '.'],
        ['100 % dækning', 'Hver af de ' + rc2.length + ' kombinationer er gennemløbet af mindst ét testscenarie: sagen kommer ind ad den ene forgrening og fortsætter direkte ud ad den anden.']
      ]));
      para('Her er fire testscenarier, der tilsammen giver 100 % dækning på PCT level 1. <mark class="pct-do">Slå dem til ét ad gangen, og se, hvor meget de dækker på level 2.</mark>');
      var d2 = demoBlock(v, rc2, FACIT_L1, 'kombinationer');
      if (d2.on.length === FACIT_L1.length) {
        var miss2 = rc2.filter(function (r) { return d2.cov[r.key] === undefined; }).map(function (r) { return r.key; });
        para('Disse kombinationer bliver aldrig gennemløbet: <strong class="pct-hand">' + miss2.join(', ') + '</strong>.');
        v.a.push(point('100 % på PCT level 1 giver her kun ' + pctOf(rc2.length - miss2.length, rc2.length) + ' % på PCT level 2. Omvendt giver 100 % på PCT level 2 altid også 100 % på PCT level 1, fordi hver forgrening indgår i mindst én kombination. Level 2 er det grundigste af de to, og det koster flere testscenarier.'));
      }
      v.b.push(h('h3', { text: 'Dækningselementerne: kombinationerne' }));
      v.b.push(reqTable(rc2, d2.cov, { io: true, label: 'Kombinationer', miss: d2.on.length > 0 }));
      if (d2.on.length) v.b.push(h('p', { 'class': 'pct-muted pct-small', text: 'Kombinationer med stiplet kant er ikke gennemløbet af de valgte testscenarier.' }));
      v.caption = d2.on.length ? 'Testscenarier, der opfylder PCT level 1.' : 'Den forberedte arbejdsgang.';
    }

    if (s === 'l2build') {
      var r2 = reqUniform(2);
      title('Byg testscenarier på PCT level 2');
      para('Alle ' + r2.length + ' kombinationer skal dækkes. Så har du 100 % dækning på PCT level 2. Brug så få testscenarier som muligt.',
        'Et testscenarie er én tur gennem arbejdsgangen fra start til slut. En kombination bliver streget ud, når dit testscenarie kommer ind ad den ene forgrening og fortsætter ud ad den anden. Byg testscenarierne forgrening for forgrening, og tænk på konkrete data imens. Hver forgrening, du vælger, bliver tegnet i diagrammet.');
      var b2 = builder('l2', r2, {
        tableTitle: 'Byggeklodser på level 2: kombinationerne',
        table: { io: true, label: 'Kombinationer' },
        unit: 'kombinationer',
        why: 'Hvorfor ikke færre? E har seks kombinationer, og et testscenarie går højst gennem E én gang. Det giver seks testscenarier. Dertil kommer 1-3-5, som slutter, før det når E.'
      });
      v.b = b2.nodes; v.scen = b2.scen; v.build = true;
    }

    if (s === 'bug2') bugStep2(v, title, para);

    if (s === 'testcase' && st.ip === 0) testcaseView(v, title, para);
    if ((s === 'testcase' && st.ip === 1) || s === 'recipe') recipeView(v, title, para);

    // ---------- del 3, første halvdel: risikoanalyse med PRAM ----------
    if (s === 'areas' || s === 'likely' || s === 'impact' || s === 'rpn' || s === 'effort' || s === 'cover3') pramStep(s, v, title, para);

    // ---------- del 3, anden halvdel: PCT level styret af risikoanalysen ----------
    if (s === 'mix' || s === 'cover4' || s === 'mixbuild' || s === 'bug4') mixStep(s, v, title, para);

    return v;
  }

  // Introens sider. Teksterne afhænger af delen.
  function introView(v, title, para) {
    var pg = INTRO_PAGES[st.ip];
    if (pg === 'welcome') {
      title('Velkommen til del ' + PART + ': ' + CONF.name);
      if (PART === 1) {
        para('Procescyklustest (PCT) er en systematisk måde at finde testscenarier i en arbejdsgang, der er tegnet som et flowchart.');
        para('Gennemgangen har tre dele, der bygger videre på hinanden. I denne første del lærer du <strong>PCT level 1</strong>, hvor hver forgrening i arbejdsgangen skal testes mindst én gang. Det tager cirka ' + CONF.minutes + '.');
        para('Bagefter kan du bruge samme fremgangsmåde på en arbejdsgang fra din egen hverdag. Værktøjet her lærer dig teknikken; det analyserer ikke dit eget diagram.');
      } else if (PART === 2) {
        para('I denne del lærer du <strong>PCT level 2</strong>. Her er det ikke nok at teste hver forgrening for sig: hver forgrening ind i en beslutning skal testes sammen med hver forgrening ud af den. Så finder du defekter, der afhænger af, hvor sagen kom fra.');
        para('Du bruger samme case og samme arbejdsgang som i del 1. Arbejdsgangen er allerede forberedt, så du går direkte til det, der er nyt på level 2. Det tager ' + CONF.minutes + '.');
      } else {
        para('I denne sidste del samler du det hele. Først laver du en produktrisikoanalyse med <strong>PRAM</strong> (Pragmatic Risk Analysis and Management). En produktrisiko er noget, der kan gå galt i det system, der testes, så det rammer brugerne eller organisationen.');
        para('Derefter bruger du risikoanalysen til at vælge <strong>PCT level 1</strong> eller <strong>PCT level 2</strong> for hver beslutning i arbejdsgangen og bygger testscenarierne til dit valg. Så ligger den dybe test dér, hvor risikoen er størst, og resten testes lettere.');
        para('Det er en god idé at have lavet del 1 og 2 først. Det tager cirka ' + CONF.minutes + '.');
      }
      if (INTRO_IMG.welcome) v.fig = imgFig(INTRO_IMG.welcome);
      v.caption = 'Eksempel: arbejdsgangen fra casen.';
    }
    if (pg === 'case') {
      title('Casen: STYR (tænkt eksempel)');
      para('STYR, Styrelsen for Tilskud og Ydelser for Rekreation, uddeler EU-støtte til firmaer, der tilbyder rekreative aktiviteter. Ansøgningerne behandles i systemet <strong>StøtteStien</strong>.');
      para('Reglerne for tilskudsordningen er netop ændret: Ansøgninger om mere end 500.000 kr. skal nu igennem en udvidet kontrol. Derfor er ordningen sat op på en ny måde i StøtteStien, og den nye opsætning skal testes, før den tages i brug.');
      para('Du er testeren <strong>Ester</strong>. Du skal teste arbejdsgangen "Behandling af tilskudsansøgning" med den nye opsætning.');
      para('Fjordpaddel ApS, der udbyder kajakroning, har netop søgt tilskud til nye havkajakker. Ansøgningen skal behandles efter de nye regler, så den venter, til opsætningen er testet.');
      if (PART >= 3) para('Releasen skal i drift om tre uger. Ester kan ikke nå at teste alle dele af arbejdsgangen lige grundigt, så hun skal vælge, hvor indsatsen gør mest gavn.');
      v.fig = INTRO_IMG['case'] ? imgFig(INTRO_IMG['case']) : caseStrip();
    }
    if (pg === 'terms' && PART === 3) {
      title('Ordene, vi bruger');
      para('Risikoanalysen bruger fem ord. Diagrammet viser de tre dele, arbejdsgangen bliver delt i.');
      v.a.push(h('ul', { 'class': 'pct-terms' }, [
        h('li', { html: '<strong>Produktrisiko:</strong> noget, der kan gå galt i det system, der testes, og som rammer brugerne eller organisationen.' }),
        h('li', { html: '<strong>Sandsynlighed (S):</strong> hvor sandsynligt det er, at der er en defekt i en del. Vurderes fra 1 til 5.' }),
        h('li', { html: '<strong>Effekt (E):</strong> hvor slemt det er, hvis defekten slipper ud i drift. Vurderes fra 1 til 5.' }),
        h('li', { html: '<strong>Risikoprioritet (RPN):</strong> sandsynlighed gange effekt, et tal fra 1 til 25.' }),
        h('li', { html: '<strong>Risikoregister:</strong> skemaet med risiciene, sorteret med den højeste risikoprioritet øverst.' })
      ]));
      v.dia.areas = 'plain';
      v.caption = 'Arbejdsgangen delt i tre dele.';
    } else if (pg === 'terms') {
      title('Ordene, vi bruger');
      para('Gennemgangen bruger fem ord om diagrammets dele. De er skrevet ind i diagrammet.');
      v.a.push(h('ul', { 'class': 'pct-terms' }, [
        h('li', { html: '<strong>Arbejdsgang:</strong> hele diagrammet fra start til slut.' }),
        h('li', { html: '<strong>Beslutning:</strong> et sted, hvor arbejdsgangen deler sig i to udgange, fx ja og nej.' }),
        h('li', { html: '<strong>Instruktion:</strong> noget, der bliver udført, uden at arbejdsgangen deler sig.' }),
        h('li', { html: '<strong>Forgrening:</strong> en pil fra start eller en beslutning til næste beslutning eller til slut.' }),
        h('li', { html: '<strong>Testscenarie:</strong> én tur gennem arbejdsgangen fra start til slut. Den røde streg er et eksempel.' })
      ]));
      v.dia.terms = true;
      v.scen = [{ seq: [1, 3, 5], ci: 0 }];
    }
    if (pg === 'plan') {
      title('Sådan er del ' + PART + ' bygget op');
      para('Del ' + PART + ' har ' + LAST_NO + ' trin i ' + PHASES.length + ' faser. Når du går i gang, viser Processen nederst på siden, hvilket trin du er på.');
      v.a.push(h('ol', { 'class': 'pct-plan', style: '--pct-cols:' + PHASES.length }, PHASES.map(function (ph) {
        var nos = STEP_DEFS.filter(function (d) { return d.phase === ph.id; }).map(function (d) { return d.no; });
        var range = nos.length > 1 ? 'trin ' + nos[0] + '-' + nos[nos.length - 1] : 'trin ' + nos[0];
        return h('li', {}, [h('strong', { text: ph.name }), h('small', { text: range }), h('span', { text: ph.desc })]);
      })));
      v.wide = true;
    }
  }

  // Del 1 og 2: fra testscenarie til testcase.
  function testcaseView(v, title, para) {
    title('Fra testscenarie til test');
    para('Et testscenarie siger, hvilke forgreninger sagen skal følge. I en konkret test vælger du data og beskriver handlingen og det forventede resultat for hvert trin.',
      'Ét testscenarie kan give flere test med forskellige data, for eksempel 500.000 kr. og 500.001 kr., eller oplysninger, der kommer på dag 14 og dag 15.');
    para('<strong>Eksempel:</strong> Her er testscenariet <strong class="pct-hand">' + seqText(TC_SEQ) + '</strong> som konkret test. <mark class="pct-do">Klik på tabellen for at læse den i stort format.</mark>');
    if (PART === 2) v.a.push(extra('Finder testen defekten?', 'Ja. Testscenariet gennemløber kombinationen 4-7. I trin 4 er det forventede resultat, at sagen går til udvidet kontrol, men StøtteStien sender den til almindelig sagsbehandling.'));
    var tc = [
      [1, 'En ansøgning fra Fjordpaddel ApS på 450.000 kr. uden budget.', 'Indsend ansøgningen.', 'Ansøgningen er registreret, og kvitteringen er sendt.'],
      [3, 'Den registrerede ansøgning, hvor budgettet mangler.', 'StøtteStien kontrollerer, om ansøgningen er komplet.', 'Ansøgningen er ikke komplet. StøtteStien beder om supplerende oplysninger med en frist på 14 dage.'],
      [4, 'Budget, to tilbud og et nyt beløb på 620.000 kr., modtaget på dag 10.', 'Indsend de supplerende oplysninger.', 'Ansøgningen er opdateret med budget, tilbud og det nye beløb.'],
      [7, 'Det ansøgte beløb: 620.000 kr.', 'StøtteStien kontrollerer beløbet mod grænsen på 500.000 kr.', 'Sagen går til udvidet kontrol.'],
      [8, 'To tilbud på havkajakker.', 'Kontrollér, at der er vedlagt mindst to tilbud.', 'Begge tilbud er registreret, og sagen går videre til afgørelse.'],
      [10, 'Afgørelsen: tilsagn.', 'Sanne B. registrerer afgørelsen.', 'Tilsagnsbrev på 620.000 kr. er sendt, og udbetalingen er oprettet.']
    ];
    var tcTable = function () {
      return h('table', { 'class': 'pct-table pct-table-tc pct-table-stack' }, [
        h('thead', {}, [h('tr', {}, ['Trin', 'Input', 'Handling', 'Forventet resultat'].map(function (t) { return h('th', { scope: 'col', text: t }); }))]),
        h('tbody', {}, tc.map(function (r, i) {
          return h('tr', {}, [
            h('th', { scope: 'row' }, [h('span', { 'class': 'pct-stack-l', text: 'Trin ' }), String(i + 1), h('small', { text: 'forgrening ' + r[0] })]),
            h('td', { 'data-l': 'Input', text: r[1] }), h('td', { 'data-l': 'Handling', text: r[2] }), h('td', { 'data-l': 'Forventet resultat', text: r[3] })
          ]);
        }))
      ]);
    };
    var openTc = function () {
      openOver([
        h('h2', {}, ['Test for testscenariet ', h('span', { 'class': 'pct-hand', text: seqText(TC_SEQ) })]),
        h('div', { 'class': 'pct-tablewrap' }, [tcTable()])
      ], 'Testen i stort format');
    };
    v.a.push(h('div', {
      'class': 'pct-tablewrap pct-tc-mini', role: 'button', tabindex: '0', 'data-k': 'tc-mini', 'aria-label': 'Åbn testen i stort format',
      onclick: openTc,
      onkeydown: function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openTc(); } }
    }, [tcTable()]));
    v.scen = [{ seq: TC_SEQ, ci: 0 }];
    v.caption = 'Testscenariet ' + seqText(TC_SEQ) + '.';
  }

  // Sidste side i hver del: opskriften og vejen videre til næste del.
  function recipeView(v, title, para) {
    title(RECIPE_TITLE);
    para('Sådan kan du bruge teknikken på en arbejdsgang fra din egen hverdag. Klik på opskriften for at læse den i stort format og udskrive den.');
    var openRecipe = function () { openOver([recipeDoc(true)], RECIPE_TITLE + ' i stort format'); };
    var doc = recipeDoc(false);
    doc.setAttribute('role', 'button');
    doc.setAttribute('tabindex', '0');
    doc.setAttribute('data-k', 'recipe-doc');
    doc.setAttribute('aria-label', 'Åbn ' + RECIPE_TITLE.toLowerCase() + ' i stort format');
    doc.addEventListener('click', openRecipe);
    doc.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openRecipe(); } });
    v.a.push(doc);
    // Hver del slutter med Afslut i bundlinjen, som fører tilbage til oversigten (se finishPart).
    v.a.push(h('div', { 'class': 'pct-nextpart' }, [
      h('p', { html: 'Du er nu færdig med denne del. Tryk på <strong>Afslut</strong> for at komme tilbage til oversigten over testteknikkerne.' })
    ]));
    v.wide = true;
  }

  // Del 2: en defekt, som kun level 2 finder.
  function bugStep2(v, title, para) {
    var r1 = reqUniform(1);
    var r2 = reqUniform(2);
    var l2 = st.sc.l2.map(function (s) { return s.p; });
    var hit = -1;
    l2.forEach(function (s, i) { if (hit < 0 && covers(s, BUG)) hit = i; });
    var covList = FACIT_L1.map(function (s, i) { return { seq: s, ci: i }; });
    var cov = coverage(r2, covList);
    title('En defekt i releasen');
    para('Der er en defekt i koden bag beslutning C: Hæver ansøgeren beløbet til over 500.000 kr. i de supplerende oplysninger, slipper sagen uden om den udvidede kontrol.', 'Uffe, systemudvikler hos IGC, har ændret koden bag beslutning C i StøtteStien. Undervejs har han begået en fejl, og den har efterladt en defekt i koden: StøtteStien regner stadig med det oprindelige beløb.');
    v.a.push(h('div', { 'class': 'pct-card pct-story' }, [
      h('p', { html: 'Defekten giver kun en afvigelse, når sagen kommer ind ad <strong>forgrening 4</strong> og skal ud ad <strong>forgrening 7</strong>.' }),
      h('p', { html: '<mark class="pct-do">Ville de fire level 1-testscenarier fra trin ' + stepDef('cover2').no + ' have fundet defekten?</mark> De er tegnet i diagrammet.' }),
      quiz('bug', [
        { t: 'Ja', ok: false, fb: 'Nej, desværre. Testscenarierne bruger både forgrening 4 og forgrening 7, men aldrig i samme testscenarie. Level 1 kræver det ikke.' },
        { t: 'Nej', ok: true, fb: 'Rigtigt. Testscenarierne bruger både forgrening 4 og forgrening 7, men aldrig i samme testscenarie. Level 1 kræver det ikke.' }
      ]),
      fbNode()
    ]));
    if (st.bug) {
      v.a.push(point('Level 2 kræver kombinationen 4-7 og finder defekten. Level 2 koster flere testscenarier (' + minCover(r2).length + ' mod ' + minCover(r1).length + ') og finder defekter, der afhænger af, hvor sagen kom fra. Forskellen opstår, hvor flere forgreninger løber sammen; ved A, B og D er der kun én forgrening ind, så dér kræver de to levels det samme.'));
      if (hit >= 0) para('Dine egne level 2-testscenarier finder defekten: testscenarie ' + (hit + 1) + ', <strong class="pct-hand">' + seqText(l2[hit]) + '</strong>, kommer ind ad forgrening 4 og fortsætter ud ad forgrening 7.');
      v.a.push(extra('Sammenlign PCT level 1 og PCT level 2', levelTable().outerHTML));
    }
    v.b.push(h('h3', { text: 'Kombinationerne, som level 1-testscenarierne rammer' }));
    v.b.push(reqTable(r2, cov, { io: true, label: 'Kombinationer', miss: true }));
    v.b.push(h('p', { 'class': 'pct-muted pct-small', text: 'Kombinationer med stiplet kant bliver aldrig testet af level 1-testscenarierne i diagrammet.' }));
    v.scen = covList;
    v.caption = 'Fire testscenarier, der giver 100 % dækning på PCT level 1.';
  }

  // Sammenligning af de to levels: krav, dækningselementer og mindste antal testscenarier.
  function levelTable() {
    var r1 = reqUniform(1);
    var r2 = reqUniform(2);
    return h('div', { 'class': 'pct-tablewrap' }, [h('table', { 'class': 'pct-table' }, [
      h('thead', {}, [h('tr', {}, [h('th', { scope: 'col', text: '' }), h('th', { scope: 'col', text: 'Krav til 100 % dækning' }), h('th', { scope: 'col', text: 'Dækningselementer' }), h('th', { scope: 'col', text: 'Mindst' })])]),
      h('tbody', {}, [
        h('tr', {}, [h('th', { scope: 'row', text: 'PCT level 1' }), h('td', { text: 'Hver forgrening gennemløbes mindst én gang' }), h('td', { text: r1.length + ' forgreninger' }), h('td', { text: minCover(r1).length + ' testscenarier' })]),
        h('tr', {}, [h('th', { scope: 'row', text: 'PCT level 2' }), h('td', { text: 'Hver kombination af en forgrening ind og en forgrening ud gennemløbes mindst én gang' }), h('td', { text: r2.length + ' kombinationer' }), h('td', { text: minCover(r2).length + ' testscenarier' })])
      ])
    ])]);
  }

  // Del 3: vurdering af sandsynlighed (dim 's') eller effekt (dim 'e') for hver del.
  // Efter "Sammenlign med teamet" får teamets tal en blå ring, og begrundelserne ligger bag en knap.
  function scaleBlock(v, dim, doneKey) {
    var vals = st.pram[dim];
    var done = st.pram[doneKey];
    var word = dim === 's' ? 'Sandsynlighed' : 'Effekt';
    AREAS.forEach(function (a) {
      var team = a[dim];
      var mine = vals[a.id];
      var mark = null;
      if (done) {
        var same = mine === team;
        var near = Math.abs(mine - team) <= 1;
        mark = h('span', { 'class': 'pct-mark pct-mark-' + (same ? 'ok' : near ? 'near' : 'no'), role: 'img', 'aria-label': same ? 'samme som teamet' : near ? 'tæt på teamet' : 'langt fra teamet', text: same ? '✓' : near ? '≈' : '!' });
      }
      v.a.push(h('div', { 'class': 'pct-level pct-scale', role: 'group', 'aria-label': word + ' for ' + a.name }, [
        h('span', { 'class': 'pct-level-name' }, [h('strong', { text: a.name }), h('small', { text: 'Beslutning ' + a.dec })]),
        h('span', { 'class': 'pct-scale-right' }, [
          h('span', { 'class': 'pct-seg' }, [1, 2, 3, 4, 5].map(function (n) {
            return h('button', {
              type: 'button', 'class': 'pct-segbtn' + (done && n === team ? ' is-team' : ''), 'data-k': 'sc-' + dim + a.id + n, 'aria-pressed': String(mine === n),
              'aria-label': word + ' ' + n + (done && n === team ? ' (teamets vurdering)' : ''),
              onclick: function () { vals[a.id] = n; msg = null; save(); render(); }
            }, [String(n)]);
          })),
          mark
        ])
      ]));
    });
    var all = AREAS.every(function (a) { return vals[a.id]; });
    if (!done) {
      v.a.push(h('div', { 'class': 'pct-row' }, [btn('Sammenlign med teamet', function () {
        st.pram[doneKey] = true;
        var same = AREAS.filter(function (a) { return vals[a.id] === a[dim]; }).length;
        var near = AREAS.filter(function (a) { return Math.abs(vals[a.id] - a[dim]) <= 1; }).length;
        var tail = ' Teamets tal har en blå ring, og dem bruger gennemgangen herfra.';
        if (same === AREAS.length) say('Du vurderede som teamet på alle tre dele.' + tail, 'ok');
        else if (near === AREAS.length) say('Du ligger tæt på teamet. Det er normalt, at vurderingerne er lidt forskellige.' + tail, 'ok');
        else say('Du er uenig med teamet om mindst én del. I PRAM er det netop uenighederne, der skal drøftes.' + tail, 'info');
        save(); render();
      }, { k: 'cmp-' + dim, disabled: !all, title: all ? null : 'Vælg først en værdi for alle tre dele' })]));
    }
    v.a.push(fbNode());
    if (done) {
      v.a.push(extra('Teamets begrundelser', AREAS.map(function (a) {
        return '<strong>' + a.name + ': ' + a[dim] + '.</strong> ' + a[dim + 'T'];
      }).join('<br>')));
    }
  }

  // Delene i en bestemt rækkefølge (til svarmuligheder).
  function areasIn(ids) { return ids.map(function (id) { return AREAS.filter(function (a) { return a.id === id; })[0]; }); }

  function pramStep(s, v, title, para) {
    v.dia.areas = 'plain';

    // Trin 1, side 1: delene og deres risici.
    if (s === 'areas' && st.ip === 0) {
      title('Del arbejdsgangen op');
      para('PRAM begynder med at dele det, der skal testes, op i dele og skrive, hvad der kan gå galt i hver del.', 'Testmanager Teresa M. holder en kort workshop med produktejer Pia O., udvikler Uffe og testeren Ester. De deler arbejdsgangen i tre dele efter beslutningerne og skriver for hver del, hvad der kan gå galt for brugerne eller STYR.');
      v.a.push(h('ul', { 'class': 'pct-terms pct-arealist' }, AREAS.map(function (a) {
        return h('li', {}, [h('strong', { text: a.name }), h('small', { text: ' · beslutning ' + a.dec }), h('br'), a.risk]);
      })));
      v.caption = 'Arbejdsgangen delt i tre dele.';
    }

    // Trin 1, side 2: hvor rammer den nye regel?
    if (s === 'areas' && st.ip === 1) {
      title('Hvor rammer den nye regel?');
      para('<mark class="pct-do">Hvilken del er berørt af den nye regel om ansøgninger over 500.000 kr.?</mark>');
      // Rækkefølgen er valgt, så det rigtige svar ikke altid står i midten.
      v.a.push(quiz('area', areasIn(['CD', 'AB', 'E']).map(function (a) {
        return a.id === 'CD'
          ? { t: a.name, ok: true, fb: 'Rigtigt. Den nye regel handler om beløbsgrænsen i beslutning C og den udvidede kontrol bagefter.' }
          : { t: a.name, ok: false, fb: 'Nej. Den nye regel handler om ansøgninger over 500.000 kr. Se, hvor beløbet bliver kontrolleret i diagrammet.' };
      })));
      v.a.push(fbNode());
      if (st.pram.area === 'ok') v.a.push(point('En produktrisiko beskrives som det, der kan gå galt for brugerne eller organisationen, ikke som en teknisk detalje. Så kan produktejeren være med til at vurdere den. Nye regler og ændret kode er gode steder at lede efter risici.'));
      v.caption = 'Arbejdsgangen delt i tre dele.';
    }

    if (s === 'likely') {
      title('Vurdér sandsynligheden');
      para('Hvor sandsynligt er det, at der er en defekt i delen? <mark class="pct-do">Vælg fra 1 (meget usandsynligt) til 5 (meget sandsynligt) for hver del.</mark>',
        'Sandsynligheden (S) vurderes af dem, der kender systemet, fx udviklerne. Typiske tegn på høj sandsynlighed er ny eller ændret kode, kompleks logik, nye regler, tidspres og mange afhængigheder. Kode, der har kørt uændret længe, har lavere sandsynlighed.');
      v.a.push(h('details', { 'class': 'pct-details' }, [h('summary', { text: 'Læs, hvad Uffe, systemudvikler hos IGC, siger' }), h('p', { text: '"Koden bag beslutning C, kontrollen af beløbsgrænsen, er skrevet om i denne release, fordi reglen er ny. Koden bag A og B har jeg ikke ændret i flere år. Afgørelsen i E træffer sagsbehandleren; systemet registrerer den bare og sender brevet."' })]));
      scaleBlock(v, 's', 'sDone');
    }

    if (s === 'impact') {
      title('Vurdér effekten');
      para('Hvor slemt er det, hvis defekten slipper ud i drift? <mark class="pct-do">Vælg fra 1 (ubetydelig) til 5 (alvorlig) for hver del.</mark>',
        'Effekten (E) vurderes af dem, der kender forretningen, fx produktejeren. Typiske tegn på høj effekt er økonomisk tab, brud på regler, mange berørte brugere og tab af omdømme. En afvigelse, der hurtigt kan rettes, har lavere effekt.');
      v.a.push(h('details', { 'class': 'pct-details' }, [h('summary', { text: 'Læs, hvad Pia O., produktejer i STYR, siger' }), h('p', { text: '"Hvis en stor ansøgning slipper igennem uden udvidet kontrol, risikerer vi, at EU kræver pengene tilbage. Afviser vi en ansøger forkert, får vi en klage. Et brev med en forkert formulering kan vi rette dagen efter."' })]));
      scaleBlock(v, 'e', 'eDone');
    }

    // Trin 4, side 1: udregningen.
    if (s === 'rpn' && st.ip === 0) {
      title('Beregn risikoprioriteten');
      para('Risikoprioriteten (RPN) er sandsynlighed gange effekt (S x E), et tal fra 1 til 25.');
      para('Beløbsgrænsen har S = 4 og E = 5. <mark class="pct-do">Hvad er risikoprioriteten?</mark>');
      v.a.push(quiz('rpn', [
        { t: '9', ok: false, fb: '9 er S plus E. Risikoprioriteten er S gange E.' },
        { t: '20', ok: true, fb: 'Rigtigt: 4 x 5 = 20. På næste side ser du alle tre dele i risikoregistret.' },
        { t: '25', ok: false, fb: '25 er det højeste mulige, 5 x 5. Her er det 4 x 5.' }
      ]));
      v.a.push(fbNode());
    }

    // Trin 4, side 2: risikoregistret.
    if (s === 'rpn' && st.ip === 1) {
      title('Risikoregistret');
      para('Her er teamets vurderinger samlet i risikoregistret. Den højeste risikoprioritet står øverst.');
      v.a.push(riskTable());
      v.a.push(point('Registret sorteres med den højeste risikoprioritet øverst. Det er den rækkefølge, testen skal prioriteres i.'));
      v.dia.areas = 'risk';
      v.caption = 'Delene farvet efter risikoklasse.';
    }

    // Trin 4, side 3: risikomatricen.
    if (s === 'rpn' && st.ip === 2) {
      title('Risikomatricen');
      para('Risikomatricen viser de samme tal som et billede: effekten lodret og sandsynligheden vandret. Jo længere op mod højre, jo højere risiko.');
      v.a.push(riskMatrix());
      v.a.push(point('To risici kan få samme risikoprioritet af forskellige grunde, fx S 2 x E 5 og S 5 x E 2. I registret står de lige højt; i matricen kan du se, om risikoen skyldes, at en defekt er sandsynlig, eller at afvigelsen i drift vil få en alvorlig effekt.'));
      v.dia.areas = 'risk';
      v.caption = 'Delene farvet efter risikoklasse.';
    }

    // Trin 5, side 1: risikoklasser, testindsats og PCT level.
    if (s === 'effort' && st.ip === 0) {
      title('Fra risikoprioritet til PCT level');
      para('Risikoprioriteten styrer testen: hvad der testes først, og hvor grundigt. Hver risikoklasse får sin testindsats. Med PCT er det valget af level, der gør testen grundigere. Skemaet viser et <strong>eksempel</strong> på, hvordan testteknikken kan vælges efter risikoklassen.', 'Ester når ikke PCT level 2 på hele arbejdsgangen inden releasen. Testmanager Teresa M. foreslår, at hun lader risikoanalysen afgøre, hvor dybt hver del skal testes.');
      var effort = {
        high: 'Testes først og grundigst, med en dybere testteknik og flere testdata.',
        mid: 'Testes grundigt nok til, at de vigtige forløb er dækket.',
        low: 'Testes let og sidst, eller risikoen accepteres.'
      };
      var pctLevel = {
        high: 'PCT level 2',
        mid: 'PCT level 1',
        low: 'PCT level 1, hvis der er tid'
      };
      v.a.push(h('div', { 'class': 'pct-tablewrap' }, [h('table', { 'class': 'pct-table pct-table-stack' }, [
        h('thead', {}, [h('tr', {}, ['Risikoklasse', 'Testindsats', 'Med PCT (eksempel)', 'I casen'].map(function (t) { return h('th', { scope: 'col', text: t }); }))]),
        h('tbody', {}, ['high', 'mid', 'low'].map(function (k) {
          var here = AREAS.filter(function (a) { return riskClass(a.rpn) === k; });
          return h('tr', {}, [
            h('th', { scope: 'row' }, [h('span', { 'class': 'pct-risk pct-risk-' + k, text: RISK_CLASS[k].name }), h('small', { text: 'RPN ' + RISK_CLASS[k].range })]),
            h('td', { 'data-l': 'Testindsats', text: effort[k] }),
            h('td', { 'data-l': 'Med PCT (eksempel)' }, [h('strong', { text: pctLevel[k] })]),
            h('td', { 'data-l': 'I casen', text: here.map(function (a) { return a.short + ' (' + a.rpn + ')'; }).join(', ') || '–' })
          ]);
        }))
      ])]));
      v.a.push(point('Level behøver ikke være det samme i hele arbejdsgangen. Det kan vælges for hver beslutning: level 2, hvor risikoen er høj, og level 1 resten. Level 2 finder flere defekter, men koster flere testscenarier.'));
      v.a.push(extra('Sammenlign PCT level 1 og PCT level 2', levelTable().outerHTML));
      v.a.push(extra('Et eksempel, ikke en regel', 'Fordelingen er et eksempel. I et rigtigt projekt aftaler I selv, hvilke testteknikker hver risikoklasse skal have. Pointen er, at grundigheden følger risikoen. Samme idé kan bruges ved andre testteknikker, fx kun EP ved lav risiko, EP + 2-værdi BVA ved middel og EP + 3-værdi BVA ved høj.'));
      v.dia.areas = 'risk';
      v.caption = 'Delene farvet efter risikoklasse.';
    }

    // Trin 5, side 2: hvad testes først?
    if (s === 'effort' && st.ip === 1) {
      title('Hvad testes først?');
      para('Ester når ikke at teste alt lige grundigt. <mark class="pct-do">Hvilken del skal hun teste først?</mark>');
      v.a.push(quiz('first', areasIn(['AB', 'E', 'CD']).map(function (a) {
        return a.id === 'CD'
          ? { t: a.name, ok: true, fb: 'Rigtigt. Beløbsgrænsen har den højeste risikoprioritet, 20. Den testes først og grundigst.' }
          : { t: a.name, ok: false, fb: a.name + ' har risikoprioritet ' + a.rpn + '. Se efter den del, der har den højeste.' };
      })));
      v.a.push(fbNode());
      if (st.pram.first === 'ok') v.a.push(point('Når den del med den højeste risikoprioritet testes først, er den vigtigste test lavet, hvis tiden slipper op. I de næste trin vælger du PCT level for hver beslutning og bygger testscenarierne til dit valg.'));
      v.dia.areas = 'risk';
      v.caption = 'Delene farvet efter risikoklasse.';
    }

    if (s === 'cover3') {
      title('Dækning af risici');
      para('Også i risikobaseret test kan dækningen måles. Her er det risici, der skal dækkes.', 'Dækningen regnes som dækkede risici delt med alle risici i registret, gange 100 %.');
      v.a.push(coverCard([
        ['Dækningselement', 'En risiko i risikoregistret.'],
        ['Antal', AREAS.length + ' risici, én for hver del af arbejdsgangen.'],
        ['100 % risikodækning', 'Hver risiko er dækket af mindst én gennemført test med den testindsats, risikoklassen kræver. For beløbsgrænsen betyder det fx 100 % dækning på PCT level 2 ved beslutning C.']
      ]));
      para('Forestil dig, at tiden slap op, og at Ester kun nåede at teste komplethed og frist og afgørelsen, men ikke beløbsgrænsen. <mark class="pct-do">Hvad er risikodækningen så?</mark>');
      v.a.push(quiz('cov', [
        { t: '67 %', ok: true, fb: 'Rigtigt: 2 af 3 risici er dækket, altså 67 %.' },
        { t: '33 %', ok: false, fb: '33 % er den del, der mangler. Ester har dækket to af de tre risici.' },
        { t: '100 %', ok: false, fb: 'Nej. Beløbsgrænsen er ikke testet endnu, så én af de tre risici er ikke dækket.' }
      ]));
      v.a.push(fbNode());
      if (st.pram.cov === 'ok') v.a.push(point('67 % lyder af meget, men den risiko, der mangler, er den med den højeste risikoprioritet. Rapportér derfor altid, hvilke risici der ikke er dækket. Det er også derfor, den højeste risiko skal testes først.'));
      v.dia.areas = 'risk';
      v.caption = 'Delene farvet efter risikoklasse.';
    }
  }

  // Del 3, anden halvdel: risikoanalysen vælger level for hver beslutning.
  function mixStep(s, v, title, para) {
    var levels = levelsOf();
    var chosen = !!(st.mix.C && st.mix.E);

    if (s === 'mix') {
      v.dia.areas = 'risk';
      title('Vælg level for hver beslutning');
      para('Arbejdsgangen er nu forberedt som i del 1 og 2: beslutningerne har bogstaver, og forgreningerne har numre. Delene fra risikoanalysen er tegnet ind i deres risikoklasses farve.');
      para('<mark class="pct-do">Brug risikoklasserne, og vælg level</mark> for beslutning C og E.');
      var chooser = function (dec, label) {
        return h('div', { 'class': 'pct-level', role: 'group', 'aria-label': 'Level for ' + dec }, [
          h('span', { 'class': 'pct-level-name' }, [h('strong', { text: dec }), ' ' + label]),
          h('span', { 'class': 'pct-seg' }, [1, 2].map(function (lv) {
            return h('button', {
              type: 'button', 'class': 'pct-segbtn', 'data-k': 'mix-' + dec + lv, 'aria-pressed': String(st.mix[dec] === lv),
              onclick: function () { st.mix[dec] = lv; build.mixChecked = false; msg = null; save(); render(); }
            }, ['Level ' + lv]);
          }))
        ]);
      };
      v.a.push(chooser('C', 'Beløbsgrænsen (RPN 20)'));
      v.a.push(chooser('E', 'Afgørelsen (RPN 6)'));
      v.a.push(h('p', { 'class': 'pct-muted pct-small', text: 'A, B og D har kun én forgrening ind, så level 1 og level 2 kræver det samme dér.' }));
      v.a.push(fbNode());
      v.a.push(h('div', { 'class': 'pct-row' }, [
        btn('Tjek mit resultat', function () { build.mixChecked = true; render(); }, { k: 'mix-check', disabled: !chosen }),
        btn('Vis løsningen', function () {
          st.mix.C = 2; st.mix.E = 1; build.mixChecked = true;
          say('Løsningen følger risikovurderingen.', 'info'); save(); render();
        }, { kind: 'ghost', k: 'mix-solve' })
      ]));
      if (!chosen || !build.mixChecked) return;
      var min = minCover(reqMixed(levels)).length;
      var full = minCover(reqUniform(2)).length;
      var best = minCover(reqMixed({ A: 1, B: 1, C: 2, D: 1, E: 1 })).length;
      var advice;
      var grade = levels.C === 2 ? (levels.E === 1 ? 'good' : 'ok') : 'bad';
      var gradeText = { good: 'Godt valg', ok: 'Sikkert, men dyrt', bad: 'Ikke så godt' }[grade];
      if (levels.C === 2 && levels.E === 1) advice = 'Det følger risikoanalysen: den dybeste test ligger, hvor risikoprioriteten er højest. Du klarer dig med ' + min + ' testscenarier i stedet for ' + full + '.';
      else if (levels.C === 1 && levels.E === 1) advice = 'Det er billigst, men den del, der har højest risikoprioritet, får samme lette dækning som resten.';
      else if (levels.C === 1 && levels.E === 2) advice = 'Her ligger den dybe test på afgørelsen, hvor risikoprioriteten er lav, mens beløbsgrænsen med den højeste risikoprioritet kun får level 1. Du bruger flest testscenarier dér, hvor de gør mindst gavn.';
      else advice = 'Det er level 2 overalt. Det er grundigt, men du bruger ' + (full - best) + ' testscenarier ekstra på en del med lav risikoprioritet.';
      v.a.push(h('div', { 'class': 'pct-card pct-card-' + grade }, [
        h('p', {}, [h('strong', { text: gradeText + '. ' }), 'Dit valg kræver mindst ', h('strong', { text: min + ' testscenarier' }), '.']),
        h('p', { text: advice })
      ]));
    }

    if (s === 'cover4') {
      var rm = reqMixed(levels);
      title('Dækning med level pr. beslutning');
      para('Når level vælges for hver beslutning, er der to slags dækningselementer i samme arbejdsgang.');
      v.a.push(coverCard([
        ['Dækningselementer', 'Ved en beslutning på level 1: hver forgrening ud af den (hver pil ud). Ved en beslutning på level 2: hver kombination af en forgrening ind og en forgrening ud (en pil ind og en pil ud). Forgrening 1 fra start er altid med.'],
        [chosen ? 'Dit valg' : 'Forvalg ved manglende svar', 'C på level ' + levels.C + ' og E på level ' + levels.E + ' giver ' + rm.length + ' dækningselementer. Til sammenligning har PCT level 1 overalt ' + reqUniform(1).length + ', og PCT level 2 overalt har ' + reqUniform(2).length + '.'],
        ['100 % dækning', 'Alle ' + rm.length + ' dækningselementer er gennemløbet af mindst ét testscenarie.']
      ]));
      v.a.push(extra('I testrapporten', 'Opgør dækningen for hver beslutning med det level, den har fået. Så kan læseren se, at den dybe test er lavet dér, hvor risikoen er størst.'));
      v.a.push(point('Et dækningstal siger kun noget, når man ved, hvad det er målt på. 100 % dækning med level 1 på beløbsgrænsen er mindre værd end 100 % med level 2 dér.'));
      v.b.push(h('h3', { text: 'Dækningselementerne til dit valg' }));
      v.b.push(reqTable(rm, null, { io: true, label: 'Dækningselementer', levels: levels }));
    }

    if (s === 'mixbuild') {
      var reqs = reqMixed(levels);
      title('Byg testscenarierne til dit valg');
      para((chosen ? 'Dit valg: ' : 'Du har ikke valgt level for både C og E, så her bruges valget fra risikovurderingen: ') + '<strong>C på level ' + levels.C + '</strong> og <strong>E på level ' + levels.E + '</strong>. Det kræver mindst ' + minCover(reqs).length + ' testscenarier at nå 100 % dækning.');
      var bm = builder('mix', reqs, {
        tableTitle: 'Byggeklodser til dit valg',
        table: { io: true, label: 'Byggeklodser', levels: levels },
        unit: 'dækningselementer',
        // Kræver valget ikke 4-7, viser "Vis en løsning" testscenarier uden 4-7, så defekten ikke findes af held.
        avoid: levels.C === 1 ? BUG : null
      });
      v.b = bm.nodes;
      v.scen = bm.scen;
      v.build = true;
    }

    if (s === 'bug4') {
      var built = st.sc.mix.map(function (x) { return x.p; });
      var complete = built.length > 0 && allCovered(reqMixed(levels), built);
      var hit = -1;
      built.forEach(function (x, i) { if (hit < 0 && covers(x, BUG)) hit = i; });
      title('En defekt i releasen');
      para('Der er en defekt i koden bag beslutning C: Hæver ansøgeren beløbet til over 500.000 kr. i de supplerende oplysninger, slipper sagen uden om den udvidede kontrol.', 'Uffe, systemudvikler hos IGC, har ændret koden bag beslutning C. Undervejs har han begået en fejl, og den har efterladt en defekt i koden: StøtteStien regner stadig med det oprindelige beløb.');
      v.a.push(h('div', { 'class': 'pct-card pct-story' }, [
        h('p', { html: 'Defekten giver kun en afvigelse, når sagen kommer ind ad <strong>forgrening 4</strong> og skal ud ad <strong>forgrening 7</strong>.' }),
        !built.length ? h('p', { text: 'Du har ikke bygget testscenarier endnu. Gå tilbage til forrige trin, eller svar ud fra dit valg af level.' })
          : !complete ? h('p', { text: 'Du har ikke bygget alle testscenarierne til dit valg endnu. Svaret gælder dem, du har bygget.' }) : null,
        h('p', { html: '<mark class="pct-do">Finder dine testscenarier defekten?</mark> De er tegnet i diagrammet.' }),
        quiz('bug', [
          { t: 'Ja', ok: hit >= 0, fb: hit >= 0 ? 'Rigtigt. Testscenarie ' + (hit + 1) + ' kommer ind ad forgrening 4 og fortsætter ud ad forgrening 7.' : 'Nej. Ingen af dine testscenarier kommer ind ad forgrening 4 og fortsætter direkte ud ad forgrening 7.' },
          { t: 'Nej', ok: hit < 0, fb: hit < 0 ? 'Rigtigt. Ingen af dine testscenarier kommer ind ad forgrening 4 og fortsætter direkte ud ad forgrening 7.' : 'Jo, faktisk. Testscenarie ' + (hit + 1) + ' kommer ind ad forgrening 4 og fortsætter ud ad forgrening 7.' }
        ]),
        fbNode()
      ]));
      if (st.bug) {
        if (levels.C === 2) v.a.push(point('Med level 2 på C kræver dit valg kombinationen 4-7. Derfor finder testscenarierne defekten, uanset hvordan du bygger dem, når de giver 100 % dækning. Det er pointen med risikobaseret PCT: Den dybe test ligger dér, hvor risikoen er størst, og det var også dér, defekten var.'));
        else v.a.push(point('Med level 1 på C kræver dit valg ikke kombinationen 4-7.' + (hit >= 0 ? ' Dine testscenarier ramte den tilfældigvis, men det var held.' : ' Defekten slipper igennem til drift i den del af arbejdsgangen, der har den højeste risikoprioritet.') + ' Prøv at gå tilbage og vælge level 2 på C.'));
        if (hit >= 0) para('Testscenarie ' + (hit + 1) + ', <strong class="pct-hand">' + seqText(built[hit]) + '</strong>, kommer ind ad forgrening 4 og fortsætter ud ad forgrening 7.');
      }
      v.scen = st.sc.mix.map(function (x) { return { seq: x.p, ci: x.c }; });
      v.caption = built.length ? 'Dine testscenarier til C på level ' + levels.C + ' og E på level ' + levels.E + '.' : '';
    }
  }

  // Introens figurer: et enkelt billede i stedet for diagrammet eller tegningerne.
  function imgFig(img) {
    var pic = h('img', { 'class': 'pct-figure-img', src: img.src, alt: img.alt || '' });
    if (!img.caption) return pic;
    return h('figure', { 'class': 'pct-figure-photo' }, [pic, h('figcaption', { 'class': 'pct-figure-cap', text: img.caption })]);
  }

  // Casen: Lars' tre stregtegninger over hinanden med pile imellem.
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

  // Trin 8: opskriften på PCT som et lille dokument. I stort format får den logo og en knap til udskrift.
  var PREP_RECIPE = [
    ['Tegn arbejdsgangen', 'Få arbejdsgangen tegnet som et flowchart. Måske har du det allerede, ellers kan du få hjælp af AI til at tegne det. Er arbejdsgangen stor, så start med en del af den, helst en del, der er logisk afgrænset.'],
    ['Markér beslutningerne', 'Giv dem bogstaver. Hver beslutning har to udgange.'],
    ['Forenkl arbejdsgangen', 'Kun start, beslutninger, slut og forgreningerne imellem er tilbage.'],
    ['Nummerér forgreningerne', 'Giv hver forgrening sit eget nummer.']
  ];
  var TC_RECIPE = ['Lav test', 'Lav én eller flere test med konkrete data for hvert testscenarie.'];
  var RECIPES = {
    1: PREP_RECIPE.concat([
      ['Find dækningselementerne', 'På PCT level 1 er dækningselementerne forgreningerne. Skriv dem i et skema.'],
      ['Byg testscenarier', 'Sæt forgreningerne sammen til testscenarier fra start til slut, til alle er streget ud. Så har du 100 % dækning.'],
      TC_RECIPE
    ]),
    2: PREP_RECIPE.concat([
      ['Find dækningselementerne', 'Skriv for hver beslutning forgreningerne ind og ud i et skema. Hver forgrening ind gange hver forgrening ud er en kombination. Kombinationerne er dækningselementerne.'],
      ['Byg testscenarier', 'Sæt forgreningerne sammen til testscenarier fra start til slut, til alle kombinationer er streget ud. Så har du 100 % dækning på PCT level 2.'],
      TC_RECIPE
    ]),
    3: [
      ['Forbered arbejdsgangen', 'Tegn den som flowchart, markér beslutningerne med bogstaver, forenkl den, og nummerér forgreningerne.'],
      ['Del op', 'Del arbejdsgangen op i dele, der kan vurderes hver for sig, fx efter beslutningerne.'],
      ['Find risiciene', 'Skriv for hver del, hvad der kan gå galt for brugerne eller organisationen. Få både udviklere og forretning med.'],
      ['Vurdér sandsynlighed og effekt', 'Sandsynlighed: hvor sandsynligt er det, at der er en defekt? Effekt: hvor slemt er det, hvis defekten slipper ud i drift? Begge 1 til 5.'],
      ['Beregn risikoprioriteten', 'RPN = sandsynlighed x effekt, 1 til 25. Sortér risikoregistret med den højeste øverst.'],
      ['Vælg level for hver beslutning', 'Aftal, hvilket level hver risikoklasse får. Et eksempel: høj risiko PCT level 2, middel risiko PCT level 1, lav risiko PCT level 1, hvis der er tid, eller risikoen accepteres. Test den højeste risiko først.'],
      ['Byg testscenarier', 'Skriv dækningselementerne i et skema: forgreninger ved level 1 og kombinationer ved level 2. Sæt dem sammen til testscenarier fra start til slut, til alle er streget ud.'],
      TC_RECIPE,
      ['Følg risikodækningen', 'Rapportér dækningen for hver beslutning med det level, den har fået, og hvilke risici der ikke er dækket. Opdatér registret, når der sker ændringer.']
    ]
  };
  var RECIPE = RECIPES[PART];
  var RECIPE_TITLE = { 1: 'Opskriften på PCT level 1', 2: 'Opskriften på PCT level 2', 3: 'Opskriften på risikobaseret PCT' }[PART];
  var LOGO_SRC = 'images/Logo%20Bjorstrup%2013.png';

  function recipeDoc(big) {
    var kids = [
      h('p', { 'class': 'pct-doc-kicker', text: PART === 3 ? 'Procescyklustest (PCT) med PRAM' : 'Procescyklustest (PCT)' }),
      h('h3', { 'class': 'pct-doc-title', text: RECIPE_TITLE }),
      h('ol', { 'class': 'pct-doc-list' }, RECIPE.map(function (r, i) {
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
    d.write('<!doctype html><html lang="da"><head><meta charset="utf-8"><base href="' + location.href + '"><title>' + RECIPE_TITLE + '</title>' + links +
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
  window.pctPrintPreview = function () { return makePrintFrame(true).then(function () { return 'ok'; }); };

  // Trin 5a: ind/ud, antal og kombinationer
  function ioStep() {
    var out = [];
    var same = function (a, b) { return a.slice().sort().join() === b.slice().sort().join(); };
    function picker(dec, side) {
      var chosen = st.io[dec][side];
      var expected = side === 'i' ? insOf(dec) : outsOf(dec);
      return h('span', { 'class': 'pct-pick', role: 'group', 'aria-label': 'Forgreninger ' + (side === 'i' ? 'ind i ' : 'ud af ') + dec }, PATHS.map(function (p) {
        var on = chosen.indexOf(p.id) >= 0;
        var wrong = build.ioChecked && !build.ioPending?.[dec + side] && on && !expected.includes(p.id);
        return h('button', {
          type: 'button', 'class': 'pct-pickbtn' + (wrong ? ' pct-answer-wrong' : ''), 'data-k': 'io-' + dec + side + p.id, 'aria-pressed': String(on),
          onclick: function () {
            var i = chosen.indexOf(p.id);
            if (i >= 0) chosen.splice(i, 1); else chosen.push(p.id); build.ioPending = build.ioPending || {}; build.ioPending[dec + side] = true;
            msg = null; save(); render();
          }
        }, [String(p.id)]);
      }));
    }
    var showCombos = st.ioOk && st.cntOk;
    var total = 0;
    var parts = [];
    var head = [h('th', { scope: 'col', text: 'Beslutning' }), h('th', { scope: 'col', text: 'Ind' }), h('th', { scope: 'col', text: 'Ud' })];
    if (showCombos) { head.push(h('th', { scope: 'col', text: 'Kombinationer' })); head.push(h('th', { scope: 'col', text: 'Antal' })); }
    var rows = DEC_IDS.map(function (d) {
      var edit = !st.ioOk && IO_EDIT.indexOf(d) >= 0;
      // Efter Tjek får de felter, brugeren selv har udfyldt, et grønt flueben eller et rødt kryds.
      var mk = function (side) {
        if (!build.ioChecked || build.ioPending?.[d + side] || IO_EDIT.indexOf(d) < 0) return null;
        var ok = same(st.io[d][side], side === 'i' ? insOf(d) : outsOf(d));
        return h('span', { 'class': 'pct-mark pct-mark-' + (ok ? 'ok' : 'no'), role: 'img', 'aria-label': ok ? 'rigtigt' : 'forkert', text: ok ? '✓' : '✗' });
      };
      var cells = [
        h('th', { scope: 'row', text: d }),
        h('td', {}, [edit ? picker(d, 'i') : insOf(d).join(', '), mk('i')]),
        h('td', {}, [edit ? picker(d, 'o') : outsOf(d).join(', '), mk('o')])
      ];
      var combos = [];
      insOf(d).forEach(function (i) { outsOf(d).forEach(function (o) { combos.push(i + '-' + o); }); });
      total += combos.length;
      parts.push(combos.length);
      if (showCombos) {
        cells.push(h('td', {}, [h('span', { 'class': 'pct-chips' }, combos.map(function (c) { return h('span', { 'class': 'pct-chip', text: c }); }))]));
        cells.push(h('td', { text: String(combos.length) }));
      }
      return h('tr', {}, cells);
    });
    out.push(h('h3', { text: 'Skemaet' }));
    out.push(h('div', { 'class': 'pct-tablewrap' }, [h('table', { 'class': 'pct-table pct-table-io' }, [h('thead', {}, [h('tr', {}, head)]), h('tbody', {}, rows)])]));
    // Tilbagemeldingen på skemaet står lige under skemaet. Tilbagemeldingen på antallet står ved svarknapperne.
    var cntMsg = !!(msg && msg.at === 'cnt');
    if (!cntMsg) out.push(fbNode());

    if (!st.ioOk) {
      out.push(h('p', { html: 'A, B og D er allerede udfyldt. <mark class="pct-do">Markér de forgreninger, du mener går ind i og ud af C og E.</mark> Se diagrammet.' }));
      out.push(h('div', { 'class': 'pct-row' }, [
        btn('Tjek mit resultat', function () {
          build.ioChecked = true; build.ioPending = {};
          var wrong = IO_EDIT.filter(function (d) { return !same(st.io[d].i, insOf(d)) || !same(st.io[d].o, outsOf(d)); });
          if (!wrong.length) { st.ioOk = true; say('Rigtigt. C har to forgreninger ind (2 fra A og 4 fra B), og E har tre (6 fra C samt 8 og 9 fra D).', 'ok'); }
          else say('Næsten. Se på ' + wrong.join(' og ') + ' igen. Følg pilene: en forgrening går ind i den beslutning, pilen peger på, og ud af den beslutning, den starter i.', 'no');
          save(); render();
        }, { k: 'io-check' }),
        btn('Vis løsningen', function () { st.ioOk = true; build.ioChecked = false; say('Skemaet er udfyldt for dig.', 'ok'); save(); render(); }, { kind: 'ghost', k: 'io-solve' })
      ]));
    } else if (!st.cntOk) {
      out.push(h('p', { 'class': 'pct-gap', html: 'For hver beslutning parrer du hver forgrening ind med hver forgrening ud. A har én forgrening ind og to ud, altså to kombinationer: 1-2 og 1-3. <mark class="pct-do">Hvor mange kombinationer vil du gætte på, der er i alt?</mark>' }));
      // Svarmulighederne står i stigende orden; det rigtige svar er her det sidste.
      out.push(h('div', { 'class': 'pct-row' }, [DEC_IDS.length + 1, PATHS.length, total].map(function (n) {
        return btn(String(n), function () { build.countChoice = n; msg = null; render(); },
          { kind: 'ghost', k: 'cnt-' + n, pressed: build.countChoice === n, wrong: cntMsg && msg.kind === 'no' && msg.choice === n });
      }).concat(btn('Tjek mit resultat', function () {
        var n = build.countChoice;
        if (n === total) { st.cntOk = true; say('Rigtigt: ' + parts.join(' + ') + ' = ' + total + ' kombinationer.', 'ok'); }
        else say('Gang forgreninger ind med forgreninger ud for hver beslutning, og læg tallene sammen.', 'no');
        msg.at = 'cnt'; msg.choice = n;
        save(); render();
      }, { k: 'cnt-check', disabled: !build.countChoice }))));
      if (cntMsg) out.push(fbNode());
    } else {
      if (cntMsg) out.push(fbNode());
      out.push(point('Antallet af kombinationer er forgreninger ind gange forgreninger ud for hver beslutning. De ' + total + ' kombinationer er byggeklodserne på level 2. Hver af dem skal med i mindst ét testscenarie.'));
    }
    return out;
  }

  /* ------------------------------------------------------------------
     11. Tegn siden
     ------------------------------------------------------------------ */
  function render() {
    var focusKey = document.activeElement && document.activeElement.getAttribute ? document.activeElement.getAttribute('data-k') : null;
    var pages = pageCount(st.step);
    if (!(st.ip >= 0 && st.ip < pages)) st.ip = pages - 1;
    var v = stepView();

    // Trinrækken: faser med overskrift. Processen begynder efter introen.
    var cur = stepDef(st.step);
    var curPos = stepIdx(st.step);
    var stepBtn = function (d) {
      var pos = STEP_DEFS.indexOf(d);
      return h('li', {}, [h('button', {
        type: 'button', 'class': 'pct-stepbtn' + (pos < curPos ? ' is-past' : ''), 'aria-current': d === cur ? 'step' : null,
        'aria-label': 'Trin ' + d.no + ': ' + d.name, title: d.name, onclick: function () { go(d.id); }
      }, [d.no])]);
    };
    elSteps.innerHTML = '';
    PHASES.forEach(function (ph) {
      var items = STEP_DEFS.filter(function (d) { return d.phase === ph.id; });
      elSteps.appendChild(h('div', { 'class': 'pct-phase' + (cur.phase === ph.id ? ' is-now' : '') }, [
        h('span', { 'class': 'pct-phase-name', text: ph.name }), h('ol', { 'class': 'pct-phase-steps' }, items.map(stepBtn))
      ]));
    });

    // Processen ligger under scenen og vises først, når introen er slut.
    elTrack.hidden = st.step === 'intro';
    elA.innerHTML = '';
    elA.appendChild(h('p', { 'class': 'pct-kicker', text: st.step === 'intro' ? 'Intro · ' + (st.ip + 1) + ' af ' + pages : 'Trin ' + cur.no + ' af ' + LAST_NO + (pages > 1 ? ' · side ' + (st.ip + 1) + ' af ' + pages : '') }));
    v.a.forEach(function (n) { if (n) elA.appendChild(n); });
    elB.innerHTML = '';
    v.b.forEach(function (n) { if (n) elB.appendChild(n); });
    elB.hidden = !v.b.length;

    elStage.classList.toggle('is-build', !!v.build);
    elStage.classList.toggle('is-wide', !!v.wide);
    elStage.classList.toggle('is-photo', !!(v.fig && v.fig.classList.contains('pct-figure-photo')));
    elFig.innerHTML = '';
    if (v.fig) elFig.appendChild(v.fig);
    elFig.hidden = !v.fig;
    elDiagram.hidden = !!v.fig || !!v.wide;
    curPick = v.dia.pick;
    elDiagram.classList.toggle('can-zoom', !curPick);
    diagram.set(v.dia);
    diagram.scen(v.scen);
    elCaption.textContent = v.caption || '';

    // Noten under gennemgangen (oprindelse, opdigtet case, ingen data sendes) står kun på første side.
    var note = document.querySelector('.pct-source');
    if (note) note.style.display = st.step === 'intro' && st.ip === 0 ? '' : 'none';

    elNav.innerHTML = '';
    var isFirst = st.step === 'intro' && st.ip === 0;
    var introEnd = st.step === 'intro' && st.ip === pages - 1;
    var isLast = cur === STEP_DEFS[STEP_DEFS.length - 1] && st.ip === pages - 1;
    elNav.appendChild(!isFirst ? btn('Tilbage', function () { step(-1); }, { kind: 'ghost', k: 'nav-back' }) : h('span'));
    // Start helt forfra kan vælges fra alle sider. Der spørges først i en dialog på siden,
    // så et fejlklik ikke sletter det, man har bygget (browserens egen dialog kan være slået fra).
    elNav.appendChild(!isFirst ? btn('Start helt forfra', openConfirm, { kind: 'ghost', k: 'restart' }) : h('span'));
    if (isLast) {
      // Sidste side: Afslut nulstiller delen og springer til oversigten over testteknikkerne.
      elNav.appendChild(btn('Afslut', finishPart, { k: 'nav-finish' }));
    } else {
      elNav.appendChild(btn(introEnd ? 'Kom i gang' : 'Videre', function () { step(1); }, { k: 'nav-next' }));
    }

    if (focusKey) {
      var el = root.querySelector('[data-k="' + focusKey + '"]');
      // Blev der valgt i skemaet, bliver fokus i skemaet, så det foldede testscenarie ikke åbner sig af den grund.
      if ((!el || el.disabled) && /-(c\d+|undo|t?chip[\d-]+)$/.test(focusKey)) {
        el = (/chip/.test(focusKey) ? root.querySelector('.pct-table .pct-chip.is-avail') : null) || root.querySelector('.pct-choice') || root.querySelector('[data-k="nav-next"]');
      }
      if (el && !el.disabled) el.focus({ preventScroll: true });
    }
  }

  // Til afprøvning i konsollen: mindste antal testscenarier for hvert valg.
  window.pctSelfCheck = function () {
    var two = DEC_IDS.every(function (d) { return outsOf(d).length === 2; });
    return {
      del: PART + ': ' + CONF.name,
      trin: STEP_DEFS.map(function (d) { return d.no + ' ' + d.id; }).join(', '),
      ruter: ROUTES.length,
      risici: AREAS.map(function (a) { return a.id + ': S' + a.s + ' x E' + a.e + ' = ' + a.rpn + ' (' + RISK_CLASS[riskClass(a.rpn)].name + ')'; }).join(', '),
      alleBeslutningerHarToUdgange: two,
      level1: { klodser: reqUniform(1).length, mindst: minCover(reqUniform(1)).length },
      level2: { klodser: reqUniform(2).length, mindst: minCover(reqUniform(2)).length },
      level3: { klodser: reqUniform(3).length, mindst: minCover(reqUniform(3)).length },
      facitL1ok: allCovered(reqUniform(1), FACIT_L1) && !FACIT_L1.some(function (s) { return covers(s, BUG); }),
      C1E1: minCover(reqMixed({ A: 1, B: 1, C: 1, D: 1, E: 1 })).length,
      C2E1: minCover(reqMixed({ A: 1, B: 1, C: 2, D: 1, E: 1 })).length,
      C1E2: minCover(reqMixed({ A: 1, B: 1, C: 1, D: 1, E: 2 })).length,
      C2E2: minCover(reqMixed({ A: 1, B: 1, C: 2, D: 1, E: 2 })).length
    };
  };

  render();
})();
