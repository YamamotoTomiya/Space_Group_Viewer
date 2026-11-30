/* app.js — user interface: selection of the space group, panels, interaction with the 3D view */
(function () {
  'use strict';
  var D = window.SG_DATA, EXD = window.SG_EXAMPLES, T = I18N.T;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  var RANGES = [[1, 2], [3, 15], [16, 74], [75, 142], [143, 167], [168, 194], [195, 230]];
  var CATS = SG.CATS;
  var COL = { plus: '#eef1f5', minus: '#3a4250', both: '#f2b01e', arm: ['#e64980', '#37b24d', '#4c6ef5'] };

  var state = {
    n: 14, group: null, els: [], A: null, tab: 1,
    cats: { rot: true, screw: true, rotoinv: true, mirror: true, glide: true, inv: true },
    // groups with very many elements (mostly cubic) start with the "point-group-like" elements only
    catsDense: { rot: true, screw: false, rotoinv: true, mirror: true, glide: false, inv: false },
    // … and real structures in such groups start with the bare structure
    catsDenseEx: { rot: false, screw: false, rotoinv: false, mirror: false, glide: false, inv: false },
    dense: false, opacityUser: null,
    labels: true, labelsAuto: true, atoms: true, axes: true, spin: false,
    example: null, xyz: [0.14, 0.22, 0.09], wy: 0, motif: true,
    marked: -1, proj: 'c', projAuto: true, quiz: null, open: {}, selEl: -1,
    sym: null, symFocus: 0,         // parts of the symbol (notation.js); the one whose direction is shown alone (0: none)
    solo: null,                     // ids of the elements shown alone by the lesson (learn.js); [] hides all, null: off
    subView: null,                  // a subgroup whose elements the 3D view shows in place of the group's: {kind, i, e, h, els}
    sc: [1, 1, 1]                   // supercell shown in the 3D view (cells along a, b, c)
  };
  var viewer = null, cache = {}, atomInfo = { meta: [], payload: { spheres: [], sticks: [] } };

  function cats() { return !state.dense ? state.cats : state.example ? state.catsDenseEx : state.catsDense; }
  /** many overlapping planes are drawn fainter (unless the user set the slider) */
  function planeOpacity() {
    if (state.opacityUser != null) return state.opacityUser;
    var n = state.els.filter(function (e) { return e.shape === 'plane'; }).length;
    return Math.round(100 * 0.22 * Math.min(1, Math.sqrt(6 / Math.max(1, n)))) / 100;
  }
  function shownCats() { return state.quiz && !state.quiz.hint ? noCats() : cats(); }
  /** the elements in the 3D view: the group's, or those of the subgroup shown in its place */
  function shownEls() { return state.subView ? state.subView.els : state.els; }
  function getGroup(n) { return cache[n] || (cache[n] = SG.buildGroup(D.groups[n - 1])); }
  function hm(s) { return '<span class="hm">' + SG.hmHTML(s) + '</span>'; }
  function formulaHTML(f) { return f.replace(/(\d+)/g, '<sub>$1</sub>'); }
  function formulaText(f) { return f.replace(/\d/g, function (d) { return '₀₁₂₃₄₅₆₇₈₉'[+d]; }); }
  function examplesFor(n) { return EXD.list.filter(function (e) { return e.sg === n; }); }
  function exampleById(id) { for (var i = 0; i < EXD.list.length; i++) if (EXD.list[i].id === id) return EXD.list[i]; return null; }
  function fnum(x) { return (Math.abs(x) < 5e-4 ? 0 : x).toFixed(3).replace(/\.?0+$/, '').replace('-', '−') || '0'; }

  // ================================================================ selection
  function selectGroup(n, opts) {
    opts = opts || {};
    n = Math.max(1, Math.min(230, n | 0));
    var g = getGroup(n), changed = n !== state.n || !state.group, exChanged = (opts.example || null) !== state.example;
    state.n = n; state.group = g;
    state.example = opts.example || null;
    if (changed) { state.wy = 0; state.marked = -1; state.selEl = -1; state.open = {}; state.symFocus = 0; }
    if (changed || exChanged) { state.solo = null; state.subView = null; }
    if (changed || opts.example !== undefined) state.marked = -1;
    if (!opts.keepTab) state.tab = state.example && state.tab === 7 ? 7 : g.sysIndex;
    if (state.projAuto) state.proj = g.system === 'monoclinic' ? 'b' : 'c';
    state.A = state.example ? SG.cellMatrix(SG.completeCell(g, state.example.cell)) : g.A;
    state.els = SG.findElements(g);
    state.dense = state.els.length > 140;
    if (state.labelsAuto) state.labels = state.els.length <= 100;

    if (viewer) {
      viewer.stop();
      viewer.setCell(state.A, state.sc);
      viewer.setElements(state.els);
      viewer.setCats(shownCats());
      viewer.setLabels(state.labels);
      viewer.setPlaneOpacity(planeOpacity());
      if (changed || opts.resetView) viewer.setView('std', true);
    }
    hideOpMsg();
    renderTabs(); renderChips(); renderInfo(); renderSym(); renderSub(); renderStruct(); rebuildAtoms(); renderElements(); renderOps(); syncToolbar();
    if (state.subView) applySubView();       // (same group, e.g. after a change of language: keep the subgroup in view)
    $('bigNo').textContent = T('no') + ' ' + n;
    $('bigS').innerHTML = hm(g.hm);
    $('bigN').textContent = T(g.system) + (state.example ? ' · ' + state.example.name[I18N.get()] : '');
    document.documentElement.style.setProperty('--sys', 'var(--sys' + g.sysIndex + ')');
    if (!state.quiz) {
      var h = '#' + n + (state.example ? '/' + state.example.id : '');
      if (location.hash !== h) { try { history.replaceState(null, '', h); } catch (e) { location.hash = h; } }
    }
  }
  function noCats() { var o = {}; CATS.forEach(function (c) { o[c] = false; }); return o; }
  function fromHash() {
    var m = /^#?(\d+)(?:\/([\w-]+))?/.exec(location.hash || '');
    if (!m) return false;
    var n = +m[1], ex = m[2] ? exampleById(m[2]) : null;
    if (n < 1 || n > 230) return false;
    ex = ex && ex.sg === n ? ex : null;
    if (ex) state.tab = 7;
    selectGroup(n, { example: ex, keepTab: !!ex });
    return true;
  }
  /** start page: the gallery of real structures with one of them in the 3D view */
  var HOME = 'nacl';
  function goHome() {
    var ex = exampleById(HOME);
    state.tab = 7;
    selectGroup(ex.sg, { example: ex, keepTab: true, resetView: true });
  }

  // ================================================================ picker
  function renderTabs() {
    var box = $('tabs'); box.innerHTML = '';
    // the gallery of real structures is the last tab; clicking it again opens / closes the full grid
    var e = el('button', 'tab gtab' + (state.tab === 7 ? ' on' : ''),
      '<span class="tn">★ ' + T('examplesTab') + '</span><span class="tr">' + T('nStructures', { n: EXD.list.length }) +
      (state.tab === 7 ? ' <span class="chev">' + (gal.open ? '▴' : '▾') + '</span>' : '') + '</span>');
    e.style.setProperty('--sys', 'var(--accent)');
    e.setAttribute('role', 'tab');
    if (state.tab === 7) { e.title = T(gal.open ? 'galLess' : 'galMore'); e.setAttribute('aria-expanded', gal.open ? 'true' : 'false'); }
    e.onclick = function () {
      if (state.tab === 7) gal.open = !gal.open; else state.tab = 7;
      renderTabs(); renderChips();
    };
    SG.SYSTEMS.forEach(function (s, i) {
      var b = el('button', 'tab' + (state.tab === i ? ' on' : ''),
        '<span class="tn">' + T(s) + '</span><span class="tr">No. ' + RANGES[i][0] + '–' + RANGES[i][1] + '</span>');
      b.style.setProperty('--sys', 'var(--sys' + i + ')');
      b.setAttribute('role', 'tab');
      b.onclick = function () { state.tab = i; renderTabs(); renderChips(); };
      box.appendChild(b);
    });
    box.appendChild(e);
    syncLearn();                              // the lesson belongs to the start page (the gallery tab)
    var on = box.querySelector('.tab.on');    // on narrow screens the row scrolls: keep the active tab in sight
    if (on) {
      var l = on.offsetLeft - box.offsetLeft, r = l + on.offsetWidth;
      if (r > box.scrollLeft + box.clientWidth) box.scrollLeft = r - box.clientWidth;
      else if (l < box.scrollLeft) box.scrollLeft = l;
    }
  }
  function renderChips() {
    var box = $('chips'), cls = state.tab === 7 ? (gal.open ? 'chips gal open' : 'chips gal') : 'chips';
    var relaid = box.className !== cls;       // the picker changes height between the three layouts
    while (box.firstChild) box.removeChild(box.firstChild);     // (the gallery node is kept and re-used)
    if (relaid) { box.className = cls; box.scrollTop = 0; box.scrollLeft = 0; }
    if (state.tab === 7) { renderGallery(box); if (relaid) fitCanvas(); return; }
    var r = RANGES[state.tab], cur = null, list = null;
    box.style.setProperty('--sys', 'var(--sys' + state.tab + ')');
    for (var n = r[0]; n <= r[1]; n++) {
      var g = D.groups[n - 1];
      if (g.pg !== cur) {
        cur = g.pg;
        var pb = el('div', 'pgbox'); pb.appendChild(el('span', 'pg hm', SG.hmHTML(g.pg)));
        list = el('div', 'list'); pb.appendChild(list); box.appendChild(pb);
      }
      var c = el('button', 'chip' + (n === state.n ? ' on' : ''), '<span class="num">' + n + '</span>' + hm(g.hm));
      c.dataset.n = n;
      c.onclick = (function (k) { return function () { selectGroup(k); }; })(n);
      list.appendChild(c);
    }
    var on = box.querySelector('.chip.on');
    if (on && on.scrollIntoView) {
      var top = on.offsetTop - box.offsetTop;
      if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 30) box.scrollTop = Math.max(0, top - 40);
    }
    if (relaid) fitCanvas();
  }

  // ---------------------------------------------------------------- gallery of real structures
  // One card per structure with a small 3D picture. The pictures are drawn once, a few per tick, by an
  // off-screen renderer that is thrown away afterwards; the cards themselves are built once and re-used.
  var THUMB = 72, gal = { node: null, cards: {}, heads: [], queue: null, thumbs: null, open: false };
  function buildGallery() {
    var root = el('div', 'gal-in'), cur = -1, row = null;
    EXD.list.forEach(function (ex) {
      var si = SG.systemIndex(ex.sg);
      if (si !== cur) {
        cur = si;
        var sb = el('div', 'gsys'), h = el('h3');
        sb.style.setProperty('--sys', 'var(--sys' + si + ')');
        row = el('div', 'gcards'); sb.appendChild(h); sb.appendChild(row); root.appendChild(sb);
        gal.heads.push({ h: h, sys: SG.SYSTEMS[si] });
      }
      var b = el('button', 'gcard'), cv = el('canvas'), f = el('span', 'f', formulaHTML(ex.formula)), nm = el('span', 'nm'),
          sg = el('span', 'sg', '<span class="num">' + ex.sg + '</span>' + hm(D.groups[ex.sg - 1].hm));
      b.type = 'button'; b.setAttribute('data-ex', ex.id);
      cv.width = cv.height = THUMB * 2; cv.setAttribute('aria-hidden', 'true');
      b.appendChild(cv); b.appendChild(f); b.appendChild(nm); b.appendChild(sg);
      b.onclick = function () {
        state.tab = 7; selectGroup(ex.sg, { example: ex, keepTab: true, resetView: true });
        var st = $('stage');   // with the full grid open the 3D view may be below the fold
        if (st.getBoundingClientRect().top > window.innerHeight * 0.55 && st.scrollIntoView) st.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      gal.cards[ex.id] = { btn: b, canvas: cv, nm: nm, ex: ex };
      row.appendChild(b);
    });
    gal.node = root;
  }
  function renderGallery(box) {
    if (!gal.node) buildGallery();
    var lang = I18N.get(), cur = state.example ? state.example.id : null, on = null;
    gal.heads.forEach(function (x) { x.h.textContent = T(x.sys); });
    Object.keys(gal.cards).forEach(function (id) {
      var c = gal.cards[id], g = D.groups[c.ex.sg - 1];
      c.nm.textContent = c.ex.name[lang].replace(/\s*[(（].*$/, '');    // the remark in brackets is in the tooltip
      c.btn.title = formulaText(c.ex.formula) + ' — ' + c.ex.name[lang] + ' · ' + SG.symText(g.hm) + ' (' + T('no') + ' ' + g.n + ')';
      c.btn.className = 'gcard' + (c.done ? ' ready' : '') + (id === cur ? ' on' : '');
      c.btn.setAttribute('aria-pressed', id === cur ? 'true' : 'false');
      if (id === cur) on = c.btn;
    });
    box.appendChild(gal.node);
    if (on && !gal.open) {                    // keep the selected card in sight (scrolls the strip, not the page)
      var l = on.offsetLeft - box.offsetLeft, w = on.offsetWidth;
      if (l < box.scrollLeft + 8 || l + w > box.scrollLeft + box.clientWidth - 8) box.scrollLeft = Math.max(0, l - (box.clientWidth - w) / 2);
    }
    startThumbs();
  }
  function startThumbs() {
    if (gal.queue || !viewer) return;         // already started, or no WebGL at all
    try { gal.thumbs = new SGViewer.Thumbs(THUMB * 2); } catch (err) { gal.queue = []; return; }
    gal.queue = EXD.list.slice();
    var step = function () {
      var t0 = Date.now();
      while (gal.queue.length && Date.now() - t0 < 20) {
        var ex = gal.queue.shift(), c = gal.cards[ex.id];
        try {
          var g = getGroup(ex.sg), A = SG.cellMatrix(SG.completeCell(g, ex.cell));
          gal.thumbs.draw(A, buildExample(ex, g, A), c.canvas);
          c.done = true; c.btn.classList.add('ready');
        } catch (err) { if (window.console) console.warn('thumbnail failed:', ex.id, err); }
      }
      if (gal.queue.length) setTimeout(step, 0);
      else { gal.thumbs.dispose(); gal.thumbs = null; }
    };
    setTimeout(step, 0);
  }

  // ---------------------------------------------------------------- search
  function norm(s) { return s.toLowerCase().replace(/[\s_{}^]/g, '').replace(/−/g, '-'); }
  function searchMatches(q) {
    q = norm(q); if (!q) return [];
    var exact = [], starts = [], incl = [];
    D.groups.forEach(function (g) {
      var h = norm(g.hm), f = norm(g.full), num = String(g.n);
      if (num === q || h === q) exact.push(g);
      else if (num.indexOf(q) === 0 || h.indexOf(q) === 0) starts.push(g);
      else if (h.indexOf(q) >= 0 || f.indexOf(q) >= 0 || norm(g.sch).indexOf(q) >= 0) incl.push(g);
    });
    return exact.concat(starts, incl).slice(0, 40);
  }
  function setupSearch() {
    var inp = $('search'), list = $('searchList'), res = [], cur = 0;
    function close() { list.hidden = true; }
    function render() {
      res = searchMatches(inp.value); cur = 0; list.innerHTML = '';
      if (!inp.value.trim()) { close(); return; }
      if (!res.length) list.appendChild(el('div', 'none', T('noMatch')));
      res.forEach(function (g, i) {
        var b = el('button', i === 0 ? 'cur' : '', '<span class="num">' + g.n + '</span>' + hm(g.hm) +
          '<span class="sys">' + T(SG.SYSTEMS[SG.systemIndex(g.n)]) + '</span>');
        b.onmousedown = function (e) { e.preventDefault(); choose(g.n); };
        list.appendChild(b);
      });
      list.hidden = false;
    }
    function choose(n) { inp.value = ''; close(); inp.blur(); selectGroup(n); }
    inp.addEventListener('input', render);
    inp.addEventListener('focus', render);
    inp.addEventListener('blur', function () { setTimeout(close, 120); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && res.length) { choose(res[cur].n); }
      else if (e.key === 'Escape') { inp.value = ''; close(); inp.blur(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (!res.length) return;
        cur = (cur + (e.key === 'ArrowDown' ? 1 : res.length - 1)) % res.length;
        var bs = list.querySelectorAll('button');
        for (var i = 0; i < bs.length; i++) bs[i].className = i === cur ? 'cur' : '';
        if (bs[cur].scrollIntoView) bs[cur].scrollIntoView({ block: 'nearest' });
      }
    });
  }

  // ================================================================ info panel
  function renderInfo() {
    var g = state.group, p = g.props, box = $('pInfo');
    var setting = [];
    if (g.system === 'monoclinic') setting.push(T('setB'));
    if (originChoice2(g)) setting.push(T('setO2'));
    if (g.centring === 'R') setting.push(T('setH'));
    var tags = '<span class="tag' + (p.centro ? ' yes' : '') + '">' + T(p.centro ? 'centro' : 'noncentro') + '</span>';
    if (p.sohncke) tags += '<span class="tag yes">' + T('sohncke') + '</span>';
    if (p.polar) tags += '<span class="tag yes">' + T('polar') + '</span>';
    tags += '<span class="tag' + (p.symmorphic ? ' yes' : '') + '">' + T(p.symmorphic ? 'symmorphic' : 'nonsymmorphic') + '</span>';
    if (p.enantio) tags += '<span class="tag">' + T('enantio') + ' <button data-go="' + p.enantio + '">' + hm(D.groups[p.enantio - 1].hm) + '</button></span>';
    box.innerHTML =
      '<div class="info-top"><span class="no">' + T('no') + ' ' + g.n + '</span><span class="sym">' + hm(g.hm) + '</span></div>' +
      '<dl class="kv">' +
      '<dt>' + T('fullSym') + '</dt><dd>' + hm(g.full) + '</dd>' +
      '<dt>' + T('sch') + '</dt><dd class="hm">' + SG.schHTML(g.sch) + '</dd>' +
      '<dt>' + T('pointGroup') + '</dt><dd>' + hm(g.pg) + '</dd>' +
      '<dt>' + T('system') + '</dt><dd>' + T(g.system) + '</dd>' +
      '<dt>' + T('bravais') + '</dt><dd class="hm"><i>' + p.bravais + '</i></dd>' +
      '<dt>' + T('order') + '</dt><dd>' + g.order + ' <span class="muted">' + T('perCell') + '</span></dd>' +
      '<dt>' + T('hall') + '</dt><dd class="mono">' + g.hall + '</dd>' +
      '</dl><div class="tags">' + tags + '</div>' +
      (setting.length ? '<p class="muted">' + T('setting') + ': ' + setting.join(' · ') + '</p>' : '');
    var go = box.querySelector('[data-go]');
    if (go) go.onclick = function () { selectGroup(+go.getAttribute('data-go')); };
  }

  // ================================================================ reading the symbol
  var ALL_CATS = (function () { var o = {}; CATS.forEach(function (c) { o[c] = true; }); return o; })();
  function focusedPart() { return state.symFocus > 0 && state.sym ? state.sym.parts[state.symFocus - 1] : null; }
  function renderSym() {
    var g = state.group, box = $('symBox');
    state.sym = SGN.analyse(g, state.els);
    box.innerHTML = SGN.panelHTML(state.sym, g);
    var q = box.querySelectorAll('[data-k]');
    for (var i = 0; i < q.length; i++) (function (e) {
      var k = +e.getAttribute('data-k'), p = k > 0 ? state.sym.parts[k - 1] : null;
      e.onmouseenter = function () { hoverSym(k, true); };
      e.onmouseleave = function () { hoverSym(k, false); };
      if (!p || !p.ids.length) return;
      e.classList.add('act');
      e.onclick = function () { setSymFocus(state.symFocus === k ? 0 : k); };
      e.onkeydown = function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); e.onclick(); } };
    })(q[i]);
    markSym();
    applySymFocus(false);
  }
  function hoverSym(k, on) {
    var q = $('symBox').querySelectorAll('[data-k="' + k + '"]');
    for (var i = 0; i < q.length; i++) q[i].classList.toggle('hov', on);
  }
  function markSym() {
    var q = $('symBox').querySelectorAll('[data-k]');
    for (var i = 0; i < q.length; i++) {
      var on = state.symFocus > 0 && +q[i].getAttribute('data-k') === state.symFocus;
      q[i].classList.toggle('on', on);
      if (q[i].hasAttribute('aria-pressed')) q[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  function setSymFocus(k) {
    if (state.subView) exitSubView();
    state.symFocus = k; state.solo = null;
    markSym(); applySymFocus(k > 0); syncToolbar();
  }
  /** show only the elements of the focused direction (all kinds of them), or go back to the toolbar's choice */
  function applySymFocus(turn) {
    if (!viewer) return;
    var p = focusedPart(), ids = p ? p.ids : state.solo;
    if (!ids) { viewer.setHidden(null); viewer.setCats(shownCats()); return; }
    var keep = {};
    ids.forEach(function (id) { keep[id] = true; });
    viewer.setHidden(function (e) { return !keep[e.id]; });
    viewer.setCats(ALL_CATS);
    if (turn && p && p.set) {
      // along an axis; edge-on when there are planes, so that their axes lie in the picture
      var d = SG.mvec(state.A, p.set.dirs[0]);
      if (p.plane) viewer.lookEdgeOn(d); else viewer.lookAlong(d);
    }
  }
  function clearSymFocus() {
    if (!state.symFocus && !state.solo) return;
    state.symFocus = 0; state.solo = null; markSym();
    if (viewer) viewer.setHidden(null);
  }

  // ================================================================ notation guide
  function openGuide(sec) {
    var dlg = $('guide'), body = $('guideBody');
    body.innerHTML = SGN.guideHTML(getGroup);
    var bs = body.querySelectorAll('[data-go]');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = (function (b) {
      return function () {
        dlg.close();
        if (state.quiz) endQuiz();
        selectGroup(+b.getAttribute('data-go'));
        if (window.innerWidth <= 1040) $('stage').scrollIntoView({ block: 'start' });
      };
    })(bs[i]);
    var ts = body.querySelectorAll('[data-sec]');
    for (i = 0; i < ts.length; i++) ts[i].onclick = (function (b) {
      return function () { var s = document.getElementById(b.getAttribute('data-sec')); if (s) s.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
    })(ts[i]);
    if (!dlg.open) { dlg.showModal(); body.scrollTop = 0; body.focus(); }   // keys scroll the text at once
    var s = typeof sec === 'string' && sec ? document.getElementById(sec) : null;
    if (s) s.scrollIntoView({ block: 'start' });
  }
  function setupGuide() {
    var dlg = $('guide');
    $('guideBtn').onclick = openGuide;
    $('guideBtn2').onclick = openGuide;
    $('guideClose').onclick = function () { dlg.close(); };
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });   // click on the backdrop
  }

  // ================================================================ subgroups and supergroups (data/subgroups.js)
  var SUPER = null;
  /** minimal supergroups of group n: [{n, kind, index}] (the groups that list n as a maximal subgroup) */
  function supergroups(n) {
    if (!SUPER) {
      SUPER = {};
      window.SG_SUB.forEach(function (r, gi) {
        ['t', 'k'].forEach(function (kind) {
          r[kind].forEach(function (e) {
            var l = SUPER[e[1]] || (SUPER[e[1]] = []), key = (gi + 1) + kind + e[0];
            if (!l.some(function (x) { return x.key === key; })) l.push({ key: key, n: gi + 1, kind: kind, index: e[0] });
          });
        });
      });
      Object.keys(SUPER).forEach(function (k) { SUPER[k].sort(function (a, b) { return a.n - b.n || a.index - b.index; }); });
    }
    return SUPER[n] || [];
  }
  function basisHTML(b) { return b.replace(/-/g, '−').replace(/,/g, ', ').replace(/([abc])/g, '<i>$1</i>'); }
  function originHTML(o) { return o.split(',').map(function (x) { return SG.fmtFrac(SG.parseNum(x)); }).join(', '); }
  function renderSub() {
    var g = state.group, r = window.SG_SUB[g.n - 1], box = $('subBox');
    var h = '<div class="sgl" title="' + T('subSuperT') + '">' + T('subSuper') + '</div><div class="sgchips">';
    var sup = supergroups(g.n);
    h += sup.length ? sup.map(function (x) {
      return '<button type="button" class="sgchip" data-go="' + x.n + '"><span class="sgi ' + x.kind + '">' + x.kind + x.index + '</span>' +
        hm(D.groups[x.n - 1].hm) + '</button>';
    }).join('') : '<span class="muted0">' + T('subNone') + '</span>';
    h += '</div><div class="sgme"><span class="sgarr" aria-hidden="true">↑</span>' + hm(g.hm) + ' <span class="sgn">No. ' + g.n + '</span><span class="sgarr" aria-hidden="true">↓</span></div>';
    // one row per type: the classes of the same type are listed with their cells
    function section(kind, sub, title) {
      var list = r[kind].map(function (e, i) { return { e: e, i: i }; }).filter(function (x) { return kind === 't' || x.e[5] === sub; });
      var out = '<div class="sgl">' + T(title) + '</div>';
      if (!list.length) return out + '<div class="sgrows"><span class="muted0">' + T('subNone') + '</span></div>';
      var types = [];
      list.forEach(function (x) {
        var t = types.filter(function (y) { return y.e[0] === x.e[0] && y.e[1] === x.e[1]; })[0];
        if (t) t.cls.push(x); else types.push({ e: x.e, cls: [x] });
      });
      out += '<div class="sgrows">';
      types.forEach(function (t) {
        var e = t.e, conj = t.cls.reduce(function (s, x) { return s + x.e[2]; }, 0);
        var cells = t.cls.map(function (x) {
          var b = x.e[3], o = x.e[4], id = b === 'a,b,c' && !o;
          return id ? '' : '<span class="sgcell" title="' + T('subCell', { b: b.replace(/-/g, '−'), o: o ? T('subOrigin', { o: o }) : '' }) + '">' +
            basisHTML(b) + (o ? '<span class="sgo">; ' + originHTML(o) + '</span>' : '') + '</span>';
        }).filter(Boolean);
        var show = (kind === 't' || sub === 'a') ? '<button type="button" class="ib sgv" data-sv="' + kind + ':' + t.cls[0].i + '" title="' + T('subShow') + '">◐</button>' : '';
        out += '<div class="sgr"><span class="sgi ' + kind + '">' + kind + e[0] + '</span><button type="button" class="go" data-go="' + e[1] + '">' + hm(D.groups[e[1] - 1].hm) +
          '</button><span class="sgn">' + e[1] + '</span>' + (conj > 1 ? '<span class="sgc" title="' + T('subConj', { n: conj }) + '">×' + conj + '</span>' : '') + show +
          (cells.length ? '<div class="sgcells">' + cells.join('<span class="sgsep"> · </span>') + '</div>' : '') + '</div>';
      });
      return out + '</div>';
    }
    h += section('t', null, 'subT') + section('k', 'a', 'subKa') + section('k', 'b', 'subKb');
    box.innerHTML = h;
    var q = box.querySelectorAll('[data-go]');
    for (var i = 0; i < q.length; i++) q[i].onclick = (function (b) { return function () { selectGroup(+b.getAttribute('data-go')); }; })(q[i]);
    q = box.querySelectorAll('[data-sv]');
    for (i = 0; i < q.length; i++) q[i].onclick = (function (b) {
      return function () {
        var v = b.getAttribute('data-sv').split(':'), sv = state.subView;
        if (sv && sv.kind === v[0] && sv.i === +v[1]) exitSubView(); else enterSubView(v[0], +v[1]);
      };
    })(q[i]);
    markSub();
  }
  function markSub() {
    var q = $('subBox').querySelectorAll('[data-sv]'), sv = state.subView;
    for (var i = 0; i < q.length; i++) {
      var on = !!sv && q[i].getAttribute('data-sv') === sv.kind + ':' + sv.i;
      q[i].classList.toggle('on', on); q[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  /** the subgroup (t, or k of type IIa) as a group in the same cell: only its operations, only its centring */
  function subGroupObject(g, kind, e) {
    var ops = [], cen;
    function add(r, ri, c, ci) {
      ops.push({ W: r.W, w: [SG.mod1(r.w[0] + c[0]), SG.mod1(r.w[1] + c[1]), SG.mod1(r.w[2] + c[2])], rep: ri, cen: ci, geom: r.geom });
    }
    if (kind === 't') {
      var keep = e[5].split(',').map(Number);
      cen = g.cen;
      cen.forEach(function (c, ci) { keep.forEach(function (ri) { add(g.reps[ri], ri, c, ci); }); });
    } else {
      var kept = e[7].split('').map(Number);
      cen = kept.map(function (ci) { return g.cen[ci]; });
      kept.forEach(function (ci) {
        g.reps.forEach(function (r, ri) { add(r, ri, SG.vadd(g.cen[+e[6][ri]], g.cen[ci]), ci); });
      });
    }
    return { n: g.n, ops: ops, cen: cen, A: g.A, system: g.system, reps: g.reps };
  }
  function enterSubView(kind, i) {
    var g = state.group, e = window.SG_SUB[g.n - 1][kind][i];
    clearSymFocus(); markSym();
    var c = cats();
    if (!CATS.some(function (k) { return c[k]; })) CATS.forEach(function (k) { c[k] = state.catsDense[k]; });
    state.subView = { kind: kind, i: i, e: e, els: SG.findElements(subGroupObject(g, kind, e)) };
    applySubView();
  }
  function applySubView() {
    if (viewer) {
      viewer.setElements(shownEls()); viewer.setLabels(state.labels); viewer.setPlaneOpacity(planeOpacity());
      viewer.setHidden(null); viewer.setCats(shownCats());
    }
    syncToolbar(); markSub(); drawDiagram();
  }
  function exitSubView() {
    if (!state.subView) return;
    state.subView = null;
    applySubView();
  }

  // ================================================================ the lesson on the start page (learn.js)
  var learnOpen = true, learnDrawn = null;     // learnDrawn: the language the lesson was last drawn in
  var learnApi = {
    show: learnShow,
    go: function (n) { if (state.quiz) endQuiz(); state.tab = 7; selectGroup(n, { keepTab: true, resetView: true }); showStage(); },
    guide: openGuide,
    getGroup: getGroup
  };
  function syncLearn() {
    var on = state.tab === 7;
    $('pLearn').hidden = !on;
    $('learnBox').hidden = !learnOpen;
    $('learnToggle').textContent = T(learnOpen ? 'learnHide' : 'learnShow');
    $('learnToggle').setAttribute('aria-expanded', learnOpen ? 'true' : 'false');
    if (on && learnOpen && learnDrawn !== I18N.get()) { SGL.render($('learnBox'), learnApi); learnDrawn = I18N.get(); }
  }
  function setupLearn() {
    learnOpen = store('sg-learn') !== 'closed';
    $('learnToggle').onclick = function () { learnOpen = !learnOpen; store('sg-learn', learnOpen ? 'open' : 'closed'); syncLearn(); };
  }
  /** a button of the lesson: a structure (or group) in the 3D view, one direction or element of it, an animated operation */
  function learnShow(a) {
    if (state.quiz) endQuiz();
    var ex = a.ex ? exampleById(a.ex) : null;
    state.tab = 7;
    if (a.sc) { state.sc = a.sc.slice(); $('scSel').value = a.sc.join('x'); store('sg-sc', a.sc.join('x')); }
    selectGroup(ex ? ex.sg : a.n, { example: ex, keepTab: true, resetView: true });
    exitSubView();
    if (a.cats) { var cc = cats(); CATS.forEach(function (k) { cc[k] = a.cats.indexOf(k) >= 0; }); if (viewer) viewer.setCats(cc); syncToolbar(); drawDiagram(); }
    if (a.sub) {                       // [kind, number]: show the elements of that maximal subgroup
      var list = window.SG_SUB[state.n - 1][a.sub[0]];
      for (var si = 0; si < list.length; si++) if (list[si][1] === a.sub[1]) { enterSubView(a.sub[0], si); break; }
    }
    if (a.wy != null) {               // put the test atom on a Wyckoff position
      state.wy = a.wy; if (a.xyz) state.xyz = a.xyz.slice(); state.marked = -1;
      renderStruct(); rebuildAtoms();
    }
    if (a.k) setSymFocus(a.k);
    var e = a.play ? pickElement(a.play, a.dir) : null;
    if (a.only) { state.symFocus = 0; state.solo = e ? [e.id] : []; markSym(); applySymFocus(false); syncToolbar(); }
    if (a.look && viewer) viewer.setView(a.look);
    if (e) {
      var op = state.group.ops[e.gen.oi], w = SG.vadd(op.w, e.gen.t);
      // a screw axis n_m advances by +m/n of the period (rather than by the shortest shift, e.g. -1/3 for 3_2)
      if (e.cat === 'screw') { var k = 1 / e.period; w = SG.vadd(w, SG.vscale(e.u, SG.mod1(e.shift * k) / k - e.shift)); }
      if (a.cen) w = SG.vadd(w, state.group.cen[a.cen]);        // the same plane with the other glide of a double glide plane
      state.selEl = e.id; markRow(); if (viewer) viewer.highlight(e.id);
      playOp(op.W, toMiddle(op.W, w, elPoint(e)));
    } else if (a.shift) playOp(SG.I3(), a.shift.slice());
    else if (a.inv) playOp([[-1, 0, 0], [0, -1, 0], [0, 0, -1]], SG.vscale(a.inv, 2));
    showStage();
  }
  /** the element with symbol sym (along, or perpendicular to, the lattice direction dir) nearest to the middle of the cell */
  function pickElement(sym, dir) {
    var mid = SG.mvec(state.A, [0.5, 0.5, 0.5]), best = null, bd = Infinity;
    state.els.forEach(function (e) {
      if (e.sym !== sym) return;
      var d = e.shape === 'line' ? e.u : e.shape === 'plane' ? e.normal : null;
      if (dir && d && SG.vlen(SG.vcross(d, dir)) > 1e-6) return;
      var f = e.shape === 'line' ? SG.vscale(SG.vadd(e.a, e.b), 0.5) : e.shape === 'plane' ? centroid(e.poly) : e.pos;
      var dist = SG.vlen(SG.vsub(SG.mvec(state.A, f), mid));
      if (dist < bd - 1e-9) { bd = dist; best = e; }
    });
    return best;
  }
  function centroid(pts) { var s = [0, 0, 0]; pts.forEach(function (p) { s = SG.vadd(s, p); }); return SG.vscale(s, 1 / pts.length); }
  /** on narrow screens the panels are below the 3D view: bring it into sight */
  function showStage() {
    if (window.innerWidth > 1040) return;
    var r = $('wrap').getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) $('wrap').scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  var O2 = { 48: 1, 50: 1, 59: 1, 68: 1, 70: 1, 85: 1, 86: 1, 88: 1, 125: 1, 126: 1, 129: 1, 130: 1, 133: 1, 134: 1, 137: 1, 138: 1,
             141: 1, 142: 1, 201: 1, 203: 1, 222: 1, 224: 1, 227: 1, 228: 1 };
  function originChoice2(g) { return !!O2[g.n]; }

  // ================================================================ structure panel
  function currentPos() {
    var g = state.group;
    return state.wy > 0 ? SG.wyckoffPoint(g, state.wy, state.xyz) : SG.wrap(state.xyz);
  }
  function renderStruct() {
    var g = state.group, sel = $('modeSel'), exs = examplesFor(g.n);
    sel.innerHTML = '';
    var o = el('option', '', T('generic')); o.value = ''; sel.appendChild(o);
    exs.forEach(function (ex) {
      var op = el('option', '', T('exampleOpt', { f: formulaText(ex.formula), n: ex.name[I18N.get()] })); op.value = ex.id; sel.appendChild(op);
    });
    sel.value = state.example ? state.example.id : '';
    sel.disabled = !exs.length || !!state.quiz;
    $('genericBox').hidden = !!state.example;
    $('exampleBox').hidden = !state.example;
    if (state.example) { renderExampleInfo(); return; }

    // the Wyckoff positions: click a row to put the test atom there
    var tab = $('wyTable'), info = wyInfo(g);
    var h = '<div class="wyh"><span>' + T('wyPos') + '</span><span>' + T('wySite') + '</span><span>' + T('wyCoord') +
            '</span><span title="' + T('wyFreeT') + '">' + T('wyFree') + '</span></div>';
    SG.wyParsed(g).forEach(function (wp, i) {
      h += '<button type="button" class="wyr" role="option" data-i="' + i + '">' +
        '<span class="wm">' + wp.mult + '<i>' + wp.letter + '</i></span><span class="hm">' + SG.hmHTML(info[i].pg) + '</span>' +
        '<span class="wc">' + SG.opString(wp.M, wp.v) + (i === 0 ? ' <span class="wg">' + T('general') + '</span>' : '') +
        '</span><span class="wd">' + wp.free.length + '</span></button>';
    });
    tab.innerHTML = h;
    var rows = tab.querySelectorAll('.wyr');
    for (var i = 0; i < rows.length; i++) rows[i].onclick = (function (k) {
      return function () { state.wy = k; state.marked = -1; markWy(); renderSliders(); rebuildAtoms(); };
    })(i);
    markWy(true);
    renderSliders();
  }
  /** site symmetry of every Wyckoff position (at a generic value of its free parameters) */
  var wyInfoCache = {};
  function wyInfo(g) {
    return wyInfoCache[g.n] || (wyInfoCache[g.n] = SG.wyParsed(g).map(function (wp, i) {
      var ss = SG.siteSymmetry(g, SG.wyckoffPoint(g, i, [0.1371, 0.2633, 0.3859]));
      return { pg: ss.pg, order: ss.order };
    }));
  }
  function markWy(scroll) {
    var tab = $('wyTable'), rows = tab.querySelectorAll('.wyr'), on = null;
    for (var i = 0; i < rows.length; i++) {
      var sel = +rows[i].getAttribute('data-i') === state.wy;
      rows[i].classList.toggle('on', sel); rows[i].setAttribute('aria-selected', sel ? 'true' : 'false');
      if (sel) on = rows[i];
    }
    if (scroll && on) {
      var top = on.offsetTop - tab.offsetTop;
      if (top < tab.scrollTop || top > tab.scrollTop + tab.clientHeight - on.offsetHeight) tab.scrollTop = Math.max(0, top - 40);
    }
  }
  function renderSliders() {
    var g = state.group, box = $('sliders'), free = SG.wyParsed(g)[state.wy].free;
    box.innerHTML = '';
    ['x', 'y', 'z'].forEach(function (nm, i) {
      var row = el('label', 'sl' + (free.indexOf(i) < 0 ? ' off' : ''));
      var inp = el('input'); inp.type = 'range'; inp.min = 0; inp.max = 1; inp.step = 0.005; inp.value = state.xyz[i];
      inp.disabled = free.indexOf(i) < 0;
      var out = el('output', '', state.xyz[i].toFixed(3));
      inp.oninput = function () { state.xyz[i] = +inp.value; out.textContent = (+inp.value).toFixed(3); state.marked = -1; rebuildAtoms(); };
      row.appendChild(el('i', '', nm)); row.appendChild(inp); row.appendChild(out);
      box.appendChild(row);
    });
  }
  function renderSiteOut() {
    var g = state.group, w = SG.identifyWyckoff(g, currentPos());
    var wp = SG.wyParsed(g)[state.wy], nf = wp.free.length, info = wyInfo(g)[state.wy];
    var c = SG.opString(wp.M, wp.v), f = wp.free.map(function (j) { return '<i>' + 'xyz'[j] + '</i>'; }).join(', ');
    $('siteOut').innerHTML = T('siteOut', { w: w.mult + '<i>' + w.letter + '</i>', m: w.mult, s: hm(w.site.pg) }) +
      '<div class="dof">' + T(nf === 0 ? 'dof0' : nf === 3 ? 'dof3' : 'dofN', { n: nf, c: c, f: f }) + '</div>' +
      '<div class="dof">' + T('wyRule', { m: wp.mult, o: info.order, g: g.order }) + '</div>';
  }
  function renderExampleInfo() {
    var ex = state.example, g = state.group, c = SG.completeCell(g, ex.cell), box = $('exampleBox');
    var cellTxt = '<i>a</i> = ' + c.a + ' Å';
    if (Math.abs(c.b - c.a) > 1e-9) cellTxt += ', <i>b</i> = ' + c.b + ' Å';
    if (g.system !== 'cubic') cellTxt += ', <i>c</i> = ' + c.c + ' Å';
    if (c.al !== 90) cellTxt += ', α = ' + c.al + '°';
    if (c.be !== 90) cellTxt += ', β = ' + c.be + '°';
    if (c.ga !== 90) cellTxt += ', γ = ' + c.ga + '°';
    var rows = '', total = 0, nfree = 0;
    ex.atoms.forEach(function (at) {
      var pos = [at[1], at[2], at[3]], w = SG.identifyWyckoff(g, pos);
      var free = w.index >= 0 ? SG.wyParsed(g)[w.index].free : [];
      nfree += free.length;
      total += w.mult;
      rows += '<tr><td><span class="dot" style="background:' + EXD.elements[at[0]][0] + '"></span>' + at[0] + '</td><td>' + w.mult + '<i>' + w.letter +
        '</i></td><td>' + hm(w.site.pg) + '</td><td class="num">' + pos.map(function (v) { return SG.fmtFrac(v); }).join(', ') + '</td><td class="fp">' +
        (free.length ? free.map(function (j) { return '<i>' + 'xyz'[j] + '</i>'; }).join(', ') : '–') + '</td></tr>';
    });
    // the numbers that fix the structure: lattice constants allowed by the crystal system + free coordinates
    var lat = [['a', 'b', 'c', 'α', 'β', 'γ'], ['a', 'b', 'c', 'β'], ['a', 'b', 'c'], ['a', 'c'], ['a', 'c'], ['a', 'c'], ['a']][g.sysIndex];
    box.innerHTML = '<div class="exname">' + formulaHTML(ex.formula) + ' — ' + ex.name[I18N.get()] + '</div>' +
      '<div class="exsub">' + T('cellPar') + ': ' + cellTxt + '</div>' +
      '<table class="atable"><tr><th>' + T('atomEl') + '</th><th>' + T('atomWy') + '</th><th>' + T('atomSym') +
      '</th><th style="text-align:right"><i>x, y, z</i></th><th title="' + T('wyFreeT') + '">' + T('atomFree') + '</th></tr>' + rows + '</table>' +
      '<p class="muted">' + T('atomsPerCell', { n: total }) + '</p>' +
      '<p class="muted">' + T('dofSum', { l: lat.length, ln: lat.map(function (x) { return /[a-c]/.test(x) ? '<i>' + x + '</i>' : x; }).join(', '),
                                          c: nfree, t: lat.length + nfree }) + '</p>';
  }

  // ================================================================ atoms
  var MOTIF = (function () { // three unequal arms of a generic orientation: a chiral object
    function rot(v, ax, deg) {
      var r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), a = (ax + 1) % 3, b = (ax + 2) % 3, o = v.slice();
      o[a] = v[a] * c - v[b] * s; o[b] = v[a] * s + v[b] * c; return o;
    }
    return [[0.52, 0, 0], [0, 0.37, 0], [0, 0, 0.25]].map(function (v) { return rot(rot(rot(v, 1, 21), 0, 33), 2, 27); });
  })();

  // ---------------------------------------------------------------- supercell
  /** the block of cells shown: n cells along each axis, 3 of them centred on the unit cell (−1 … 2) */
  function scRegion(sc) {
    var lo = sc.map(function (n) { return n === 3 ? -1 : 0; });
    return { lo: lo, hi: lo.map(function (l, i) { return l + sc[i]; }) };
  }
  function isUnitCell(sc) { return sc[0] === 1 && sc[1] === 1 && sc[2] === 1; }
  /** copies of a point p of the unit cell (0 ≤ p < 1) in every cell of the block, and on its far faces */
  function regionImages(p, sc) {
    var rg = scRegion(sc), out = [[]];
    for (var i = 0; i < 3; i++) {
      var opts = [], nxt = [];
      for (var t = rg.lo[i]; t < rg.hi[i]; t++) opts.push(p[i] + t);
      if (Math.abs(p[i]) < 1e-4) opts.push(rg.hi[i]);
      out.forEach(function (o) { opts.forEach(function (v) { nxt.push(o.concat([v])); }); });
      out = nxt;
    }
    return out;
  }
  function setSupercell(sc) {
    state.sc = sc.slice();
    store('sg-sc', sc.join('x'));
    $('scSel').value = sc.join('x');
    if (!viewer || !state.group) return;
    viewer.setCell(state.A, state.sc);
    rebuildAtoms(); syncToolbar();
  }
  /** a point on the symmetry element e (fractional coordinates) */
  function elPoint(e) { return e.shape === 'line' ? SG.vscale(SG.vadd(e.a, e.b), 0.5) : e.shape === 'plane' ? centroid(e.poly) : e.pos; }
  /** in a supercell: the copy of the operation (W, w) whose element (through f) lies nearest the middle of the block */
  function toMiddle(W, w, f) {
    if (isUnitCell(state.sc)) return w;
    var rg = scRegion(state.sc), t = [0, 1, 2].map(function (i) { return Math.round((rg.lo[i] + rg.hi[i]) / 2 - f[i]); });
    return SG.vadd(w, SG.vsub(t, SG.mvec(W, t)));        // conjugate by the translation t: the element moves by t
  }

  function buildGeneric(sc) {
    sc = sc || [1, 1, 1];
    var g = state.group, A = state.A, Ai = SG.minv(A), u = viewer ? viewer.unit : 1;
    var x = currentPos(), spheres = [], sticks = [], meta = [];
    var Rrep = g.reps.map(function (r) { return SG.mmul(SG.mmul(A, r.W), Ai); });
    var sites = SG.orbitSites(g, x);
    sites.forEach(function (site) {
      var hasP = false, hasM = false;
      site.ops.forEach(function (oi) { if (g.ops[oi].geom.det > 0) hasP = true; else hasM = true; });
      var col = hasP && hasM ? COL.both : hasP ? COL.plus : COL.minus;
      regionImages(site.pos, sc).forEach(function (p) {
        var c = SG.mvec(A, p), id = meta.length;
        meta.push({ pos: p, cart: c, r: u * 0.17, ops: site.ops, det: hasP && hasM ? 0 : hasP ? 1 : -1 });
        spheres.push({ p: c, r: u * 0.17, color: col, id: id });
        if (!state.motif) return;
        site.ops.forEach(function (oi) {
          var R = Rrep[g.ops[oi].rep];
          MOTIF.forEach(function (arm, k) {
            var e = SG.vadd(c, SG.vscale(SG.mvec(R, arm), u));
            sticks.push({ a: c, b: e, r: u * 0.04, color: COL.arm[k] });
            spheres.push({ p: e, r: u * 0.075, color: COL.arm[k], id: -1 });
          });
        });
      });
    });
    return { spheres: spheres, sticks: sticks, meta: meta };
  }
  /** atoms and bonds of a real structure; g, A default to the selected group and its cell */
  function buildExample(ex, g, A, sc) {
    g = g || state.group; A = A || state.A; sc = sc || [1, 1, 1];
    var spheres = [], sticks = [], meta = [], atoms = [], base = [];
    ex.atoms.forEach(function (at, si) {
      var pos0 = [at[1], at[2], at[3]], w = SG.identifyWyckoff(g, pos0);
      SG.orbitSites(g, pos0).forEach(function (s) {
        base.push({ el: at[0], pos: s.pos, si: si, wy: w });
        regionImages(s.pos, sc).forEach(function (p) { atoms.push({ el: at[0], pos: p, si: si, wy: w, inCell: true }); });
      });
    });
    var maxB = {}, centre = {}, maxAll = 0;
    (ex.bonds || []).forEach(function (b) {
      maxB[b[0] + '|' + b[1]] = b[2]; maxB[b[1] + '|' + b[0]] = b[2]; centre[b[0]] = true; maxAll = Math.max(maxAll, b[2]);
    });
    function dist(p, q) { return SG.vlen(SG.mvec(A, SG.vsub(p, q))); }
    // atoms farther than the longest bond from every face of the block already have all their neighbours
    var rg = scRegion(sc), Ai = SG.minv(A);
    var marg = [0, 1, 2].map(function (i) { return maxAll * Math.sqrt(Ai[i][0] * Ai[i][0] + Ai[i][1] * Ai[i][1] + Ai[i][2] * Ai[i][2]); });
    function nearFace(p) {
      for (var i = 0; i < 3; i++) if (p[i] - rg.lo[i] < marg[i] + 1e-6 || rg.hi[i] - p[i] < marg[i] + 1e-6) return true;
      return false;
    }
    if (ex.expand || ex.molecule) {
      // expand: ligands just outside the cell complete the coordination of the atoms inside;
      // molecule: keep following bonds until every molecule touching the cell is complete
      var seen = {}, frontier = atoms.filter(function (a) { return nearFace(a.pos); }), rounds = ex.molecule ? 8 : 1, total = 0;
      var cap = 600 * sc[0] * sc[1] * sc[2];
      atoms.forEach(function (a) { seen[a.pos.map(function (c) { return c.toFixed(3); }).join(',')] = true; });
      for (var round = 0; round < rounds && frontier.length && total < cap; round++) {
        var added = [];
        frontier.forEach(function (a) {
          if (!ex.molecule && !centre[a.el]) return;
          base.forEach(function (b) {
            var mx = maxB[a.el + '|' + b.el]; if (!mx) return;
            var f0 = [Math.floor(a.pos[0] - b.pos[0]), Math.floor(a.pos[1] - b.pos[1]), Math.floor(a.pos[2] - b.pos[2])];
            for (var i = -1; i <= 2; i++) for (var j = -1; j <= 2; j++) for (var k = -1; k <= 2; k++) {
              var q = [b.pos[0] + f0[0] + i, b.pos[1] + f0[1] + j, b.pos[2] + f0[2] + k];
              var d = dist(a.pos, q);
              if (d > mx || d < 0.01) continue;
              var key = q.map(function (c) { return c.toFixed(3); }).join(',');
              if (seen[key]) continue;
              seen[key] = true; total++;
              var na = { el: b.el, pos: q, si: b.si, wy: b.wy, inCell: false };
              atoms.push(na); added.push(na);
            }
          });
        });
        frontier = added;
      }
    }
    // bonds: atoms sorted into boxes of the longest bond length, so that only neighbouring boxes are compared
    var box = Math.max(maxAll, 0.5), grid = {};
    function bkey(c, dx, dy, dz) { return (Math.floor(c[0] / box) + dx) + ',' + (Math.floor(c[1] / box) + dy) + ',' + (Math.floor(c[2] / box) + dz); }
    atoms.forEach(function (a, i) {
      var E = EXD.elements[a.el]; a.cart = SG.mvec(A, a.pos); a.r = E[1] * 0.72; a.color = E[0];
      meta.push({ pos: a.pos, cart: a.cart, r: a.r, el: a.el, wy: a.wy, inCell: a.inCell });
      spheres.push({ p: a.cart, r: a.r, color: a.color, id: i });
      var k = bkey(a.cart, 0, 0, 0); (grid[k] || (grid[k] = [])).push(i);
    });
    if (maxAll > 0) atoms.forEach(function (a, i) {
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) for (var dz = -1; dz <= 1; dz++) {
        (grid[bkey(a.cart, dx, dy, dz)] || []).forEach(function (j) {
          if (j <= i) return;
          var b = atoms[j], mx = maxB[a.el + '|' + b.el];
          if (!mx || !(a.inCell || b.inCell || ex.molecule)) return;
          var d = SG.vlen(SG.vsub(a.cart, b.cart));
          if (d > mx || d < 0.01) return;
          var mid = SG.vscale(SG.vadd(a.cart, b.cart), 0.5);
          sticks.push({ a: a.cart, b: mid, r: 0.085, color: a.color }, { a: mid, b: b.cart, r: 0.085, color: b.color });
        });
      }
    });
    return { spheres: spheres, sticks: sticks, meta: meta };
  }
  function rebuildAtoms() {
    var one = isUnitCell(state.sc);
    var res = state.example ? buildExample(state.example, null, null, state.sc) : buildGeneric(state.sc);
    // the 2D projection always shows the unit cell
    var diag = one ? res.meta : (state.example ? buildExample(state.example) : buildGeneric()).meta;
    atomInfo = { meta: res.meta, payload: { spheres: res.spheres, sticks: res.sticks }, diag: diag, ref: null };
    if (state.marked >= res.meta.length) state.marked = -1;
    if (viewer) {
      viewer.stop();
      viewer.setAtoms(res);
      viewer.gAtoms.visible = state.atoms;
      updateMarks();
    }
    if (!state.example) renderSiteOut();
    drawDiagram();
  }
  function updateMarks(extra) {
    if (!viewer) return;
    var marks = [];
    if (state.marked >= 0 && atomInfo.meta[state.marked]) { var m = atomInfo.meta[state.marked]; marks.push({ p: m.cart, r: m.r, color: 0xff3b6b }); }
    if (extra != null && atomInfo.meta[extra]) { var e = atomInfo.meta[extra]; marks.push({ p: e.cart, r: e.r, color: 0x2b8cff }); }
    viewer.setMarks(marks);
  }
  /** the atom whose path is drawn during an operation: the marked one, else the first (in a supercell: the one nearest the middle) */
  function refAtom() {
    if (state.marked >= 0) return state.marked;
    if (atomInfo.ref == null) {
      atomInfo.ref = 0;
      if (!isUnitCell(state.sc)) {
        var rg = scRegion(state.sc), mid = SG.mvec(state.A, [0, 1, 2].map(function (i) { return (rg.lo[i] + rg.hi[i]) / 2; })), bd = Infinity;
        atomInfo.meta.forEach(function (m, i) { var d = SG.vlen(SG.vsub(m.cart, mid)); if (d < bd - 1e-6) { bd = d; atomInfo.ref = i; } });
      }
    }
    return atomInfo.ref;
  }
  /** id of the displayed atom at fractional position p (exactly, else any lattice-equivalent one) */
  function atomAt(p, elName) {
    var best = -1, bd = 1e9;
    atomInfo.meta.forEach(function (m, i) {
      if (elName && m.el !== elName) return;
      if (!SG.samePos(SG.wrap(m.pos), SG.wrap(p))) return;
      var d = SG.vlen(SG.vsub(m.pos, p));
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }

  // ================================================================ symmetry element list
  function elName(e) {
    if (e.cat === 'rot') return T('axisN', { n: e.n });
    if (e.cat === 'screw') return T('screwN', { s: SG.symHTML(e.sym) });
    if (e.cat === 'rotoinv') return T('barN', { n: e.sym.replace('-', '') });
    if (e.cat === 'mirror') return T('mirrorPl');
    if (e.cat === 'glide') return T({ n: 'glideN', d: 'glideD', e: 'glideE', g: 'glideG' }[e.sym] || 'glideAx');
    return T('invC');
  }
  function renderElements() {
    var box = $('elist'), els = state.els; box.innerHTML = '';
    $('elCount').textContent = els.length || '';
    if (!els.length) { box.appendChild(el('p', 'muted', T('none'))); return; }
    var groups = [], map = {};
    els.forEach(function (e) {
      var k = e.cat + '|' + e.sym;
      if (!map[k]) { map[k] = { key: k, cat: e.cat, sym: e.sym, items: [] }; groups.push(map[k]); }
      map[k].items.push(e);
    });
    groups.forEach(function (gr) {
      var e0 = gr.items[0], col = SGViewer.hex(SGViewer.elementColor(e0));
      var wrap = el('div', 'egroup' + (state.open[gr.key] ? ' open' : ''));
      wrap.dataset.key = gr.key;
      var sw = e0.shape === 'point' ? '<span class="sw pt"></span>'
        : '<span class="sw' + (e0.shape === 'plane' ? ' plane' : '') + (e0.cat === 'screw' || e0.cat === 'glide' ? ' dash' : '') +
          '" style="background:' + col + ';color:' + col + '"></span>';
      var head = el('button', 'ehead', '<span class="car">▶</span>' + sw + '<span class="es hm">' + SG.symHTML(e0.sym) + '</span>' +
        '<span class="en">' + elName(e0) + '</span><span class="ec">×' + gr.items.length + '</span>');
      head.onclick = function () { state.open[gr.key] = !state.open[gr.key]; wrap.classList.toggle('open'); };
      wrap.appendChild(head);
      var rows = el('div', 'erows');
      gr.items.forEach(function (e) {
        var row = el('div', 'erow'); row.dataset.id = e.id;
        var gv = (e.glides || []).map(function (v) { return SG.fmtVec(v); }).join(' ');
        if (e.cat === 'screw') gv = SG.fmtVec(SG.vscale(e.u, mod(e.shift, e.period)));
        row.appendChild(el('span', 'loc', e.loc + (gv ? ' <span class="gv">' + gv + '</span>' : '')));
        if (e.shape !== 'point') {
          var b1 = el('button', 'ib', '◉'); b1.title = T('look');
          b1.onclick = function (ev) { ev.stopPropagation(); lookAt(e); };
          row.appendChild(b1);
        }
        var b2 = el('button', 'ib', '▶'); b2.title = T('play');
        b2.onclick = function (ev) { ev.stopPropagation(); playElement(e); };
        row.appendChild(b2);
        row.onmouseenter = function () { if (viewer) viewer.highlight(e.id); };
        row.onmouseleave = function () { if (viewer) viewer.highlight(state.selEl); };
        row.onclick = function () { state.selEl = state.selEl === e.id ? -1 : e.id; markRow(); if (viewer) viewer.highlight(state.selEl); };
        rows.appendChild(row);
      });
      wrap.appendChild(rows);
      box.appendChild(wrap);
    });
    markRow();
  }
  function mod(x, p) { x = x - Math.floor(x / p + 1e-9) * p; return Math.abs(x - p) < 1e-9 ? 0 : x; }
  function markRow() {
    var rows = $('elist').querySelectorAll('.erow');
    for (var i = 0; i < rows.length; i++) rows[i].classList.toggle('hi', +rows[i].dataset.id === state.selEl);
  }
  function revealRow(id) {
    var e = state.els[id]; if (!e) return;
    var key = e.cat + '|' + e.sym;
    state.open[key] = true; state.selEl = id;
    var groups = $('elist').querySelectorAll('.egroup');
    for (var i = 0; i < groups.length; i++) if (groups[i].dataset.key === key) groups[i].classList.add('open');
    markRow();
    var row = $('elist').querySelector('.erow.hi'), box = $('elist');
    if (row) box.scrollTop = Math.max(0, row.offsetTop - box.offsetTop - box.clientHeight / 2);
    if (viewer) viewer.highlight(id);
  }
  function lookAt(e) {
    if (!viewer) return;
    if (e.shape === 'line') viewer.lookAlong(SG.mvec(state.A, e.u));
    else if (e.shape === 'plane') viewer.lookEdgeOn(SG.mvec(SG.mtrans(SG.minv(state.A)), e.normal));
    state.selEl = e.id; markRow(); viewer.highlight(e.id);
  }
  function playElement(e) {
    var op = state.group.ops[e.gen.oi];
    state.selEl = e.id; markRow(); if (viewer) viewer.highlight(e.id);
    var w = SG.vadd(op.w, e.gen.t);
    playOp(op.W, toMiddle(op.W, w, elPoint(e)));
  }

  // ================================================================ operations
  function opSentence(g, W, w) {
    var d = SG.describeOp(g, W, w), gm = SG.linearGeom(W), loc = d.loc, pt = '';
    var ang = gm.kind === 'rotation' ? 360 / gm.n : gm.kind === 'rotoinversion' ? 360 / gm.n : 0;
    if (gm.kind === 'rotoinversion') { var s = d.loc.split('; '); loc = s[0]; pt = s[1]; }
    var wg = SG.mvec(gm.G, w), v = SG.fmtVec(wg), txt;
    if (d.kind === 'identity') txt = T('opIdentity');
    else if (d.kind === 'translation') txt = T('opTranslation', { v: SG.fmtVec(w) });
    else if (d.kind === 'rotation') txt = T('opRotation', { a: ang, l: loc });
    else if (d.kind === 'screw') txt = T('opScrew', { a: ang, l: loc, v: v });
    else if (d.kind === 'inversion') txt = T('opInversion', { l: loc });
    else if (d.kind === 'mirror') txt = T('opMirror', { l: loc });
    else if (d.kind === 'glide') txt = T('opGlide', { l: loc, v: v });
    else txt = T('opRotoinv', { a: ang, l: loc, p: pt });
    var symb = '<span class="hm">' + SG.symHTML(d.sym) + (d.sense ? '<sup>' + d.sense + '</sup>' : '') + '</span>';
    return { d: d, symb: symb, text: txt };
  }
  function renderOps() {
    var g = state.group, box = $('oplist'); box.innerHTML = '';
    $('opCount').textContent = g.order;
    var cen = $('cenOut'); cen.innerHTML = '';
    cen.appendChild(document.createTextNode(T('latTrans') + ': '));
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(function (t, k) {
      var b = el('button', 'ib', '<i>' + 'abc'[k] + '</i>'); b.style.marginRight = '4px';
      b.title = T('opTranslation', { v: SG.fmtVec(t) });
      b.onclick = function () { playOp(SG.I3(), t.slice()); };
      cen.appendChild(b);
    });
    if (g.cen.length > 1) {
      cen.appendChild(document.createTextNode(' ' + T('centring') + ': '));
      g.cen.forEach(function (c) {
        var b = el('button', 'ib', SG.fmtVec(c) + '+'); b.style.width = 'auto'; b.style.padding = '0 6px'; b.style.marginRight = '4px';
        b.onclick = function () { playOp(SG.I3(), c.slice()); };
        cen.appendChild(b);
      });
    }
    g.reps.forEach(function (r, i) {
      var s = opSentence(g, r.W, r.w);
      var row = el('button', 'op', '<span class="k">(' + (i + 1) + ')</span><span class="t">' + SG.opString(r.W, r.w) +
        '</span><span class="d">' + symbHTML(s) + '</span><span class="p">▶</span>');
      row.title = s.text;
      row.onclick = function () { playOp(r.W, r.w.slice()); };
      row.onmouseenter = function () {
        var src = atomInfo.meta[refAtom()]; if (!src) return;
        var tgt = SG.vadd(SG.mvec(r.W, src.pos), r.w);
        updateMarks(atomAt(tgt, src.el));
      };
      row.onmouseleave = function () { updateMarks(); };
      box.appendChild(row);
    });
  }
  function symbHTML(s) {
    var d = s.d;
    return s.symb + (d.vec ? ' ' + SG.fmtVec(d.vec) : '') + (d.loc ? ' &nbsp;' + d.loc : '');
  }
  var msgTimer = 0;
  function hideOpMsg() { clearTimeout(msgTimer); $('opmsg').hidden = true; }
  function playOp(W, w) {
    if (!viewer) return;
    var g = state.group, s = opSentence(g, W, w);
    if (!state.atoms) { state.atoms = true; viewer.gAtoms.visible = true; syncToolbar(); }
    var motion = SG.opMotion(state.A, W, w);
    var pay = atomInfo.payload, extras = [], B = {};
    // atoms whose image is not drawn get a faint sphere there (looked up in boxes of 0.05)
    function kf(v) { return Math.round(v * 20); }
    atomInfo.meta.forEach(function (q, i) { var k = kf(q.pos[0]) + ',' + kf(q.pos[1]) + ',' + kf(q.pos[2]); (B[k] || (B[k] = [])).push(i); });
    function hitAt(tgt, el) {
      var x = kf(tgt[0]), y = kf(tgt[1]), z = kf(tgt[2]);
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) for (var dz = -1; dz <= 1; dz++) {
        var l = B[(x + dx) + ',' + (y + dy) + ',' + (z + dz)] || [];
        for (var i = 0; i < l.length; i++) {
          var q = atomInfo.meta[l[i]];
          if ((!el || q.el === el) && SG.vlen(SG.vsub(q.pos, tgt)) < 1e-3) return true;
        }
      }
      return false;
    }
    atomInfo.meta.forEach(function (m) {
      var tgt = SG.vadd(SG.mvec(W, m.pos), w);
      if (!hitAt(tgt, m.el)) extras.push({ p: SG.mvec(state.A, tgt), r: m.r, color: m.el ? EXD.elements[m.el][0] : '#9aa3b2' });
    });
    var ref = atomInfo.meta[refAtom()];
    var msg = $('opmsg');
    msg.innerHTML = (state.quiz && !state.quiz.done ? '' : symbHTML(s) + ' &nbsp;—&nbsp; ') + s.text;
    msg.hidden = false; clearTimeout(msgTimer);
    viewer.play(motion, { spheres: pay.spheres, sticks: pay.sticks, extras: extras, trail: ref ? ref.cart : null }, function () {
      msgTimer = setTimeout(function () { msg.hidden = true; }, 2200);
    });
  }

  // ================================================================ diagram
  function drawDiagram() {
    if (!window.SGDiagram) return;
    var seg = $('projSeg');
    if (!seg.children.length) {
      ['a', 'b', 'c'].forEach(function (ax) {
        var b = el('button', '', '<i>' + ax + '</i>'); b.dataset.ax = ax;
        b.onclick = function () { state.proj = ax; state.projAuto = false; drawDiagram(); };
        seg.appendChild(b);
      });
    }
    for (var i = 0; i < seg.children.length; i++) seg.children[i].className = seg.children[i].dataset.ax === state.proj ? 'on' : '';
    var showEls = !(state.quiz && !state.quiz.hint);
    SGDiagram.draw($('diagram'), {
      group: state.group, A: state.A, els: showEls ? shownEls().filter(function (e) { return shownCats()[e.cat]; }) : [],
      atoms: atomInfo.diag || atomInfo.meta, example: state.example, axis: state.proj, generic: !state.example,
      dark: document.documentElement.getAttribute('data-theme') === 'dark', elements: EXD.elements
    });
    $('diagramNote').innerHTML = T(state.example ? 'diagAtoms' : 'diagNote', { d: '<i>' + state.proj + '</i>' });
  }

  // ================================================================ toolbar, theme, language
  function syncToolbar() {
    var bs = document.querySelectorAll('.tb[data-cat]'), all = true, cc = cats(), els = shownEls();
    var present = {}; els.forEach(function (e) { present[e.cat] = true; });
    CATS.forEach(function (c) { if (present[c] && !cc[c]) all = false; });
    $('opacity').value = planeOpacity();
    // how many of the elements are currently drawn
    var shown = 0, sc = shownCats(), badge = $('elBadge');
    els.forEach(function (e) { if (sc[e.cat]) shown++; });
    badge.hidden = !els.length || shown === els.length || !!(state.quiz && !state.quiz.hint);
    badge.innerHTML = T('shownOf', { a: shown, b: els.length }) + ' · <u>' + T('showAll') + '</u>';
    var fp = focusedPart(), se = state.solo && state.solo.length ? state.els[state.solo[0]] : null;
    if (fp) {
      badge.hidden = false;
      badge.innerHTML = T('symOnly', { s: hm(fp.tok), d: fp.set ? SG.hmHTML(fp.set.br) : hm('-1') }) + ' · <u>' + T('showAll') + '</u>';
    } else if (state.subView) {
      var sv = state.subView;
      badge.hidden = false;
      badge.innerHTML = T('subOnly', { s: hm(D.groups[sv.e[1] - 1].hm), k: sv.kind + sv.e[0] }) + ' · <u>' + T('subBack', { s: hm(state.group.hm) }) + '</u>';
    } else if (state.solo) {
      badge.hidden = false;
      badge.innerHTML = (se ? T('soloOnly', { s: '<span class="hm">' + SG.symHTML(se.sym) + '</span>' }) : T('soloNone')) + ' · <u>' + T('showAll') + '</u>';
    }
    for (var i = 0; i < bs.length; i++) {
      var c = bs[i].getAttribute('data-cat');
      if (c === 'all') { bs[i].classList.toggle('on', all); continue; }
      bs[i].classList.toggle('on', !!cc[c] && !!present[c]);
      bs[i].disabled = !present[c];
    }
    $('scNote').hidden = !(viewer && viewer.repCapped);
    $('tLabels').classList.toggle('on', state.labels);
    $('tAtoms').classList.toggle('on', state.atoms);
    $('tAxes').classList.toggle('on', state.axes);
    $('tSpin').classList.toggle('on', state.spin);
  }
  function setupToolbar() {
    var bs = document.querySelectorAll('.tb[data-cat]');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = (function (b) {
      return function () {
        var c = b.getAttribute('data-cat'), cc = cats();
        clearSymFocus();
        if (c === 'all') {
          var present = {}; shownEls().forEach(function (e) { present[e.cat] = true; });
          var all = CATS.every(function (k) { return cc[k] || !present[k]; });
          CATS.forEach(function (k) { cc[k] = !all; });
        } else cc[c] = !cc[c];
        if (state.quiz) { state.quiz.hint = true; renderQuiz(); }
        if (viewer) viewer.setCats(cc);
        syncToolbar(); drawDiagram();
      };
    })(bs[i]);
    $('tLabels').onclick = function () { state.labels = !state.labels; state.labelsAuto = false; if (viewer) viewer.setLabels(state.labels); syncToolbar(); };
    $('tAtoms').onclick = function () { state.atoms = !state.atoms; if (viewer) { viewer.gAtoms.visible = state.atoms; viewer.invalidate(); } syncToolbar(); };
    $('tAxes').onclick = function () { state.axes = !state.axes; if (viewer) viewer.setAxesVisible(state.axes); syncToolbar(); };
    $('tSpin').onclick = function () { state.spin = !state.spin; if (viewer) viewer.setSpin(state.spin); syncToolbar(); };
    $('opacity').oninput = function () { state.opacityUser = +this.value; if (viewer) viewer.setPlaneOpacity(+this.value); };
    $('scSel').onchange = function () { setSupercell(this.value.split('x').map(Number)); };
    $('elBadge').onclick = function () {
      if (state.subView) { exitSubView(); return; }
      if (state.symFocus || state.solo) { setSymFocus(0); return; }
      var cc = cats(); CATS.forEach(function (k) { cc[k] = true; });
      if (viewer) viewer.setCats(cc);
      syncToolbar(); drawDiagram();
    };
    var lb = document.querySelectorAll('[data-look]');
    for (i = 0; i < lb.length; i++) lb[i].onclick = (function (b) { return function () { if (viewer) viewer.setView(b.getAttribute('data-look')); }; })(lb[i]);
    $('prevBtn').onclick = function () { selectGroup(state.n === 1 ? 230 : state.n - 1); };
    $('nextBtn').onclick = function () { selectGroup(state.n === 230 ? 1 : state.n + 1); };
    $('modeSel').onchange = function () {
      var ex = this.value ? exampleById(this.value) : null;
      selectGroup(state.n, { example: ex, resetView: true, keepTab: true });
    };
    $('motifChk').onchange = function () { state.motif = this.checked; state.marked = -1; rebuildAtoms(); };
    $('quizBtn').onclick = function () { if (state.quiz) endQuiz(); else startQuiz(); };
    $('themeBtn').onclick = function () {
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      setTheme(dark ? 'light' : 'dark'); store('sg-theme', dark ? 'light' : 'dark');
    };
    document.addEventListener('keydown', function (e) {
      var t = e.target && e.target.tagName;
      if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey || state.quiz || $('guide').open) return;
      if (e.key === 'ArrowLeft') $('prevBtn').onclick();
      else if (e.key === 'ArrowRight') $('nextBtn').onclick();
    });
    window.addEventListener('hashchange', function () { if (!state.quiz) fromHash(); });
    // the one-row gallery scrolls sideways with an ordinary mouse wheel (until it reaches an end)
    $('chips').addEventListener('wheel', function (e) {
      if (state.tab !== 7 || gal.open || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      var max = this.scrollWidth - this.clientWidth, d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      if (max <= 0 || (d < 0 && this.scrollLeft <= 0) || (d > 0 && this.scrollLeft >= max - 1)) return;
      this.scrollLeft += d; e.preventDefault();
    }, { passive: false });
    $('homeLink').onclick = function (e) {
      e.preventDefault();
      if (state.quiz) endQuiz();
      gal.open = false; goHome();
      window.scrollTo(0, 0);
    };
  }
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    if (viewer) viewer.setTheme(t === 'dark' ? { fg: '#e7ecf3', bg: '#141a23', cell: 0x9aa6b8 } : { fg: '#18202c', bg: '#ffffff', cell: 0x5d6677 });
    if (state.group) {
      if (viewer) { viewer.setLabels(state.labels); viewer.setPlaneOpacity(planeOpacity()); }
      applySymFocus(false);             // the elements were rebuilt: restore the categories (and the focus, if any)
      drawDiagram();
    }
  }
  // ?lang=en / ?lang=ja in the URL selects the language (and gives each version its own link)
  function urlLang() {
    var m = /[?&]lang=(en|ja)(?=&|$)/i.exec(location.search || '');
    return m ? m[1].toLowerCase() : null;
  }
  function chooseLang(l) {            // explicit choice by the user: remember it
    store('sg-lang', l);
    if (urlLang() && urlLang() !== l) {
      try {
        history.replaceState(null, '', location.pathname +
          location.search.replace(/([?&]lang=)(en|ja)(?=&|$)/i, '$1' + l) + location.hash);
      } catch (err) { /* e.g. file:// in older browsers — the stored choice still applies below */ }
    }
    setLang(l);
  }
  function setLang(l) {
    I18N.set(l);
    var box = $('langs'); box.innerHTML = '';
    I18N.LANGS.forEach(function (p) {
      var b = el('button', p[0] === I18N.get() ? 'on' : '', p[1]);
      b.setAttribute('lang', p[0]);
      b.setAttribute('aria-pressed', p[0] === I18N.get() ? 'true' : 'false');
      b.onclick = function () { chooseLang(p[0]); };
      box.appendChild(b);
    });
    I18N.apply();
    $('hint').textContent = T(('ontouchstart' in window) && !window.matchMedia('(pointer:fine)').matches ? 'hintT' : 'hint');
    $('quizBtn').textContent = T(state.quiz ? 'endQuiz' : 'quiz');
    fitCanvas();
    if (state.group) { selectGroup(state.n, { example: state.example, keepTab: true }); if (state.quiz) renderQuiz(); }
    if ($('guide').open) openGuide();
  }

  // ================================================================ hover / pick in 3D
  function setupViewerEvents() {
    var tip = $('tip'), wrap = $('wrap');
    viewer.onHover = function (p, ev) {
      if (!p || viewer.dragging) { tip.hidden = true; if (viewer.hiId !== state.selEl) viewer.highlight(state.selEl); return; }
      var html = '';
      if (p.type === 'atom') {
        var m = atomInfo.meta[p.id]; if (!m) return;
        var xyz = '(' + m.pos.map(fnum).join(', ') + ')';
        if (m.el) html = '<b>' + m.el + '</b> · ' + m.wy.mult + '<i>' + m.wy.letter + '</i> · ' + xyz;
        else {
          var g = state.group, op = g.ops[m.ops[0]], rep = g.reps[op.rep];
          html = '(' + (op.rep + 1) + ') ' + SG.opString(rep.W, rep.w) + (op.cen ? ' + ' + SG.fmtVec(g.cen[op.cen]) : '') +
                 (m.ops.length > 1 ? ' … ×' + m.ops.length : '') + ' → ' + xyz;
        }
        if (viewer.hiId !== state.selEl) viewer.highlight(state.selEl);
      } else {
        var e = shownEls()[p.id]; if (!e) return;
        html = '<span class="hm">' + SG.symHTML(e.sym) + '</span> ' + elName(e) + ' · ' + e.loc;
        if (viewer.hiId !== p.id) viewer.highlight(p.id);
      }
      var r = wrap.getBoundingClientRect();
      tip.innerHTML = html; tip.hidden = false;
      var x = ev.clientX - r.left, y = ev.clientY - r.top;
      tip.style.left = Math.min(x, r.width - tip.offsetWidth - 20) + 'px';
      tip.style.top = Math.min(y, r.height - tip.offsetHeight - 20) + 'px';
    };
    viewer.onPickAtom = function (id) { state.marked = state.marked === id ? -1 : id; updateMarks(); };
    viewer.onPickElement = function (id) { if (!(state.quiz && !state.quiz.hint) && !state.subView) revealRow(id); };
  }

  // ================================================================ quiz
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function startQuiz() {
    state.quiz = { right: 0, total: 0, hint: false, done: false, first: true, tried: {} };
    exitSubView(); clearSymFocus();
    document.body.classList.add('quiz');
    $('quizBtn').textContent = T('endQuiz'); $('quizBtn').classList.add('on');
    nextQuestion();
  }
  function endQuiz() {
    state.quiz = null; document.body.classList.remove('quiz');
    $('quizBtn').textContent = T('quiz'); $('quizBtn').classList.remove('on');
    $('pQuiz').hidden = true; $('pElems').hidden = false; $('pOps').hidden = false;
    selectGroup(state.n, { resetView: false });
  }
  function nextQuestion() {
    var q = state.quiz, n = 1 + Math.floor(Math.random() * 230), g = D.groups[n - 1];
    var same = D.groups.filter(function (x) { return x.pg === g.pg && x.n !== n; });
    var sys = D.groups.filter(function (x) { return SG.systemIndex(x.n) === SG.systemIndex(n) && x.pg !== g.pg; });
    var opts = shuffle(same).slice(0, 3);
    if (opts.length < 3) opts = opts.concat(shuffle(sys).slice(0, 3 - opts.length));
    if (opts.length < 3) opts = opts.concat(shuffle(D.groups.filter(function (x) { return x.n !== n && opts.indexOf(x) < 0; })).slice(0, 3 - opts.length));
    q.answer = n; q.options = shuffle(opts.map(function (x) { return x.n; }).concat([n]));
    q.hint = false; q.done = false; q.first = true; q.tried = {}; q.msg = '';
    state.wy = 0; state.motif = true; $('motifChk').checked = true;
    state.xyz = [0.14, 0.22, 0.09];                     // a general position, so that all copies are distinct
    selectGroup(n, { resetView: true });
    renderQuiz();
  }
  function renderQuiz() {
    var q = state.quiz, box = $('pQuiz'); if (!q) return;
    box.hidden = false;
    $('pElems').hidden = !q.hint; $('pOps').hidden = !q.done;
    var h = '<div class="phead"><h2>' + T('qTitle') + '</h2></div><p>' + T('qIntro') + '</p><div class="qopts">';
    q.options.forEach(function (n) {
      var cls = q.tried[n] ? (n === q.answer ? ' right' : ' wrong') : (q.done && n === q.answer ? ' right' : '');
      h += '<button class="qopt' + cls + '" data-n="' + n + '">' + hm(D.groups[n - 1].hm) + '</button>';
    });
    h += '</div><div class="qmsg">' + (q.msg || '') + '</div><div class="qfoot">' +
      '<label class="check" style="margin:0"><input type="checkbox" id="qHint"' + (q.hint ? ' checked' : '') + '> ' + T('qShow') + '</label>' +
      '<span class="score">' + T('qScore', { a: q.right, b: q.total }) + '</span></div><div class="qfoot">' +
      (q.done ? '' : '<button class="btn" id="qReveal">' + T('qReveal') + '</button>') +
      '<button class="btn' + (q.done ? ' on' : '') + '" id="qNext">' + T('qNext') + '</button></div>';
    box.innerHTML = h;
    var bs = box.querySelectorAll('.qopt');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = (function (b) { return function () { answer(+b.getAttribute('data-n')); }; })(bs[i]);
    $('qHint').onchange = function () { q.hint = this.checked; if (viewer) viewer.setCats(shownCats()); renderQuiz(); drawDiagram(); };
    $('qNext').onclick = function () { if (!q.done) q.total++; nextQuestion(); };
    if ($('qReveal')) $('qReveal').onclick = function () { q.first = false; finish(false); };
  }
  function finish(ok) {
    var q = state.quiz, g = D.groups[q.answer - 1];
    q.done = true; q.hint = true; q.total++;
    if (ok && q.first) q.right++;
    q.msg = (ok ? '<b>' + T('qRight') + '</b> ' : '') + T('qSolved', { n: g.n, s: hm(g.hm) });
    if (viewer) viewer.setCats(cats());
    renderQuiz(); drawDiagram();
  }
  function answer(n) {
    var q = state.quiz; if (q.done) return;
    q.tried[n] = true;
    if (n === q.answer) finish(true);
    else { q.first = false; q.msg = T('qWrong'); renderQuiz(); }
  }

  /** on wide screens the 3D view ends at the bottom edge of the window */
  function fitCanvas() {
    var wrap = $('wrap');
    if (window.innerWidth <= 1040) { wrap.style.height = ''; }
    else {
      // where the canvas starts when the page is not scrolled (the viewer itself is sticky, so measure via the stage)
      var stage = $('stage'), pad = parseFloat(getComputedStyle(stage).paddingTop) || 0;
      var inner = wrap.getBoundingClientRect().top - wrap.parentNode.getBoundingClientRect().top;
      var top = stage.getBoundingClientRect().top + (window.pageYOffset || 0) + pad + inner;
      var avail = window.innerHeight - top - 14;
      // pushed below the fold (full gallery grid open): size it for the moment the stage is scrolled to the top
      if (avail < 420) avail = window.innerHeight - pad - inner - 24;
      wrap.style.height = Math.max(420, Math.min(900, avail)) + 'px';
    }
    if (viewer) viewer.resize();
  }

  // ================================================================ start
  /**
   * Just after an update, a browser (or the GitHub Pages cache) may still hand out the old page with the new
   * scripts. If elements this script needs are missing, load the page once more; if that does not help, say so.
   * (Add the id of any new element the script relies on.)
   */
  var NEEDS = ['scSel', 'scNote', 'pSub', 'subBox', 'wyTable', 'pLearn', 'learnBox', 'learnToggle', 'pSym', 'symBox', 'guide', 'guideBody', 'guideBtn2'];
  function stalePage() {
    var missing = NEEDS.filter(function (id) { return !$(id); });
    if (!missing.length) { try { sessionStorage.removeItem('sg-stale'); } catch (e) { /* private mode */ } return false; }
    try {
      if (!sessionStorage.getItem('sg-stale')) { sessionStorage.setItem('sg-stale', '1'); location.reload(); return true; }
    } catch (e) { /* no session storage: show the note */ }
    var d = el('div', 'stale', 'This page has been updated — please reload it (Ctrl+Shift+R, on a Mac ⌘⇧R).<br>' +
                                'ページが更新されています。再読み込み（Ctrl+Shift+R、Mac では ⌘⇧R）してください。');
    document.body.insertBefore(d, document.body.firstChild);
    return true;
  }
  function init() {
    if (stalePage()) return;
    // language: URL parameter > saved choice > browser language (Japanese browsers get ja, everyone else en)
    var lang = urlLang() || store('sg-lang') || ((navigator.language || 'en').toLowerCase().indexOf('ja') === 0 ? 'ja' : 'en');
    var theme = store('sg-theme') || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
    try {
      viewer = new SGViewer.Viewer($('wrap'));
      setupViewerEvents();
    } catch (err) {
      viewer = null; $('nogl').hidden = false;
      if (window.console) console.warn('3D view unavailable:', err);
    }
    setupToolbar(); setupSearch(); setupGuide(); setupLearn();
    var sc0 = /^[123]x[123]x[123]$/.test(store('sg-sc') || '') ? store('sg-sc') : '1x1x1';
    if ($('scSel').querySelector('option[value="' + sc0 + '"]')) { state.sc = sc0.split('x').map(Number); $('scSel').value = sc0; }
    setTheme(theme);
    I18N.set(lang);
    if (!fromHash()) { state.group = null; goHome(); }
    setLang(lang);
    fitCanvas();
    window.addEventListener('resize', fitCanvas);
    window.__sg = { state: state, viewer: viewer, selectGroup: selectGroup, playOp: playOp, atomInfo: function () { return atomInfo; } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
