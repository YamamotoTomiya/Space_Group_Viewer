/* notation.js — how Hermann–Mauguin symbols are read: the parts of a symbol and their directions,
   the lattice letters, and the guide to the notation (English / 日本語) */
(function (global) {
  'use strict';
  function L(en, ja) { return I18N.get() === 'ja' ? ja : en; }
  function hm(s) { return '<span class="hm">' + SG.hmHTML(s) + '</span>'; }
  function it(s) { return '<i>' + s + '</i>'; }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function frac(p, q) { var d = gcd(p, q); return q / d === 1 ? String(p / d) : (p / d) + '/' + (q / d); }
  function groupRec(n) { return global.SG_DATA.groups[n - 1]; }
  /** a link to space group n, showing its short symbol */
  function GO(n, withNo) {
    return '<button class="go" data-go="' + n + '">' + hm(groupRec(n).hm) + (withNo ? ' <span class="gn">' + n + '</span>' : '') + '</button>';
  }
  function GOs(list) { return list.map(function (n) { return GO(n); }).join(', '); }

  // ================================================================ symmetry directions
  /**
   * The symmetry directions belonging to the places of the symbol (ITA Table 2.1.3.1); lattice
   * coordinates, hexagonal axes for trigonal and hexagonal groups. Each set carries its phrases.
   */
  function D(dirs, br, enName, jaHead, jaNoun) {
    return { dirs: dirs, br: br, en: enName, along: L('along ' + enName, jaHead + 'の'),
             perp: L('perpendicular to ' + enName, jaNoun + 'に垂直な'), none: L('along ' + enName, jaHead + 'には'),
             head: L('along ' + enName, jaHead) };
  }
  function dirSets(system, n) {
    var a = it('a'), b = it('b'), c = it('c');
    var C = D([[0, 0, 1]], '[001]', c, c + ' 方向', c + ' ');
    switch (system) {
      case 'triclinic': return [null];
      case 'monoclinic': case 'orthorhombic':
        return [D([[1, 0, 0]], '[100]', a, a + ' 方向', a + ' '), D([[0, 1, 0]], '[010]', b, b + ' 方向', b + ' '), C];
      case 'tetragonal':
        return [C, D([[1, 0, 0], [0, 1, 0]], '⟨100⟩', a + L(' and ', '・') + b, a + '・' + b + ' 方向', a + '・' + b + ' '),
                D([[1, -1, 0], [1, 1, 0]], '⟨110⟩', L('the diagonals ', '対角線 ') + a + ' ± ' + b,
                  '対角線 ' + a + ' ± ' + b + ' 方向', '対角線 ' + a + ' ± ' + b + ' ')].slice(0, n);
      case 'trigonal': case 'hexagonal':
        return [C, D([[1, 0, 0], [0, 1, 0], [-1, -1, 0]], '⟨100⟩', a + ', ' + b + L(' and ', '・') + a + ' + ' + b,
                     a + '・' + b + '・' + a + ' + ' + b + ' 方向', a + '・' + b + '・' + a + ' + ' + b + ' '),
                D([[1, -1, 0], [1, 2, 0], [-2, -1, 0]], '⟨1-10⟩', a + ' − ' + b + ', ' + a + ' + 2' + b + L(' and ', '・') + '2' + a + ' + ' + b,
                  a + ' − ' + b + '・' + a + ' + 2' + b + '・2' + a + ' + ' + b + ' 方向', a + ' − ' + b + '・' + a + ' + 2' + b + '・2' + a + ' + ' + b + ' ')
               ].slice(0, n);
      default: // cubic
        return [D([[1, 0, 0], [0, 1, 0], [0, 0, 1]], '⟨100⟩', a + ', ' + b + L(' and ', '・') + c, a + '・' + b + '・' + c + ' 方向', a + '・' + b + '・' + c + ' '),
                D([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], '⟨111⟩', L('the body diagonals', '体対角線'), '体対角線方向', '体対角線'),
                D([[1, -1, 0], [1, 1, 0], [0, 1, -1], [0, 1, 1], [-1, 0, 1], [1, 0, 1]], '⟨110⟩', L('the face diagonals', '面対角線'), '面対角線方向', '面対角線')
               ].slice(0, n);
    }
  }

  // ================================================================ analysis of a symbol
  function parallel(u, v) { return SG.vlen(SG.vcross(u, v)) < 1e-6 * SG.vlen(u) * SG.vlen(v); }
  function pushU(arr, x) { if (arr.indexOf(x) < 0) arr.push(x); }
  /**
   * Split the full symbol of g into the lattice letter and one part per symmetry direction; find
   * the symmetry elements (from SG.findElements) that belong to each direction.
   */
  function analyse(g, els) {
    var tok = g.full.split(' '), letter = tok[0], places = tok.slice(1);
    var sets = dirSets(g.system, places.length), A = g.A, Ait = SG.mtrans(SG.minv(A));
    var parts = places.map(function (t, i) {
      var sl = t.indexOf('/'), axis = null, plane = null;
      if (sl >= 0) { axis = t.slice(0, sl); plane = t.slice(sl + 1); }
      else if (/^[a-z]$/.test(t)) plane = t; else axis = t;
      return { k: i + 1, tok: t, axis: axis, plane: plane, set: sets[i], ids: [], lineKinds: [], planeKinds: [], glide: null, glideFirst: false };
    });
    els.forEach(function (e) {
      var v = e.shape === 'line' ? SG.mvec(A, e.u) : e.shape === 'plane' ? SG.mvec(Ait, e.normal) : null;
      parts.forEach(function (p) {
        if (!p.set) {                                   // triclinic: 1̄ means the centres of symmetry
          if (p.axis === '-1' && e.shape === 'point') p.ids.push(e.id);
          return;
        }
        if (!v) return;
        for (var j = 0; j < p.set.dirs.length; j++) {
          if (!parallel(v, SG.mvec(A, p.set.dirs[j]))) continue;
          p.ids.push(e.id);
          if (e.shape === 'line') pushU(p.lineKinds, e.sym);
          else {
            pushU(p.planeKinds, e.sym);
            // the glide vector of the named plane, preferably for the first direction of the set
            if (e.sym === p.plane && e.glides && e.glides.length && (!p.glide || (j === 0 && !p.glideFirst))) {
              p.glide = e.glides; p.glideFirst = j === 0;
            }
          }
          break;
        }
      });
    });
    return { letter: letter, parts: parts };
  }

  /** glide vector in words: [0, ½, ½] -> (b + c)/2 */
  function vecText(v) {
    var nz = [0, 1, 2].filter(function (i) { return Math.abs(v[i]) > 1e-6; });
    if (!nz.length) return '0';
    var q = Math.abs(v[nz[0]]);
    if (!nz.every(function (i) { return Math.abs(Math.abs(v[i]) - q) < 1e-6; })) return SG.fmtVec(v);
    var den = Math.round(1 / q);
    if (Math.abs(den * q - 1) > 1e-6) return SG.fmtVec(v);
    var s = '';
    nz.forEach(function (i, k) { s += (v[i] < 0 ? (k ? ' − ' : '−') : (k ? ' + ' : '')) + it('abc'[i]); });
    return '<span class="nw">' + (nz.length > 1 ? '(' + s + ')' : s) + (den > 1 ? '/' + den : '') + '</span>';
  }

  // ================================================================ sentences for one part
  function axisText(ax, S) {
    if (!S) return ax === '-1' ? L('Centres of symmetry: inversion through a point.', '対称心：点を中心とする反転。')
                               : L('No symmetry besides the lattice translations.', '格子並進以外の対称性はない。');
    if (ax === '1') return L('No symmetry element ' + S.none + ' — the 1 only holds the place.', S.none + '対称要素がない（1 は位置を埋める記号）。');
    var m = /^(-?)(\d)(?:_(\d))?$/.exec(ax);
    if (!m) return hm(ax);
    var n = +m[2], deg = 360 / n;
    if (m[1]) {
      var extra = n === 6 ? L(' The same as 3/m.', '3/m と同じ。') : n === 3 ? L(' It includes a centre of symmetry.', '対称心を含む。') : '';
      return L(hm(ax) + ' rotoinversion axes ' + S.along + ': rotation by ' + deg + '° followed by inversion through a point on the axis.' + extra,
               S.along + ' ' + hm(ax) + ' 回反軸：' + deg + '° 回転したあと軸上の点で反転。' + extra);
    }
    if (m[3]) {
      var f = frac(+m[3], n);
      return L(hm(ax) + ' screw axes ' + S.along + ': rotation by ' + deg + '° combined with a shift of ' + f + ' of the lattice period along the axis.',
               S.along + ' ' + hm(ax) + ' らせん軸：' + deg + '° 回転しながら、軸方向に格子周期の ' + f + ' 進む。');
    }
    return L(n + '-fold rotation axes ' + S.along + ': rotation by ' + deg + '°.', S.along + ' ' + n + ' 回回転軸：' + deg + '° 回転。');
  }
  function planeText(pl, S, glide) {
    var v = glide && glide[0] ? vecText(glide[0]) : null;
    switch (pl) {
      case 'm': return L('Mirror planes ' + S.perp + '.', S.perp + '鏡映面。');
      case 'a': case 'b': case 'c':
        v = v || it(pl) + '/2';
        return L(it(pl) + ' glide planes ' + S.perp + ': reflection followed by a shift of ' + v + '.',
                 S.perp + ' ' + it(pl) + ' 映進面（軸映進）：鏡映したあと ' + v + ' 並進。');
      case 'n':
        v = v || L('half a diagonal', '対角線の 1/2');
        return L(it('n') + ' glide planes (diagonal glide) ' + S.perp + ': reflection followed by a shift of ' + v + '.',
                 S.perp + ' ' + it('n') + ' 映進面（対角映進）：鏡映したあと ' + v + ' 並進。');
      case 'd':
        v = v || L('a quarter of a diagonal', '対角線の 1/4');
        return L(it('d') + ' glide planes (diamond glide) ' + S.perp + ': reflection followed by a shift of ' + v + ', a quarter of a diagonal.',
                 S.perp + ' ' + it('d') + ' 映進面（ダイヤモンド映進）：鏡映したあと対角線の 1/4、' + v + ' 並進。');
      case 'e':
        var two = glide && glide.length > 1 ? vecText(glide[0]) + L(' and ', ' と ') + vecText(glide[1]) : L('two axis directions', '2つの軸方向');
        return L(it('e') + ' glide planes (double glide) ' + S.perp + ': each plane is two glide planes at once, with shifts ' + two + '.',
                 S.perp + ' ' + it('e') + ' 映進面（二重映進）：1枚の面が ' + two + ' の2種類の映進を兼ねる。');
    }
    return hm(pl);
  }

  // ================================================================ lattice letters
  function latName(l) {
    return {
      P: L('Primitive lattice', '単純格子'), A: L('A-centred lattice', 'A 底心格子'), B: L('B-centred lattice', 'B 底心格子'),
      C: L('C-centred lattice', 'C 底心格子'), I: L('Body-centred lattice', '体心格子'), F: L('Face-centred lattice', '面心格子'),
      R: L('Rhombohedral lattice', '菱面体格子')
    }[l];
  }
  function latText(l, system) {
    var hexFam = system === 'trigonal' || system === 'hexagonal';
    function face(x, f, v) {
      return L('A lattice point also at the centre of the faces perpendicular to ' + it(x) + ' (the ' + f + ' faces), +(' + v + '). Two per cell.',
               it(x) + ' に垂直な面（' + f + ' 面）の中心にも格子点 +(' + v + ') があり、1 胞に 2 個。');
    }
    switch (l) {
      case 'P': return L('P for primitive: lattice points only at the corners of the cell, one per cell.' + (hexFam ? ' In the trigonal and hexagonal systems this is the hexagonal lattice.' : ''),
                         'P は primitive（基本）の頭文字。格子点は単位胞の頂点だけで、1 胞に 1 個。' + (hexFam ? '三方・六方晶系ではこれが六方格子。' : ''));
      case 'A': return face('a', it('bc'), '0, ½, ½');
      case 'B': return face('b', it('ca'), '½, 0, ½');
      case 'C': return face('c', it('ab'), '½, ½, 0');
      case 'I': return L('I for German <i lang="de">innenzentriert</i>: a lattice point also at the centre of the cell, +(½, ½, ½). Two per cell.',
                         'I はドイツ語 <i lang="de">innenzentriert</i>（内部中心）の頭文字。胞の中心にも格子点 +(½, ½, ½) があり、1 胞に 2 個。');
      case 'F': return L('F for face: lattice points also at the centres of all six faces, +(0, ½, ½), (½, 0, ½), (½, ½, 0). Four per cell.',
                         'F は face（面）の頭文字。6 つの面すべての中心にも格子点 +(0, ½, ½), (½, 0, ½), (½, ½, 0) があり、1 胞に 4 個。');
      case 'R': return L('R for rhombohedral: the primitive cell is a rhombohedron (' + it('a') + ' = ' + it('b') + ' = ' + it('c') + ', α = β = γ). On the hexagonal axes used here there are lattice points also at +(⅔, ⅓, ⅓) and (⅓, ⅔, ⅔): three per cell, at heights 0, ⅓ and ⅔.',
                         'R は rhombohedral（菱面体）の頭文字。基本単位胞は菱面体（' + it('a') + ' = ' + it('b') + ' = ' + it('c') + ', α = β = γ）。ここで使う六方軸では +(⅔, ⅓, ⅓), (⅓, ⅔, ⅔) にも格子点があり、1 胞に 3 個が高さ 0, ⅓, ⅔ に並ぶ。');
    }
    return '';
  }

  /** small drawing of the unit cell with its lattice points (inline SVG, styled by CSS) */
  var CENT = {
    P: [], A: [[0, 0.5, 0.5]], B: [[0.5, 0, 0.5]], C: [[0.5, 0.5, 0]], I: [[0.5, 0.5, 0.5]],
    F: [[0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]], R: [[2 / 3, 1 / 3, 1 / 3], [1 / 3, 2 / 3, 2 / 3]]
  };
  function latticeSVG(l, size) {
    var hex = l === 'R', big = size >= 80;
    var basis = hex ? [[1, 0, 0], [-0.5, 0.8660254, 0], [0, 0, 1.55]] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    var ph = 22 * Math.PI / 180, th = 17 * Math.PI / 180;
    var sp = Math.sin(ph), cp = Math.cos(ph), st = Math.sin(th), ct = Math.cos(th);
    function cart(f) { return [0, 1, 2].map(function (i) { return f[0] * basis[0][i] + f[1] * basis[1][i] + f[2] * basis[2][i]; }); }
    function prj(f) { var c = cart(f); return [-c[0] * sp + c[1] * cp, c[0] * st * cp + c[1] * st * sp - c[2] * ct, c[0] * ct * cp + c[1] * ct * sp + c[2] * st]; }
    var corners = [];
    for (var i = 0; i < 8; i++) corners.push([i & 1, (i >> 1) & 1, (i >> 2) & 1]);
    var P = corners.map(prj), hid = 0;
    P.forEach(function (p, i) { if (p[2] < P[hid][2]) hid = i; });
    var xs = P.map(function (p) { return p[0]; }), ys = P.map(function (p) { return p[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var pad = big ? 0.2 : 0.1, W = x1 - x0 + 2 * pad, H = y1 - y0 + 2 * pad, s = size / Math.max(W, H);
    function X(p) { return ((p[0] - x0 + pad) * s + (size - W * s) / 2).toFixed(1); }
    function Y(p) { return ((p[1] - y0 + pad) * s + (size - H * s) / 2).toFixed(1); }
    var out = '<svg class="lat" viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" aria-hidden="true">';
    // centred faces
    var fi = { A: 0, B: 1, C: 2 }[l];
    if (fi !== undefined) [0, 1].forEach(function (v) {
      var q = corners.map(function (c, k) { return k; }).filter(function (k) { return corners[k][fi] === v; });
      var ord = [q[0], q[1], q[3], q[2]];
      out += '<polygon class="face" points="' + ord.map(function (k) { return X(P[k]) + ',' + Y(P[k]); }).join(' ') + '"/>';
    });
    // edges (those at the hidden corner dashed)
    for (i = 0; i < 8; i++) for (var j = i + 1; j < 8; j++) {
      var d = i ^ j; if (d !== 1 && d !== 2 && d !== 4) continue;
      out += '<line class="ed' + (i === hid || j === hid ? ' hid' : '') + '" x1="' + X(P[i]) + '" y1="' + Y(P[i]) + '" x2="' + X(P[j]) + '" y2="' + Y(P[j]) + '"/>';
    }
    // R: drop lines show the heights ⅓ and ⅔
    if (hex) CENT.R.forEach(function (c) {
      var t = prj(c), f = prj([c[0], c[1], 0]);
      out += '<line class="drop" x1="' + X(t) + '" y1="' + Y(t) + '" x2="' + X(f) + '" y2="' + Y(f) + '"/><circle class="foot" cx="' + X(f) + '" cy="' + Y(f) + '" r="' + (big ? 2 : 1.4) + '"/>';
    });
    // lattice points, far ones first
    var pts = corners.map(function (c) { return { f: c, cen: false }; });
    CENT[l].forEach(function (c) {
      for (var t = 0; t < 8; t++) {
        var f = [c[0] + (t & 1), c[1] + ((t >> 1) & 1), c[2] + ((t >> 2) & 1)];
        if (f.every(function (x) { return x <= 1 + 1e-9; }) && [0, 1, 2].every(function (k) { return (t >> k & 1) === 0 || c[k] === 0; })) pts.push({ f: f, cen: true });
      }
    });
    pts.forEach(function (p) { p.p = prj(p.f); });
    pts.sort(function (a, b) { return a.p[2] - b.p[2]; });
    pts.forEach(function (p) {
      out += '<circle class="' + (p.cen ? 'lc' : 'lp') + '" cx="' + X(p.p) + '" cy="' + Y(p.p) + '" r="' + ((p.cen ? 3.4 : 2.5) * (big ? 1.25 : 1)) + '"/>';
    });
    if (big) {
      // axis names at the middle of the edges from the origin
      ['a', 'b', 'c'].forEach(function (nm, k) {
        var m = [0, 0, 0]; m[k] = 0.5;
        var p = prj(m), o = k === 2 ? [-9, 3] : k === 0 ? [-8, 9] : [0, 13];
        out += '<text class="lt" x="' + (+X(p) + o[0]) + '" y="' + (+Y(p) + o[1]) + '">' + nm + '</text>';
      });
      if (hex) CENT.R.forEach(function (c, k) {
        var p = prj(c);
        out += '<text class="lh" x="' + (+X(p) + 6) + '" y="' + (+Y(p) - 4) + '">' + (k ? '⅔' : '⅓') + '</text>';
      });
    }
    return out + '</svg>';
  }

  // ================================================================ the panel for one group
  function annotated(parts) {
    return '<div class="hmparts">' + parts.map(function (p) {
      return '<span class="hp' + (p.dim ? ' dim' : '') + '"' + (p.k != null ? ' data-k="' + p.k + '"' : '') + '>' +
        '<span class="hs">' + SG.hmHTML(p.s) + '</span><span class="hc">' + p.cap + '</span>' +
        (p.cap2 ? '<span class="hc2">' + p.cap2 + '</span>' : '') + '</span>';
    }).join('') + '</div>';
  }
  /** point group of the space group read off its symbol: P4_2/mnm -> 4/mmm */
  function pgFromSymbol(g) {
    var s = g.hm.slice(1).replace(/_\d/g, '').replace(/[abcdne]/g, 'm');
    if (g.system === 'trigonal' || g.system === 'hexagonal') s = s.replace(/(^|[^-])1/g, '$1');
    return s;
  }
  function ordinal(k) {
    if (I18N.get() === 'ja') return k + ' 番目';
    var t = k % 100, u = k % 10;
    return k + (t >= 11 && t <= 13 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th');
  }
  function schPG(s) {
    var m = /^([A-Z])([0-9a-z]*)/.exec(s);
    return m ? '<span class="hm"><i>' + m[1] + '</i>' + (m[2] ? '<sub>' + m[2] + '</sub>' : '') + '</span>' : s;
  }
  function rowsHTML(info, g, interactive) {
    var h = '<div class="symrows">';
    h += '<div class="sr lat-row" data-k="0"><div class="srs hm">' + SG.hmHTML(info.letter) + '</div><div class="srt">' +
         '<div class="srh">' + L('Lattice', '格子') + '</div><b>' + latName(info.letter) + '</b> — ' + latText(info.letter, g.system) +
         '</div>' + latticeSVG(info.letter, 58) + '</div>';
    info.parts.forEach(function (p) {
      var act = interactive && p.ids.length > 0;
      h += '<div class="sr' + (act ? ' act' : '') + (p.axis === '1' && !p.plane && p.set ? ' dim' : '') + '" data-k="' + p.k + '"' +
           (act ? ' role="button" tabindex="0" aria-pressed="false"' : '') + '>' +
           '<div class="srs hm">' + SG.hmHTML(p.tok) + '</div><div class="srt">' +
           '<div class="srh">' + (p.set ? SG.hmHTML(p.set.br) + ' · ' + p.set.head : L('no special direction', '特別な方向なし')) +
           (act ? '<span class="eye" aria-hidden="true">◉</span>' : '') + '</div>';
      if (p.axis) h += '<div>' + axisText(p.axis, p.set) + '</div>';
      if (p.plane) h += '<div>' + planeText(p.plane, p.set, p.glide) + '</div>';
      var named = [p.axis, p.plane];
      var more = p.lineKinds.concat(p.planeKinds).filter(function (s) { return named.indexOf(s) < 0; });
      if (more.length) {
        h += '<div class="more">' + L('Also ' + p.set.along + ': ', 'この方向にはほかに ') +
             more.map(function (s) { return hm(s); }).join(L(', ', '、')) +
             L(' — the symbol names one axis and one plane per direction.', ' もある（記号には軸と面を1つずつ書く）。') + '</div>';
      }
      h += '</div></div>';
    });
    return h + '</div>';
  }
  function panelHTML(info, g) {
    var parts = [{ s: info.letter, cap: L('lattice', '格子'), k: 0 }].concat(info.parts.map(function (p) {
      return { s: p.tok, cap: p.set ? SG.hmHTML(p.set.br) : '—', k: p.k, dim: p.axis === '1' && !p.plane && !!p.set };
    }));
    var h = annotated(parts) + rowsHTML(info, g, true) + '<ul class="symnotes">';
    // full symbol -> short symbol
    var full = g.full.replace(/ /g, '');
    if (full !== g.hm) {
      var why = [], main = g.system === 'tetragonal' || g.system === 'hexagonal';
      if (g.system === 'monoclinic') why.push(L('the 1s are left out', '1 を省く'));
      else {
        why.push(L('where a place has both, only the plane is written', '軸と面の両方がある位置では面だけを書く'));
        if (main && info.parts[0].plane) why.push(L('the main axis is kept', 'ただし主軸は残す'));
      }
      h += '<li>' + L('Short symbol ', '短縮記号 ') + hm(g.hm) + L(': ', '：') + why.join(L('; ', '、')) + L('.', '。') + '</li>';
    }
    // point group
    var pg = pgFromSymbol(g);
    h += '<li>' + L('Point group: ', '点群：') + hm(g.hm) + ' → ' + hm(pg) + (pg !== g.pg ? ' = ' + hm(g.pg) : '') +
         L(' (drop the lattice letter, screw axes → rotation axes, glide planes → m).', '（格子記号を除き、らせん軸を回転軸に、映進面を m に置き換える）。') + '</li>';
    var hasSG = /_|[abcdne]/.test(g.hm.slice(1));
    h += '<li>' + (hasSG ? L('Screw axes or glide planes in the symbol: non-symmorphic.', '記号にらせん軸か映進面があるので非共型。')
                         : L('No screw axes or glide planes in the symbol: symmorphic.', '記号にらせん軸も映進面もないので共型。')) + '</li>';
    var sm = /^(.+)\^(\d+)$/.exec(g.sch);
    if (sm) h += '<li>' + L('Schoenflies ', 'シェーンフリース記号 ') + '<span class="hm">' + SG.schHTML(g.sch) + '</span>' +
                 L(': the ' + ordinal(+sm[2]) + ' space group of point group ', '：点群 ') + schPG(sm[1]) +
                 L('.', ' に属する ' + ordinal(+sm[2]) + 'の空間群。') + '</li>';
    return h + '</ul>';
  }

  // ================================================================ the guide
  function sec(id, title, body) { return '<section id="g-' + id + '"><h3>' + title + '</h3>' + body + '</section>'; }
  function P(h) { return '<p>' + h + '</p>'; }
  function UL(items) { return '<ul>' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; }
  function TABLE(head, rows, cls) {
    return '<div class="gtw"><table class="gtable' + (cls ? ' ' + cls : '') + '"><thead><tr>' + head.map(function (x) { return '<th>' + x + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div>';
  }
  function BR(list) { return list.map(function (s) { return '<span class="br">' + SG.hmHTML(s) + '</span>'; }).join(' '); }
  var SECTIONS = [
    ['parts', 'How a symbol is built', '記号のしくみ'],
    ['lattice', 'Lattice letters: P, A, B, C, I, F, R', '格子の記号：P・A・B・C・I・F・R'],
    ['dirs', 'Places and directions', '記号の位置と方向'],
    ['elems', 'Symbols of symmetry elements', '対称要素の記号'],
    ['short', 'Full and short symbols', '完全記号と短縮記号'],
    ['choice', 'Several elements along one direction', '同じ方向に複数の要素があるとき'],
    ['pg', 'Reading the point group', '記号から点群を読む'],
    ['sch', 'Schoenflies symbols and the numbers', 'シェーンフリース記号と番号']
  ];

  function guideHTML(getGroup) {
    var h = '<nav class="gtoc">' + SECTIONS.map(function (s) { return '<button data-sec="g-' + s[0] + '">' + L(s[1], s[2]) + '</button>'; }).join('') + '</nav>';
    function title(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i][0] === id) return L(SECTIONS[i][1], SECTIONS[i][2]); }
    var a = it('a'), b = it('b'), c = it('c');

    // ---- 1. how a symbol is built
    var g62 = getGroup(62), info62 = analyse(g62, SG.findElements(g62));
    h += sec('parts', title('parts'),
      P(L('A Hermann–Mauguin (international) space-group symbol is one capital letter for the <b>lattice</b>, followed by up to three entries for the <b>symmetry directions</b> of the crystal system. Each entry names the axis parallel to its direction and the plane perpendicular to it, written <i>axis</i>/<i>plane</i> when there are both. Which direction each place stands for is fixed for every crystal system, so the place of an entry tells you its direction.',
          '空間群のヘルマン–モーガン記号（国際記号）は、<b>格子</b>を表す大文字1つと、その晶系の<b>対称方向</b>ごとの記号（最大3つ）を並べたものです。各位置には、その方向に平行な軸と、その方向に垂直な面を書き、両方あるときは「軸/面」と書きます。どの位置がどの方向を表すかは晶系ごとに決まっているので、記号の位置を見れば方向がわかります。')) +
      '<div class="gex"><div class="gexh">' + GO(62, true) + L(' — full symbol ', ' — 完全記号 ') + hm(g62.full) + '</div>' +
      annotated([{ s: 'P', cap: L('lattice', '格子') }, { s: '2_1/n', cap: '[100]' }, { s: '2_1/m', cap: '[010]' }, { s: '2_1/a', cap: '[001]' }]) +
      rowsHTML(info62, g62, false) + '</div>' +
      '<div class="gex"><div class="gexh">' + GO(225, true) + L(' — full symbol ', ' — 完全記号 ') + hm(getGroup(225).full) + '</div>' +
      annotated([{ s: 'F', cap: L('lattice', '格子'), cap2: L('face-centred', '面心') },
                 { s: '4/m', cap: '⟨100⟩', cap2: L('cube edges', '立方体の稜') },
                 { s: '-3', cap: '⟨111⟩', cap2: L('body diagonals', '体対角線') },
                 { s: '2/m', cap: '⟨110⟩', cap2: L('face diagonals', '面対角線') }]) +
      P(L('The group of rock salt and copper: fourfold axes with perpendicular mirror planes along the cube edges, ' + hm('-3') + ' axes along the body diagonals, twofold axes with perpendicular mirror planes along the face diagonals.',
          '岩塩や銅の空間群です。立方体の稜の方向に4回軸とそれに垂直な鏡映面、体対角線方向に ' + hm('-3') + ' 軸、面対角線方向に2回軸とそれに垂直な鏡映面があります。')) + '</div>');

    // ---- 2. lattice letters
    var cards = [
      ['P', L('all crystal systems', 'すべての晶系'), 1],
      ['A', L('orthorhombic (Nos. 38–41)', '直方晶系（No. 38–41）'), 2],
      ['B', L('not in standard symbols', '標準の記号には現れない'), 2],
      ['C', L('monoclinic, orthorhombic', '単斜・直方晶系'), 2],
      ['I', L('orthorhombic, tetragonal, cubic', '直方・正方・立方晶系'), 2],
      ['F', L('orthorhombic, cubic', '直方・立方晶系'), 4],
      ['R', L('trigonal only (7 groups)', '三方晶系のみ（7個）'), 3]
    ];
    var cv = { A: ['0, ½, ½'], B: ['½, 0, ½'], C: ['½, ½, 0'], I: ['½, ½, ½'], F: ['0, ½, ½', '½, 0, ½', '½, ½, 0'], R: ['⅔, ⅓, ⅓', '⅓, ⅔, ⅔'] };
    var BL = function (x) { return '<span class="bl">' + x + '</span>'; };
    var bravais = [
      [L('Triclinic', '三斜'), BL('aP'), '', '', '', ''],
      [L('Monoclinic', '単斜'), BL('mP'), BL('mS') + ' (' + it('C') + ')', '', '', ''],
      [L('Orthorhombic', '直方'), BL('oP'), BL('oS') + ' (' + it('C') + ', ' + it('A') + ')', BL('oI'), BL('oF'), ''],
      [L('Tetragonal', '正方'), BL('tP'), '', BL('tI'), '', ''],
      [L('Trigonal', '三方'), BL('hP'), '', '', '', BL('hR')],
      [L('Hexagonal', '六方'), BL('hP'), '', '', '', ''],
      [L('Cubic', '立方'), BL('cP'), '', BL('cI'), BL('cF'), '']
    ].map(function (r) { return r.map(function (x, i) { return i && !x ? '<span class="no">–</span>' : x; }); });
    h += sec('lattice', title('lattice'),
      P(L('The first letter tells where the lattice points lie in the conventional unit cell. The cell is chosen so that its edges follow the symmetry of the crystal; for some lattices that cell is larger than the smallest (primitive) cell and has lattice points besides its corners — it is <b>centred</b>.',
          '最初の大文字は、慣用単位胞の中で格子点がどこにあるかを表します。単位胞は結晶の対称性に合わせて軸をとるので、格子によっては最小の胞（基本単位胞）より大きくなり、頂点以外にも格子点が入ります。これを<b>複合格子</b>（中心化した格子）といいます。')) +
      '<div class="latcards">' + cards.map(function (x) {
        return '<div class="latcard">' + latticeSVG(x[0], 104) + '<div><div class="lch"><span class="hm">' + it(x[0]) + '</span> ' + latName(x[0]) + '</div>' +
          '<div class="lcv">' + (x[0] === 'P' ? L('corners only', '頂点のみ') : '+' + cv[x[0]].map(function (v) { return '<span class="nw">(' + v + ')</span>'; }).join(', ')) + '</div>' +
          '<div class="lcn">' + L(x[2] + ' lattice point' + (x[2] > 1 ? 's' : '') + ' per cell', '1 胞に ' + x[2] + ' 個') + ' · ' + x[1] + '</div></div></div>';
      }).join('') + '</div>' +
      P(L('The names: <b>P</b> primitive; <b>A</b>, <b>B</b>, <b>C</b> for the face perpendicular to ' + a + ', ' + b + ' or ' + c + ' that is centred; <b>I</b> from German <i lang="de">innenzentriert</i> (body-centred); <b>F</b> face-centred; <b>R</b> rhombohedral.',
          '名前の由来：<b>P</b> は primitive（基本）、<b>A</b>・<b>B</b>・<b>C</b> は中心化した面に垂直な軸 ' + a + '・' + b + '・' + c + '、<b>I</b> はドイツ語 <i lang="de">innenzentriert</i>（体心）、<b>F</b> は face-centred（面心）、<b>R</b> は rhombohedral（菱面体）です。')) +
      '<h4>' + L('P or R? The two lattices of the trigonal system', 'P か R か ― 三方晶系の2つの格子') + '</h4>' +
      P(L('Trigonal groups come with two different lattices. <b>P</b> is the hexagonal lattice, the same one the hexagonal groups have (Bravais lattice hP). <b>R</b> is a lattice whose primitive cell is a rhombohedron, with ' + a + ' = ' + b + ' = ' + c + ' and α = β = γ (hR). Seen down the threefold axis, its lattice points occupy the three different sites of the hexagonal net in turn, at heights 0, ⅓ and ⅔ — like the stacking A, B, C of close-packed layers. This arrangement keeps a threefold axis but not a sixfold one, so R occurs only in the trigonal system.',
          '三方晶系の空間群には2種類の格子があります。<b>P</b> は六方晶系と同じ六方格子（ブラベー格子 hP）です。<b>R</b> は基本単位胞が菱面体（' + a + ' = ' + b + ' = ' + c + '、α = β = γ）になる別の格子です（hR）。3回軸の方向から見ると、格子点は六方格子の網目の3種類の位置を高さ 0, ⅓, ⅔ で順にたどります（最密充填の A, B, C の積み重ねと同じ）。この並び方は3回軸を保ちますが6回軸とは両立しないので、R は三方晶系にだけ現れます。')) +
      P(L('As in the International Tables, this site describes the R groups on hexagonal axes. That cell is three times the primitive one and contains three lattice points — the extra two are the centring +(⅔, ⅓, ⅓), (⅓, ⅔, ⅔). The seven R groups: ',
          'このサイトでは国際表の標準どおり、R の空間群も六方軸で表します。この胞は基本単位胞の3倍の大きさで格子点を3つ含み、追加の2点が +(⅔, ⅓, ⅓), (⅓, ⅔, ⅔) です。R の空間群は次の7個です：') +
        GOs([146, 148, 155, 160, 161, 166, 167]) + L('.', '。')) +
      '<h4>' + L('Which combinations exist: the 14 Bravais lattices', 'どの組み合わせがあるか ― 14 のブラベー格子') + '</h4>' +
      TABLE([L('Crystal system', '晶系'), 'P', it('A') + ', ' + it('B') + ', ' + it('C'), 'I', 'F', 'R'], bravais, 'bravais') +
      UL([
        L('Tetragonal C is tetragonal P described with a cell turned by 45° and half as large; tetragonal F is likewise tetragonal I. So only P and I are used.',
          '正方晶系の C は、軸を 45° 回して半分の大きさの胞をとると P と同じ格子になります。同様に正方晶系の F は I と同じです。そのため P と I だけを使います。'),
        L('Centring only one pair of faces (A, B or C) would destroy the threefold axes along the body diagonals of a cube, so cubic lattices are P, I or F.',
          '立方晶系で1組の面だけ（A, B, C）を中心化すると、体対角線方向の3回軸が成り立たなくなります。そのため立方晶系は P, I, F だけです。'),
        L('A body-centred or face-centred monoclinic cell becomes C-centred when other axes are chosen, so the standard monoclinic symbols use only P and C.',
          '単斜晶系の I や F は、軸のとり方を変えると C になります。そのため単斜晶系の標準の記号は P と C だけです。'),
        L('Centring a hexagonal cell would break its sixfold axis; the only other lattice of the hexagonal family is the rhombohedral one.',
          '六方格子を中心化すると6回軸が保てません。六方晶族でほかにありうる格子は菱面体格子だけです。'),
        L('B does not occur in standard symbols; it appears only when the axes are relabelled.',
          'B は標準設定の記号には現れず、軸の名前を付け替えたときにだけ使います。'),
        L('The Bravais-lattice symbol shown in the information panel combines the crystal family — a (anorthic, i.e. triclinic), m, o, t, h, c — with the centring; S stands for any one-face centring (A, B or C).',
          '情報パネルのブラベー格子の記号は、晶族の文字 a（anorthic＝三斜）, m, o, t, h, c と中心化の文字を組み合わせたものです。S は1組の面の中心化（A, B, C のどれか）をまとめて表します。')
      ]));

    // ---- 3. places and directions
    var rows = [
      [L('Triclinic', '三斜'), L('none', 'なし'), '', '', GOs([1, 2])],
      [L('Monoclinic', '単斜') + '<br><span class="sm">' + L('unique axis ', '主軸 ') + b + '</span>', BR(['[100]']), BR(['[010]']), BR(['[001]']), hm('P 1 2_1/c 1') + ' = ' + GO(14)],
      [L('Orthorhombic', '直方'), BR(['[100]']), BR(['[010]']), BR(['[001]']), GOs([62, 36])],
      [L('Tetragonal', '正方'), BR(['[001]']), BR(['[100]', '[010]']), BR(['[1-10]', '[110]']), GOs([136, 141])],
      [L('Trigonal (P)', '三方（P）') + ', ' + L('hexagonal', '六方'), BR(['[001]']), BR(['[100]', '[010]', '[-1-10]']), BR(['[1-10]', '[120]', '[-2-10]']), GOs([152, 157, 194])],
      [L('Trigonal (R)', '三方（R）'), BR(['[001]']), BR(['[100]', '[010]', '[-1-10]']), '', GOs([160, 167])],
      [L('Cubic', '立方'), BR(['[100]', '[010]', '[001]']), BR(['[111]', '[1-1-1]', '[-11-1]', '[-1-11]']), BR(['[1-10]', '[110]', '[01-1]', '[011]', '[-101]', '[101]']), GOs([205, 225, 230])]
    ].map(function (r) { return r.map(function (x, i) { return i && i < 4 && !x ? '<span class="no">–</span>' : x; }); });
    h += sec('dirs', title('dirs'),
      P(L('After the lattice letter, each place belongs to one symmetry direction — or to a set of directions that the symmetry carries into each other. Directions of trigonal and hexagonal groups refer to hexagonal axes.',
          '格子記号のあとの各位置は、それぞれ1つの対称方向（または対称操作で互いに移り合う方向の組）に対応します。三方・六方晶系の方向は六方軸で表します。')) +
      TABLE([L('Crystal system', '晶系'), L('1st place', '1番目'), L('2nd place', '2番目'), L('3rd place', '3番目'), L('Examples', '例')], rows, 'dirs') +
      UL([
        L('A 1 means that nothing but the identity belongs to that direction; it keeps the other entries in their places. ' + GO(150) + ' has its twofold axes along ' + a + ', ' + GO(149) + ' along ' + a + ' − ' + b + ': two different groups.',
          '1 は「その方向には対称要素がない」ことを表し、ほかの記号を正しい位置に置くために書きます。' + GO(150) + ' は2回軸が ' + a + ' 方向、' + GO(149) + ' は ' + a + ' − ' + b + ' 方向にある別の空間群です。'),
        L('The crystal system can be read off the symbol: 4 or ' + hm('-4') + ' first — tetragonal; 3 or ' + hm('-3') + ' first — trigonal; 6 or ' + hm('-6') + ' first — hexagonal; 3 or ' + hm('-3') + ' in the second place — cubic; three entries with only 2, m and glides — orthorhombic; a single entry (short symbol) — monoclinic; 1 or ' + hm('-1') + ' — triclinic.',
          '記号から晶系がわかります。1番目が 4 か ' + hm('-4') + ' なら正方、3 か ' + hm('-3') + ' なら三方、6 か ' + hm('-6') + ' なら六方、2番目が 3 か ' + hm('-3') + ' なら立方、2 と m・映進面だけが3つ並べば直方、（短縮記号で）1つだけなら単斜、1 か ' + hm('-1') + ' なら三斜です。'),
        L('That is why the ' + hm('-3') + ' in ' + GO(200) + ' matters: without it the symbol would read ' + GO(47) + ', an orthorhombic group. The same goes for ' + GO(205) + ' (cubic) and ' + GO(61) + ' (orthorhombic).',
          'このため ' + GO(200) + ' の ' + hm('-3') + ' は欠かせません。これがないと直方晶系の ' + GO(47) + ' になってしまいます。' + GO(205) + '（立方）と ' + GO(61) + '（直方）も同じ関係です。')
      ]));

    // ---- 4. symbols of symmetry elements
    var sw = function (cls) { return '<span class="swatch ' + cls + '"></span>'; };
    h += sec('elems', title('elems'),
      TABLE([L('Symbol', '記号'), L('Element', '対称要素'), L('Operation', '操作')], [
        [hm('1'), L('—', '—'), L('identity: no symmetry (P1, or a placeholder for an empty direction)', '恒等操作：対称性なし（P1、または空の方向の穴埋め）')],
        [hm('2') + ', ' + hm('3') + ', ' + hm('4') + ', ' + hm('6'), sw('sw-rot') + L('rotation axis', '回転軸'), L('rotation by 360°/n', '360°/n 回転')],
        [hm('2_1') + ' · ' + hm('3_1') + ' ' + hm('3_2') + ' · ' + hm('4_1') + ' ' + hm('4_2') + ' ' + hm('4_3') + ' · ' + hm('6_1') + ' … ' + hm('6_5'),
         sw('sw-screw') + L('screw axis n<sub>m</sub>', 'らせん軸 n<sub>m</sub>'),
         L('rotation by 360°/n combined with a shift of m/n of the lattice period along the axis. ' + hm('3_1') + ' and ' + hm('3_2') + ', ' + hm('4_1') + ' and ' + hm('4_3') + ', ' + hm('6_1') + ' and ' + hm('6_5') + ', ' + hm('6_2') + ' and ' + hm('6_4') + ' are mirror images (right- and left-handed).',
           '360°/n 回転しながら、軸方向に格子周期の m/n 進む。' + hm('3_1') + ' と ' + hm('3_2') + '、' + hm('4_1') + ' と ' + hm('4_3') + '、' + hm('6_1') + ' と ' + hm('6_5') + '、' + hm('6_2') + ' と ' + hm('6_4') + ' は互いに鏡像（右巻きと左巻き）。')],
        [hm('-1'), sw('sw-inv') + L('centre of symmetry', '対称心'), L('inversion through a point', '点を中心とする反転')],
        [hm('-3') + ', ' + hm('-4') + ', ' + hm('-6'), sw('sw-rotoinv') + L('rotoinversion axis', '回反軸'),
         L('rotation by 360°/n followed by inversion through a point on the axis. ' + hm('-2') + ' would be a mirror plane and is written m; ' + hm('-6') + ' is the same as 3/m.',
           '360°/n 回転したあと軸上の点で反転。' + hm('-2') + ' は鏡映面と同じなので m と書く。' + hm('-6') + ' は 3/m と同じ。')],
        [hm('m'), sw('sw-mirror') + L('mirror plane', '鏡映面'), L('reflection', '鏡映')],
        [hm('a') + ', ' + hm('b') + ', ' + hm('c'), sw('sw-glide') + L('axial glide plane', '軸映進面'),
         L('reflection followed by a shift of half a lattice vector along ' + a + ', ' + b + ' or ' + c, '鏡映したあと ' + a + '・' + b + '・' + c + ' 方向に格子ベクトルの 1/2 並進')],
        [hm('n'), sw('sw-glide') + L('diagonal glide plane', '対角映進面'),
         L('reflection followed by half a diagonal in the plane, e.g. (' + a + ' + ' + b + ')/2', '鏡映したあと面内の対角線の 1/2 並進（例 (' + a + ' + ' + b + ')/2）')],
        [hm('d'), sw('sw-glide') + L('diamond glide plane', 'ダイヤモンド映進面'),
         L('reflection followed by a quarter of a diagonal, e.g. (' + a + ' ± ' + b + ')/4. Only in F- and I-centred groups, such as diamond, ' + GO(227) + '.',
           '鏡映したあと対角線の 1/4 並進（例 (' + a + ' ± ' + b + ')/4）。ダイヤモンドの ' + GO(227) + ' のように、F 格子と I 格子の空間群にだけ現れる。')],
        [hm('e'), sw('sw-glide') + L('double glide plane', '二重映進面'),
         L('one plane that is two axial glide planes at once (e.g. ' + a + ' and ' + b + '), possible in centred cells. In use since 2002: ' + GOs([39, 41, 64, 67, 68]) + ' were formerly written Abm2, Aba2, Cmca, Cmma and Ccca.',
           '1枚の面が2種類の軸映進（例 ' + a + ' と ' + b + '）を兼ねるもの。複合格子で生じる。2002 年から使われている記号で、' + GOs([39, 41, 64, 67, 68]) + ' は以前 Abm2, Aba2, Cmca, Cmma, Ccca と書かれていた。')],
        [hm('2/m') + ', ' + hm('4_2/n') + ' …', '—', L('the axis along the direction, and the plane perpendicular to it', 'その方向に平行な軸と、それに垂直な面')]
      ], 'elems') +
      P(L('The list of symmetry elements on this site also uses g for glide planes whose shift has none of these names; g never appears in a space-group symbol.',
          'このサイトの対称要素の一覧では、どの名前にもあたらない並進をもつ映進面を g と表示します。g が空間群の記号に現れることはありません。')));

    // ---- 5. full and short symbols
    var pairs = [14, 15, 62, 64, 136, 141, 167, 194, 205, 225, 227, 230].map(function (n) {
      var r = groupRec(n); return ['<span class="gn">' + n + '</span>', hm(r.full), GO(n)];
    });
    h += sec('short', title('short'),
      P(L('The <b>full symbol</b> gives both the axis and the plane for every direction. The <b>short symbol</b>, the one normally used, leaves out what follows from the rest. For all 230 groups it is obtained with three rules:',
          '各方向について軸と面の両方を書いたものが<b>完全記号</b>、ほかから導ける部分を省いたもの（ふつう使う記号）が<b>短縮記号</b>です。230 個すべてで、短縮記号は次の3つの規則で得られます。')) +
      '<ol>' + [
        L('Where a place has an axis and a plane, keep only the plane: the planes generate the axes. ' + hm('P 2_1/n 2_1/m 2_1/a') + ' → ' + GO(62) + '.',
          '軸と面の両方がある位置では面だけを残す（面の組み合わせから軸が決まるため）。' + hm('P 2_1/n 2_1/m 2_1/a') + ' → ' + GO(62)),
        L('But keep the main axis of tetragonal and hexagonal groups: ' + hm('P 4_2/m 2_1/n 2/m') + ' → ' + GO(136) + ', ' + hm('P 6_3/m 2/m 2/c') + ' → ' + GO(194) + '.',
          'ただし正方・六方晶系の主軸（1番目）は残す：' + hm('P 4_2/m 2_1/n 2/m') + ' → ' + GO(136) + '、' + hm('P 6_3/m 2/m 2/c') + ' → ' + GO(194)),
        L('Monoclinic symbols drop the 1s and keep the axis: ' + hm('P 1 2_1/c 1') + ' → ' + GO(14) + '.',
          '単斜晶系では 1 を省き、軸は残す：' + hm('P 1 2_1/c 1') + ' → ' + GO(14))
      ].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' +
      TABLE([L('No.', 'No.'), L('Full symbol', '完全記号'), L('Short symbol', '短縮記号')], pairs, 'pairs'));

    // ---- 6. several elements along one direction
    h += sec('choice', title('choice'),
      P(L('Centring translations, and the combination of operations, often put several kinds of axes or planes along one direction. In ' + GO(15) + ', for example, twofold rotation axes alternate with 2<sub>1</sub> screw axes along ' + b + ', and ' + c + ' glide planes with ' + it('n') + ' glide planes. The symbol names one axis and one plane, chosen roughly by these priorities:',
          '中心化の並進やほかの操作との組み合わせによって、1つの方向に何種類もの軸や面が並ぶことがよくあります。たとえば ' + GO(15) + ' の ' + b + ' 方向には、2回回転軸と 2<sub>1</sub> らせん軸、' + c + ' 映進面と ' + it('n') + ' 映進面が交互に並んでいます。記号には軸と面を1つずつだけ書き、おおむね次の優先順位で選びます。')) +
      '<div class="prio"><span class="pr"><span class="lab">' + L('planes', '面') + '</span>' + hm('m') + ' &gt; ' + hm('e') + ' &gt; ' + hm('a') + ', ' + hm('b') + ', ' + hm('c') + ' &gt; ' + hm('n') +
      '</span><span class="pr"><span class="lab">' + L('axes', '軸') + '</span>' + L('rotation axes', '回転軸') + ' &gt; ' + L('screw axes', 'らせん軸') + '</span></div>' +
      P(L('An exception: ' + GO(23) + ' and ' + GO(24) + ' both have 2 and 2<sub>1</sub> axes in all three directions. The symbols tell them apart by whether the twofold rotation axes intersect (I222) or not (I2<sub>1</sub>2<sub>1</sub>2<sub>1</sub>).',
          '例外として、' + GO(23) + ' と ' + GO(24) + ' はどちらも3方向すべてに 2 と 2<sub>1</sub> の両方の軸を持っています。2回回転軸どうしが交わる（I222）か交わらない（I2<sub>1</sub>2<sub>1</sub>2<sub>1</sub>）かを記号で区別しています。')) +
      P(L('The <i>Reading the symbol</i> panel lists, for each direction, the other kinds of elements that are present.',
          '「記号の読み方」パネルでは、各方向にほかにどんな要素があるかも表示します。')));

    // ---- 7. point group
    var pgx = [14, 62, 136, 141, 186, 167, 159, 227, 230].map(function (n) {
      var r = groupRec(n), g = getGroup(n), d = pgFromSymbol(g);
      return GO(n) + ' → ' + hm(d) + (d !== r.pg ? ' = ' + hm(r.pg) : '');
    });
    h += sec('pg', title('pg'),
      P(L('Drop the lattice letter, replace every screw axis n<sub>m</sub> by the rotation axis n and every glide letter (a, b, c, n, d, e) by m: the result is the point group (crystal class) of the space group. In trigonal and hexagonal symbols the 1s are dropped as well.',
          '格子記号を取り去り、らせん軸 n<sub>m</sub> を回転軸 n に、映進面の記号（a, b, c, n, d, e）を m に置き換えると、その空間群が属する点群（晶族）になります。三方・六方晶系では 1 も省きます。')) +
      '<div class="pgx">' + pgx.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
      P(L('If the symbol contains no screw axis and no glide plane, the group is <b>symmorphic</b>; 73 of the 230 groups are. All others are non-symmorphic.',
          '記号にらせん軸も映進面もなければ<b>共型</b>（symmorphic）の空間群です。230 個のうち 73 個がこれにあたり、残りは非共型です。')));

    // ---- 8. Schoenflies
    var S = function (x, sub) { return '<span class="hm"><i>' + x + '</i>' + (sub ? '<sub>' + sub + '</sub>' : '') + '</span>'; };
    h += sec('sch', title('sch'),
      P(L('The Schoenflies symbol, such as ' + '<span class="hm">' + SG.schHTML('C2h^5') + '</span>' + ', is a point-group symbol with a serial number: it is the fifth space group of point group ' + S('C', '2h') + ', ' + GO(14) + '. The number says nothing about the lattice or the elements, which is why crystallography uses Hermann–Mauguin symbols.',
          'シェーンフリース記号（例 <span class="hm">' + SG.schHTML('C2h^5') + '</span>）は、点群の記号に通し番号を上付きでつけたものです。この例は点群 ' + S('C', '2h') + ' に属する5番目の空間群、' + GO(14) + ' を表します。番号からは格子も対称要素もわからないので、結晶学ではヘルマン–モーガン記号が標準です。')) +
      TABLE([L('Symbol', '記号'), L('Meaning', '意味')], [
        [S('C', 'n'), L('one n-fold axis (cyclic)', 'n 回軸が1本だけ（cyclic）')],
        [S('C', 'nv'), L('plus mirror planes that contain the axis (vertical)', '＋ 軸を含む鏡映面（vertical）')],
        [S('C', 'nh'), L('plus a mirror plane perpendicular to the axis (horizontal)', '＋ 軸に垂直な鏡映面（horizontal）')],
        [S('D', 'n'), L('plus n twofold axes perpendicular to the main axis (dihedral)', '＋ 主軸に垂直な n 本の2回軸（dihedral）')],
        [S('D', 'nh') + ', ' + S('D', 'nd'), L(S('D', 'n') + ' plus a horizontal mirror plane, or plus mirror planes between the twofold axes (diagonal)', S('D', 'n') + ' ＋ 水平な鏡映面、または2回軸の間を通る鏡映面（diagonal）')],
        [S('S', '4') + ', ' + S('C', '3i'), L('rotoinversion axes ' + hm('-4') + ' and ' + hm('-3'), '回反軸 ' + hm('-4') + ' と ' + hm('-3'))],
        [S('C', 'i') + ', ' + S('C', 's'), L('only a centre of symmetry / only a mirror plane', '対称心だけ／鏡映面だけ')],
        [S('T') + ', ' + S('T', 'h') + ', ' + S('T', 'd'), L('the four threefold axes of a cube (tetrahedral)', '立方体の4本の3回軸（tetrahedral）')],
        [S('O') + ', ' + S('O', 'h'), L('plus fourfold axes (octahedral)', '＋ 4回軸（octahedral）')]
      ], 'sch') +
      P(L('The numbers 1–230 run through the crystal systems — triclinic 1–2, monoclinic 3–15, orthorhombic 16–74, tetragonal 75–142, trigonal 143–167, hexagonal 168–194, cubic 195–230 — then through the point groups; within a point group they follow the Schoenflies serial numbers.',
          '空間群の番号 1–230 は晶系の順（三斜 1–2、単斜 3–15、直方 16–74、正方 75–142、三方 143–167、六方 168–194、立方 195–230）に並び、その中は点群ごと、同じ点群の中はシェーンフリース記号の通し番号の順です。')));
    return h;
  }

  global.SGN = { analyse: analyse, panelHTML: panelHTML, guideHTML: guideHTML, latticeSVG: latticeSVG, dirSets: dirSets, pgFromSymbol: pgFromSymbol };
})(window);
