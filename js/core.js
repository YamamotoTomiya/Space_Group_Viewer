/* core.js — space-group mathematics (no rendering, no DOM).
 *
 * Everything is derived from the list of symmetry operations (W, w) in
 * data/spacegroups.js: the geometric elements (axes, planes, centres), their
 * screw / glide character, orbits, site symmetries and Wyckoff letters.
 * Coordinates are fractional unless a name says "cart".
 */
(function (global) {
  'use strict';

  var EPS = 1e-6;
  var SYSTEMS = ['triclinic', 'monoclinic', 'orthorhombic', 'tetragonal', 'trigonal', 'hexagonal', 'cubic'];

  // ------------------------------------------------------------ linear algebra
  function I3() { return [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; }
  function Z3() { return [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; }
  function mmul(A, B) {
    var C = Z3();
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
      C[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    }
    return C;
  }
  function mvec(A, v) {
    return [A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2],
            A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2],
            A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]];
  }
  function mlin(A, s, B, t) { // s*A + t*B
    var C = Z3();
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) C[i][j] = s * A[i][j] + t * B[i][j];
    return C;
  }
  function mtrans(A) { return [[A[0][0], A[1][0], A[2][0]], [A[0][1], A[1][1], A[2][1]], [A[0][2], A[1][2], A[2][2]]]; }
  function det3(A) {
    return A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1])
         - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0])
         + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
  }
  function trace(A) { return A[0][0] + A[1][1] + A[2][2]; }
  function minv(A) {
    var d = det3(A), B = Z3();
    B[0][0] = (A[1][1] * A[2][2] - A[1][2] * A[2][1]) / d;
    B[0][1] = (A[0][2] * A[2][1] - A[0][1] * A[2][2]) / d;
    B[0][2] = (A[0][1] * A[1][2] - A[0][2] * A[1][1]) / d;
    B[1][0] = (A[1][2] * A[2][0] - A[1][0] * A[2][2]) / d;
    B[1][1] = (A[0][0] * A[2][2] - A[0][2] * A[2][0]) / d;
    B[1][2] = (A[0][2] * A[1][0] - A[0][0] * A[1][2]) / d;
    B[2][0] = (A[1][0] * A[2][1] - A[1][1] * A[2][0]) / d;
    B[2][1] = (A[0][1] * A[2][0] - A[0][0] * A[2][1]) / d;
    B[2][2] = (A[0][0] * A[1][1] - A[0][1] * A[1][0]) / d;
    return B;
  }
  function vadd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function vsub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function vscale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function vdot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function vcross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function vlen(a) { return Math.sqrt(vdot(a, a)); }
  function vnorm(a) { var l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function mod1(x) { x -= Math.floor(x); return (x > 1 - 1e-7 || x < 1e-7) ? 0 : x; }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function primitive(v) { // integer direction, first non-zero component positive
    var r = v.map(Math.round), g = gcd(gcd(r[0], r[1]), r[2]) || 1;
    r = r.map(function (x) { return x / g; });
    for (var i = 0; i < 3; i++) if (r[i] !== 0) { if (r[i] < 0) r = r.map(function (x) { return -x || 0; }); break; }
    return r;
  }

  // ------------------------------------------------------------ parsing
  function parseNum(s) {
    if (s.indexOf('/') >= 0) { var q = s.split('/'); return parseFloat(q[0]) / parseFloat(q[1]); }
    return parseFloat(s);
  }
  /** "x-y,x,z+1/6" -> {W, w} */
  function parseTriplet(str) {
    var W = Z3(), w = [0, 0, 0];
    var comps = str.replace(/\s+/g, '').split(',');
    for (var i = 0; i < 3; i++) {
      var re = /([+-]?)(\d+(?:\/\d+)?|\d*\.\d+)?\*?([xyz])?/g, m;
      while ((m = re.exec(comps[i])) && m[0] !== '') {
        var sign = m[1] === '-' ? -1 : 1, num = m[2] ? parseNum(m[2]) : 1;
        if (m[3]) W[i]['xyz'.indexOf(m[3])] += sign * num; else w[i] += sign * num;
      }
    }
    return { W: W, w: w };
  }

  // ------------------------------------------------------------ formatting
  var UF = { '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾', '1/6': '⅙', '5/6': '⅚',
             '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞' };
  function toFrac(x) {
    var dens = [1, 2, 3, 4, 6, 8, 12, 24];
    for (var i = 0; i < dens.length; i++) {
      var n = Math.round(x * dens[i]);
      if (Math.abs(x - n / dens[i]) < 2e-5) { var g = gcd(n, dens[i]) || 1; return [n / g, dens[i] / g]; }
    }
    return null;
  }
  function fmtFrac(x, digits) {
    var f = toFrac(x);
    if (!f) return x.toFixed(digits || 3).replace('-', '−');
    var n = f[0], d = f[1];
    if (d === 1) return String(n).replace('-', '−');
    var s = n < 0 ? '−' : ''; n = Math.abs(n);
    var key = n + '/' + d;
    return s + (UF[key] || key);
  }
  /** coef*name + const  ->  "−x+½" */
  function fmtTerm(coef, name, c) {
    var s = '';
    if (Math.abs(coef) > EPS) {
      var a = Math.abs(coef), f = toFrac(a);
      s = (coef < 0 ? '−' : '') + (Math.abs(a - 1) < EPS ? '' : (f && f[1] === 1 ? f[0] : fmtFrac(a))) + name;
    }
    if (Math.abs(c) > EPS || !s) {
      var cs = fmtFrac(c);
      s += s ? (c < 0 ? cs : '+' + cs) : cs;
    }
    return s;
  }
  function fmtVec(v) { return '(' + v.map(function (x) { return fmtFrac(x); }).join(',') + ')'; }
  /** operation -> "−x+½, y, −z" (ITA style coordinate triplet) */
  function opString(W, w) {
    var out = [];
    for (var i = 0; i < 3; i++) {
      var s = '';
      for (var j = 0; j < 3; j++) {
        var c = W[i][j];
        if (Math.abs(c) < EPS) continue;
        var a = Math.abs(c);
        s += (c < 0 ? '−' : (s ? '+' : '')) + (Math.abs(a - 1) < EPS ? '' : fmtFrac(a)) + 'xyz'[j];
      }
      if (Math.abs(w[i]) > EPS || !s) { var t = fmtFrac(w[i]); s += s ? (w[i] < 0 ? t : '+' + t) : t; }
      out.push(s);
    }
    return out.join(', ');
  }
  function bar(d) { return '<span class="ob">' + d + '</span>'; }
  /** Hermann–Mauguin symbol "P2_1/c", "R-3c" -> HTML */
  function hmHTML(s) {
    var out = '', i = 0;
    while (i < s.length) {
      var ch = s[i];
      if (ch === '-' && /\d/.test(s[i + 1] || '')) { out += bar(s[i + 1]); i += 2; continue; }
      if (ch === '_') { out += '<sub>' + s[i + 1] + '</sub>'; i += 2; continue; }
      if (/[A-Za-z]/.test(ch)) out += '<i>' + ch + '</i>';
      else if (ch === ' ') out += '&#8201;';
      else out += ch;
      i++;
    }
    return out;
  }
  /** Schoenflies "C2h^5" -> HTML */
  function schHTML(s) {
    var m = /^([A-Z])([0-9a-z]*)\^(\d+)$/.exec(s);
    if (!m) return s;
    return '<i>' + m[1] + '</i>' + (m[2] ? '<sub>' + m[2] + '</sub>' : '') + '<sup>' + m[3] + '</sup>';
  }
  /** element symbol "4_1", "-4", "m", "n" -> HTML */
  function symHTML(s) { return hmHTML(s); }
  function symText(s) {
    var subs = '₀₁₂₃₄₅₆';
    return s.replace(/_(\d)/g, function (_, d) { return subs[+d]; }).replace(/-(\d)/g, '$1̅');
  }

  // ------------------------------------------------------------ lattices
  function systemIndex(n) { return n <= 2 ? 0 : n <= 15 ? 1 : n <= 74 ? 2 : n <= 142 ? 3 : n <= 167 ? 4 : n <= 194 ? 5 : 6; }
  /** representative metric for the generic (non-example) view; only the shape matters */
  function defaultCell(g) {
    switch (g.system) {
      case 'triclinic': return { a: 5.2, b: 6.1, c: 7.0, al: 83, be: 106, ga: 97 };
      case 'monoclinic': return { a: 5.7, b: 5.0, c: 6.8, al: 90, be: 107, ga: 90 };
      case 'orthorhombic': return { a: 5.0, b: 6.1, c: 7.2, al: 90, be: 90, ga: 90 };
      case 'tetragonal': return { a: 5.4, b: 5.4, c: 7.2, al: 90, be: 90, ga: 90 };
      case 'trigonal':
      case 'hexagonal': return { a: 5.6, b: 5.6, c: g.centring === 'R' ? 8.4 : 7.0, al: 90, be: 90, ga: 120 };
      default: return { a: 6.0, b: 6.0, c: 6.0, al: 90, be: 90, ga: 90 };
    }
  }
  /** fill in the parameters fixed by the crystal system: {a:5.64} -> full cell */
  function completeCell(g, c) {
    var o = { a: c.a, b: c.b, c: c.c, al: c.al, be: c.be, ga: c.ga };
    var s = g.system;
    if (s === 'cubic') { o.b = o.c = o.a; }
    if (s === 'tetragonal' || s === 'trigonal' || s === 'hexagonal') { o.b = o.a; }
    if (s === 'trigonal' || s === 'hexagonal') { o.al = 90; o.be = 90; o.ga = 120; }
    if (o.al == null) o.al = 90; if (o.be == null) o.be = 90; if (o.ga == null) o.ga = 90;
    return o;
  }
  /** columns of the result are a, b, c in Cartesian Å (a ∥ x, b in the xy plane) */
  function cellMatrix(c) {
    var r = Math.PI / 180, ca = Math.cos(c.al * r), cb = Math.cos(c.be * r), cg = Math.cos(c.ga * r), sg = Math.sin(c.ga * r);
    var cx = c.c * cb, cy = c.c * (ca - cb * cg) / sg, cz = Math.sqrt(Math.max(0, c.c * c.c - cx * cx - cy * cy));
    var A = [[c.a, c.b * cg, cx], [0, c.b * sg, cy], [0, 0, cz]];
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) if (Math.abs(A[i][j]) < 1e-12) A[i][j] = 0;
    return A;
  }

  // ------------------------------------------------------------ one operation
  var ROT_ORDER = { '-1': 2, '0': 3, '1': 4, '2': 6 };
  var TYPE_NAME = { '1,3': '1', '1,-1': '2', '1,0': '3', '1,1': '4', '1,2': '6',
                    '-1,-3': '-1', '-1,1': 'm', '-1,0': '-3', '-1,-1': '-4', '-1,-2': '-6' };

  function powerSums(W, n) { // Y = Σ W^k (k=0..n-1),  K = -(1/n) Σ k W^k
    var Y = I3(), K = Z3(), P = I3();
    for (var k = 1; k < n; k++) { P = mmul(P, W); Y = mlin(Y, 1, P, 1); K = mlin(K, 1, P, -k / n); }
    return { Y: Y, K: K };
  }
  function bestColumn(M) {
    var best = 0, bl = -1;
    for (var j = 0; j < 3; j++) { var l = M[0][j] * M[0][j] + M[1][j] * M[1][j] + M[2][j] * M[2][j]; if (l > bl + EPS) { bl = l; best = j; } }
    return [M[0][best], M[1][best], M[2][best]];
  }
  function bestRow(M) {
    var best = 0, bl = -1;
    for (var i = 0; i < 3; i++) { var l = vdot(M[i], M[i]); if (l > bl + EPS) { bl = l; best = i; } }
    return M[best].slice();
  }
  function senseOf(W, u) { // +1: counter-clockwise looking against u
    for (var k = 0; k < 3; k++) {
      var v = [0, 0, 0]; v[k] = 1;
      var Wv = mvec(W, v);
      var d = det3([[u[0], v[0], Wv[0]], [u[1], v[1], Wv[1]], [u[2], v[2], Wv[2]]]);
      if (Math.abs(d) > EPS) return d > 0 ? 1 : -1;
    }
    return 0;
  }
  /**
   * Geometry of the linear part W. G maps w onto the intrinsic (screw / glide)
   * translation, P maps w onto a point of the geometric element.
   */
  function linearGeom(W) {
    var d = Math.round(det3(W)), tr = Math.round(trace(W));
    var g = { det: d, tr: tr, type: TYPE_NAME[d + ',' + tr], G: Z3(), P: Z3() };
    if (d === 1) {
      if (tr === 3) { g.kind = 'identity'; g.n = 1; g.G = I3(); return g; }
      g.kind = 'rotation'; g.n = ROT_ORDER[tr];
      var ps = powerSums(W, g.n);
      g.u = primitive(bestColumn(ps.Y));
      g.G = mlin(ps.Y, 1 / g.n, ps.Y, 0);
      g.P = mmul(ps.K, mlin(I3(), 1, g.G, -1));
      g.sense = g.n === 2 ? 0 : senseOf(W, g.u);
      return g;
    }
    if (tr === -3) { g.kind = 'inversion'; g.n = 1; g.P = mlin(I3(), 0.5, I3(), 0); return g; }
    if (tr === 1) {
      g.kind = 'mirror'; g.n = 2;
      g.G = mlin(W, 0.5, I3(), 0.5);
      g.P = mlin(I3(), 0.5, g.G, -0.5);
      g.normal = primitive(bestRow(mlin(W, 1, I3(), -1)));
      return g;
    }
    g.kind = 'rotoinversion'; g.n = ROT_ORDER[-tr];
    var R = mlin(W, -1, W, 0);
    g.u = primitive(bestColumn(powerSums(R, g.n).Y));
    g.P = minv(mlin(I3(), 1, W, -1));
    g.sense = senseOf(R, g.u);
    return g;
  }

  // ------------------------------------------------------------ the group
  var ENANTIO = { 76: 78, 78: 76, 91: 95, 95: 91, 92: 96, 96: 92, 144: 145, 145: 144, 151: 153, 153: 151,
                  152: 154, 154: 152, 169: 170, 170: 169, 171: 172, 172: 171, 178: 179, 179: 178,
                  180: 181, 181: 180, 212: 213, 213: 212 };

  function buildGroup(rec) {
    var g = { n: rec.n, hm: rec.hm, full: rec.full, sch: rec.sch, hall: rec.hall, pg: rec.pg, wy: rec.wy };
    g.sysIndex = systemIndex(rec.n);
    g.system = SYSTEMS[g.sysIndex];
    g.centring = rec.hm[0];
    g.cen = rec.cen.map(function (s) { return s.split(',').map(parseNum); });
    g.reps = rec.ops.map(function (s) {
      var o = parseTriplet(s); o.geom = linearGeom(o.W); o.str = s; return o;
    });
    g.ops = [];
    g.cen.forEach(function (c, ci) {
      g.reps.forEach(function (r, ri) {
        g.ops.push({ W: r.W, w: [mod1(r.w[0] + c[0]), mod1(r.w[1] + c[1]), mod1(r.w[2] + c[2])],
                     rep: ri, cen: ci, geom: r.geom });
      });
    });
    g.order = g.ops.length;
    g.pgOrder = g.reps.length;
    g.cell = defaultCell(g);
    g.A = cellMatrix(g.cell);

    // --- properties
    var sum = Z3(), allProper = true, centro = false;
    g.reps.forEach(function (r) {
      sum = mlin(sum, 1, r.W, 1);
      if (r.geom.det < 0) allProper = false;
      if (r.geom.kind === 'inversion') centro = true;
    });
    var polar = false;
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) if (Math.abs(sum[i][j]) > EPS) polar = true;
    var minMult = Infinity;
    g.wy.forEach(function (wp) { if (wp[0] < minMult) minMult = wp[0]; });
    var S = g.system, L = g.centring;
    g.props = {
      centro: centro, sohncke: allProper, polar: polar, symmorphic: minMult === g.cen.length,
      enantio: ENANTIO[g.n] || 0,
      bravais: (S === 'triclinic' ? 'a' : S === 'monoclinic' ? 'm' : S === 'orthorhombic' ? 'o' : S === 'tetragonal' ? 't'
               : S === 'cubic' ? 'c' : 'h') + ((L === 'A' || L === 'B' || L === 'C') ? 'S' : L)
    };
    return g;
  }

  /** k such that u/k is the shortest lattice vector along u (centred cells) */
  function latticeDivisor(g, u) {
    var best = 1, ks = [2, 3, 4, 6];
    for (var q = 0; q < ks.length; q++) {
      var k = ks[q];
      for (var c = 0; c < g.cen.length; c++) {
        var ok = true;
        for (var i = 0; i < 3; i++) { if (Math.abs(mod1(u[i] / k - g.cen[c][i])) > 1e-5) { ok = false; break; } }
        if (ok) { best = k; break; }
      }
    }
    return best;
  }

  // ------------------------------------------------------------ clipping to the unit cell
  function clipLine(p, u) { // returns [s0, s1] or null
    var s0 = -Infinity, s1 = Infinity, tol = 1e-5;
    for (var i = 0; i < 3; i++) {
      if (u[i] === 0) { if (p[i] < -tol || p[i] > 1 + tol) return null; continue; }
      var a = (0 - p[i]) / u[i], b = (1 - p[i]) / u[i];
      if (a > b) { var t = a; a = b; b = t; }
      if (a > s0) s0 = a;
      if (b < s1) s1 = b;
    }
    return (s1 - s0 > 1e-3) ? [s0, s1] : null;
  }
  function clipPlane(n, d) { // polygon (fractional vertices) of plane n·x=d inside [0,1]³, or null
    // two in-plane directions
    var a = Math.abs(n[0]) <= Math.abs(n[1]) && Math.abs(n[0]) <= Math.abs(n[2]) ? [1, 0, 0]
          : (Math.abs(n[1]) <= Math.abs(n[2]) ? [0, 1, 0] : [0, 0, 1]);
    var e1 = vcross(n, a), e2 = vcross(n, e1);
    e1 = vnorm(e1); e2 = vnorm(e2);
    var o = vscale(n, d / vdot(n, n)), big = 10;
    var poly = [vadd(o, vadd(vscale(e1, big), vscale(e2, big))), vadd(o, vadd(vscale(e1, -big), vscale(e2, big))),
                vadd(o, vadd(vscale(e1, -big), vscale(e2, -big))), vadd(o, vadd(vscale(e1, big), vscale(e2, -big)))];
    var tol = 1e-6;
    for (var ax = 0; ax < 3 && poly.length; ax++) {
      for (var side = 0; side < 2; side++) {
        var out = [];
        for (var i = 0; i < poly.length; i++) {
          var A = poly[i], B = poly[(i + 1) % poly.length];
          var da = side ? (1 + tol - A[ax]) : (A[ax] + tol), db = side ? (1 + tol - B[ax]) : (B[ax] + tol);
          if (da >= 0) out.push(A);
          if ((da >= 0) !== (db >= 0)) { var s = da / (da - db); out.push(vadd(A, vscale(vsub(B, A), s))); }
        }
        poly = out;
      }
    }
    if (poly.length < 3) return null;
    var area = [0, 0, 0];
    for (var k = 1; k + 1 < poly.length; k++) area = vadd(area, vcross(vsub(poly[k], poly[0]), vsub(poly[k + 1], poly[0])));
    if (vlen(area) < 1e-3) return null;
    // snap, drop duplicate vertices
    var clean = [];
    poly.forEach(function (p) {
      p = p.map(function (x) { return Math.abs(x) < 1e-5 ? 0 : Math.abs(x - 1) < 1e-5 ? 1 : x; });
      var last = clean[clean.length - 1];
      if (!last || vlen(vsub(last, p)) > 1e-5) clean.push(p);
    });
    if (clean.length > 1 && vlen(vsub(clean[0], clean[clean.length - 1])) < 1e-5) clean.pop();
    return clean.length >= 3 ? clean : null;
  }

  // ------------------------------------------------------------ location strings
  function leadIndex(u) { // index of the smallest non-zero |u_i|
    var li = -1;
    for (var i = 0; i < 3; i++) if (u[i] !== 0 && (li < 0 || Math.abs(u[i]) < Math.abs(u[li]))) li = i;
    return li;
  }
  function lineLoc(u, p) {
    var li = leadIndex(u), first = u[0] !== 0 ? 0 : u[1] !== 0 ? 1 : 2, name = 'xyz'[first], out = [];
    for (var i = 0; i < 3; i++) out.push(fmtTerm(u[i] / u[li], name, p[i]));
    return out.join(', ');
  }
  function planeLoc(n, d) {
    var nz = [0, 1, 2].filter(function (i) { return n[i] !== 0; }), out = ['x', 'y', 'z'];
    if (nz.length === 1) { out[nz[0]] = fmtFrac(d / n[nz[0]]); return out.join(', '); }
    if (nz.length === 2) {
      var i = nz[0], j = nz[1], name = 'xyz'[i];
      // n_i x_i + n_j x_j = d ; keep integer coefficients
      if (Math.abs(n[j]) <= Math.abs(n[i])) { out[i] = name; out[j] = fmtTerm(-n[i] / n[j], name, d / n[j]); }
      else { out[j] = name; out[i] = fmtTerm(-n[j] / n[i], name, d / n[i]); }
      return out.join(', ');
    }
    return '(' + n.join(' ') + ') · x = ' + fmtFrac(d);
  }
  function pointLoc(p) { return p.map(function (x) { return fmtFrac(x); }).join(', '); }

  // ------------------------------------------------------------ glide naming
  function reduceHalf(v) { // components into (-1/2, 1/2]
    return v.map(function (x) { x = mod1(x); return x > 0.5 + 1e-7 ? x - 1 : x; });
  }
  /** is v (fractional) a translation of the (centred) lattice? */
  function isLatticeVec(g, v) {
    for (var c = 0; c < g.cen.length; c++) {
      if (mod1(v[0] - g.cen[c][0]) === 0 && mod1(v[1] - g.cen[c][1]) === 0 && mod1(v[2] - g.cen[c][2]) === 0) return true;
    }
    return false;
  }
  /**
   * Basis (b1, b2) of the integer lattice inside the plane with normal n.
   * Cell axes are preferred, otherwise the shortest vectors are taken.
   */
  function planeBasis(g, n) {
    g._pb = g._pb || {};
    var key = n.join(' ');
    if (g._pb[key]) return g._pb[key];
    var cand = [];
    for (var x = -2; x <= 2; x++) for (var y = -2; y <= 2; y++) for (var z = -2; z <= 2; z++) {
      if ((!x && !y && !z) || n[0] * x + n[1] * y + n[2] * z !== 0) continue;
      var v = primitive([x, y, z]);
      if (v[0] !== x || v[1] !== y || v[2] !== z) continue;
      var axis = (x !== 0) + (y !== 0) + (z !== 0) === 1;
      cand.push({ v: v, rank: (axis ? 0 : 1000) + vlen(mvec(g.A, v)) });
    }
    cand.sort(function (p, q) { return p.rank - q.rank; });
    var b1 = cand[0].v, b2 = null;
    for (var i = 1; i < cand.length && !b2; i++) {
      var c = vcross(b1, cand[i].v);
      if (Math.abs(Math.abs(c[0]) - Math.abs(n[0])) + Math.abs(Math.abs(c[1]) - Math.abs(n[1])) + Math.abs(Math.abs(c[2]) - Math.abs(n[2])) < 1e-9) b2 = cand[i].v;
    }
    return (g._pb[key] = [b1, b2]);
  }
  /** letter for a glide of half the lattice vector b (ITA: a, b, c; otherwise none) */
  function axisLetter(g, b) {
    if (g.system === 'trigonal' || g.system === 'hexagonal') {
      if (b[2] !== 0) return (b[0] === 0 && b[1] === 0) ? 'c' : null;
      // orthohexagonal naming: <100> directions give a, <120> directions give b
      var k = Math.abs(b[0]) + ',' + Math.abs(b[1]) + ',' + (b[0] * b[1] < 0 ? '-' : '+');
      if (k === '1,0,+' || k === '0,1,+' || k === '1,1,+') return 'a';
      if (k === '1,2,+' || k === '2,1,+' || k === '1,1,-') return 'b';
      return null;
    }
    var nz = [0, 1, 2].filter(function (i) { return b[i] !== 0; });
    return nz.length === 1 ? 'abc'[nz[0]] : null;
  }
  /**
   * ITA name of a glide vector lying in the plane with normal n:
   *   m (lattice vector), a/b/c (half an axis), n (half a diagonal),
   *   d (quarter diagonal), g (anything else).
   */
  function glideName(g, vec, n) {
    var B = planeBasis(g, n), b1 = B[0], b2 = B[1];
    var g11 = vdot(b1, b1), g12 = vdot(b1, b2), g22 = vdot(b2, b2), r1 = vdot(vec, b1), r2 = vdot(vec, b2);
    var dd = g11 * g22 - g12 * g12;
    var al = mod1((r1 * g22 - r2 * g12) / dd), be = mod1((r2 * g11 - r1 * g12) / dd);
    function h(x) { return Math.abs(x - 0.5) < 1e-5; }
    function q(x) { return Math.abs(x - 0.25) < 1e-5 || Math.abs(x - 0.75) < 1e-5; }
    if (al === 0 && be === 0) return 'm';
    if (h(al) && be === 0) return axisLetter(g, b1) || 'g';
    if (al === 0 && h(be)) return axisLetter(g, b2) || 'g';
    if (h(al) && h(be)) return 'n';
    if (q(al) && q(be)) return 'd';
    return 'g';
  }

  // ------------------------------------------------------------ all symmetry elements in the cell
  var CATS = ['rot', 'screw', 'rotoinv', 'mirror', 'glide', 'inv'];

  function findElements(g) {
    var lines = {}, planes = {}, invs = {};
    var R = g.system === 'cubic' ? 3 : 2, A = g.A;
    function r5(x) { return Math.round(x * 1e4) / 1e4 + 0; }      // for map keys
    function snap(x) { var f = Math.round(x * 48) / 48; return Math.abs(f - x) < 1e-6 ? f + 0 : x; }

    function addLine(u, x0, e) {
      var li = leadIndex(u), f = x0[li] / u[li];
      var p = [x0[0] - f * u[0], x0[1] - f * u[1], x0[2] - f * u[2]];
      var key = u.join(' ') + '|' + r5(p[0]) + ' ' + r5(p[1]) + ' ' + r5(p[2]);
      var L = lines[key];
      if (L === undefined) {
        var cl = clipLine(p, u);
        L = lines[key] = cl ? { u: u, p: p.map(snap), s0: cl[0], s1: cl[1], rot: {}, bar: {}, pts: {} } : null;
      }
      return L;
    }

    g.ops.forEach(function (op, oi) {
      var gm = op.geom;
      if (gm.kind === 'identity') return;
      for (var tx = -R; tx <= R; tx++) for (var ty = -R; ty <= R; ty++) for (var tz = -R; tz <= R; tz++) {
        var v = [op.w[0] + tx, op.w[1] + ty, op.w[2] + tz], t = [tx, ty, tz];
        var x0 = mvec(gm.P, v), L, k;
        if (gm.kind === 'rotation') {
          L = addLine(gm.u, x0);
          if (!L) continue;
          var wg = mvec(gm.G, v), li = leadIndex(gm.u), tau = wg[li] / gm.u[li];
          var prev = L.rot[op.rep];
          if (!prev || Math.abs(tau) < Math.abs(prev.tau) - 1e-9 || (Math.abs(Math.abs(tau) - Math.abs(prev.tau)) < 1e-9 && tau > prev.tau)) {
            L.rot[op.rep] = { n: gm.n, sense: gm.sense, tau: tau, oi: oi, t: t };
          }
        } else if (gm.kind === 'rotoinversion') {
          L = addLine(gm.u, x0);
          if (!L) continue;
          var inside = x0.every(function (c) { return c > -1e-5 && c < 1 + 1e-5; });
          k = r5(x0[0]) + ' ' + r5(x0[1]) + ' ' + r5(x0[2]);
          // prefer an operation whose fixed point lies inside the cell
          if (!L.bar[op.rep] || (inside && !L.bar[op.rep].inside)) {
            L.bar[op.rep] = { n: gm.n, sense: gm.sense, x0: x0.map(snap), oi: oi, t: t, inside: inside };
          }
          if (inside && gm.n === 4) { L.pts[k] = x0.map(snap); }
        } else if (gm.kind === 'inversion') {
          if (x0[0] < -1e-5 || x0[0] > 1 + 1e-5 || x0[1] < -1e-5 || x0[1] > 1 + 1e-5 || x0[2] < -1e-5 || x0[2] > 1 + 1e-5) continue;
          k = r5(x0[0]) + ' ' + r5(x0[1]) + ' ' + r5(x0[2]);
          if (!invs[k]) invs[k] = { pos: x0.map(snap), oi: oi, t: t };
        } else { // mirror / glide
          var n = gm.normal, d = snap(vdot(n, x0));
          k = n.join(' ') + '|' + r5(d);
          var P = planes[k];
          if (P === undefined) {
            var poly = clipPlane(n, d);
            P = planes[k] = poly ? { normal: n, d: d, poly: poly, gl: [] } : null;
          }
          if (!P) continue;
          var gv = mvec(gm.G, v);
          P.gl.push({ wg: gv, len: vlen(mvec(A, gv)), oi: oi, t: t });
        }
      }
    });

    var els = [], key;
    // ---- axes
    for (key in lines) {
      var L = lines[key];
      if (!L) continue;
      var rots = Object.keys(L.rot).map(function (q) { return L.rot[q]; });
      var bars = Object.keys(L.bar).map(function (q) { return L.bar[q]; });
      if (!rots.length) continue;
      var nmax = 0;
      rots.forEach(function (e) { if (e.n > nmax) nmax = e.n; });
      var cand = rots.filter(function (e) { return e.n === nmax && (nmax === 2 || e.sense > 0); });
      var gen = cand[0], kdiv = latticeDivisor(g, L.u);
      var m = Math.round(nmax * mod1(gen.tau * kdiv)) % nmax;
      var barN = {};
      bars.forEach(function (e) { barN[e.n] = e; });
      var sym = m ? nmax + '_' + m : String(nmax), cat = m ? 'screw' : 'rot', bgen = null;
      if (barN[6] && nmax === 3) { sym = '-6'; cat = 'rotoinv'; bgen = barN[6]; }
      else if (barN[4] && nmax === 2) { sym = '-4'; cat = 'rotoinv'; bgen = barN[4]; }
      else if (barN[3] && nmax === 3 && m === 0) { sym = '-3'; cat = 'rotoinv'; bgen = barN[3]; }
      if (bgen) {
        var pos = bars.filter(function (e) { return e.n === bgen.n && e.sense > 0; });
        var ins = pos.filter(function (e) { return e.inside; });
        bgen = ins[0] || pos[0] || bgen;
      }
      var a = vadd(L.p, vscale(L.u, L.s0)), b = vadd(L.p, vscale(L.u, L.s1));
      els.push({
        cat: cat, shape: 'line', sym: sym, n: nmax, m: m, u: L.u, p: L.p, a: a, b: b,
        loc: lineLoc(L.u, L.p), gen: bgen ? { oi: bgen.oi, t: bgen.t } : { oi: gen.oi, t: gen.t },
        pts: Object.keys(L.pts).map(function (q) { return L.pts[q]; }),
        shift: gen.tau, period: 1 / kdiv
      });
    }
    // ---- planes
    for (key in planes) {
      var P = planes[key];
      if (!P) continue;
      // Every operation sharing this plane is named; the plane takes the "best" name
      // (m > e > a,b,c > n > d > g). Two different axial glides on one plane = e (double glide).
      var names = {}, cache = {};
      P.gl.sort(function (x, y) { return x.len - y.len; });
      P.gl.forEach(function (e) {
        var ck = r5(e.wg[0]) + ' ' + r5(e.wg[1]) + ' ' + r5(e.wg[2]);
        var nm = cache[ck] || (cache[ck] = glideName(g, e.wg, P.normal));
        if (!names[nm]) names[nm] = e;                       // shortest vector of that name
      });
      var ax = ['a', 'b', 'c'].filter(function (q) { return names[q]; });
      var sym = names.m ? 'm' : ax.length >= 2 ? 'e' : ax.length === 1 ? ax[0] : names.n ? 'n' : names.d ? 'd' : 'g';
      var genE = sym === 'e' ? names[ax[0]] : names[sym];
      var show = (sym === 'e' ? [names[ax[0]].wg, names[ax[1]].wg] : [genE.wg]).map(function (v) {
        // g and −g are the same glide: show the one whose first component is positive
        for (var i = 0; i < 3; i++) if (Math.abs(v[i]) > EPS) return v[i] < 0 ? vscale(v, -1).map(function (x) { return x + 0; }) : v;
        return v;
      });
      if (sym === 'm') show = [];
      // keep the shortest representative of each shown glide vector
      els.push({
        cat: sym === 'm' ? 'mirror' : 'glide', shape: 'plane', sym: sym, normal: P.normal, d: P.d, poly: P.poly,
        loc: planeLoc(P.normal, P.d), gen: { oi: genE.oi, t: genE.t }, glides: show.slice(0, 2)
      });
    }
    // ---- points
    for (key in invs) {
      els.push({ cat: 'inv', shape: 'point', sym: '-1', pos: invs[key].pos, loc: pointLoc(invs[key].pos),
                 gen: { oi: invs[key].oi, t: invs[key].t } });
    }
    // order: category, then symbol, then location
    var symRank = function (e) { return e.shape === 'line' ? (100 - e.n * 10 + e.m) : 0; };
    els.sort(function (x, y) {
      var c = CATS.indexOf(x.cat) - CATS.indexOf(y.cat);
      if (c) return c;
      if (symRank(x) !== symRank(y)) return symRank(x) - symRank(y);
      if (x.sym !== y.sym) return x.sym < y.sym ? -1 : 1;
      return x.loc < y.loc ? -1 : x.loc > y.loc ? 1 : 0;
    });
    els.forEach(function (e, i) { e.id = i; });
    return els;
  }

  // ------------------------------------------------------------ describing one operation (ITA style)
  function describeOp(g, W, w) {
    var gm = linearGeom(W), o = { kind: gm.kind, det: gm.det, sym: '', sense: '', vec: null, loc: '' };
    var x0 = mvec(gm.P, w), wg;
    if (gm.kind === 'identity') {
      var zero = vlen(w) < EPS;
      o.kind = zero ? 'identity' : 'translation';
      o.sym = zero ? '1' : 't'; if (!zero) o.vec = w.slice();
    } else if (gm.kind === 'rotation') {
      wg = mvec(gm.G, w);
      o.sym = String(gm.n); o.sense = gm.sense > 0 ? '+' : gm.sense < 0 ? '−' : '';
      if (vlen(wg) > EPS) { o.vec = wg; o.kind = 'screw'; }
      var li = leadIndex(gm.u), f = x0[li] / gm.u[li];
      o.loc = lineLoc(gm.u, vsub(x0, vscale(gm.u, f)));
    } else if (gm.kind === 'inversion') {
      o.sym = '-1'; o.loc = pointLoc(x0);
    } else if (gm.kind === 'mirror') {
      wg = mvec(gm.G, w);
      var isM = vlen(wg) < EPS;
      o.sym = isM ? 'm' : glideName(g, wg, gm.normal);
      if (o.sym === 'm' && !isM) o.sym = 'g';     // reflection followed by a lattice translation
      if (!isM) { o.kind = 'glide'; if ('abc'.indexOf(o.sym) < 0) o.vec = wg; }
      o.loc = planeLoc(gm.normal, vdot(gm.normal, x0));
    } else {
      o.sym = '-' + gm.n; o.sense = gm.sense > 0 ? '+' : '−';
      var l2 = leadIndex(gm.u), f2 = x0[l2] / gm.u[l2];
      o.loc = lineLoc(gm.u, vsub(x0, vscale(gm.u, f2))) + '; ' + pointLoc(x0);
    }
    o.html = symHTML(o.sym) + (o.sense ? '<sup>' + o.sense + '</sup>' : '') + (o.vec ? ' ' + fmtVec(o.vec) : '') +
             (o.loc ? ' &nbsp;' + o.loc : '');
    return o;
  }

  /**
   * Continuous motion that realises the operation (W, w) in Cartesian space,
   * for animation. Returns {phases:[...], apply(s, x)}; s runs 0 → 1.
   */
  function opMotion(A, W, w) {
    var gm = linearGeom(W), Ai = minv(A);
    var x0 = mvec(A, mvec(gm.P, w));
    var tvec = mvec(A, mvec(gm.G, w));
    var M = { kind: gm.kind, n: gm.n, point: x0, shift: tvec, det: gm.det };
    function rotator(R, u) { // R: fractional rotation matrix, u: fractional axis
      var axis = vnorm(mvec(A, u)), tr = Math.round(trace(R));
      var ang = Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2)));
      var s = senseOf(R, u);
      return { axis: axis, angle: ang * (s < 0 ? -1 : 1) };
    }
    function rotate(x, c, axis, ang) {
      var v = vsub(x, c), cs = Math.cos(ang), sn = Math.sin(ang), d = vdot(axis, v), cr = vcross(axis, v);
      return [c[0] + v[0] * cs + cr[0] * sn + axis[0] * d * (1 - cs),
              c[1] + v[1] * cs + cr[1] * sn + axis[1] * d * (1 - cs),
              c[2] + v[2] * cs + cr[2] * sn + axis[2] * d * (1 - cs)];
    }
    if (gm.kind === 'identity') {
      M.kind = vlen(tvec) < EPS ? 'identity' : 'translation';
      M.shift = mvec(A, w);
      M.apply = function (s, x) { return vadd(x, vscale(M.shift, s)); };
    } else if (gm.kind === 'rotation') {
      var r = rotator(W, gm.u); M.axis = r.axis; M.angle = r.angle;
      if (vlen(tvec) > EPS) M.kind = 'screw';
      M.apply = function (s, x) { return vadd(rotate(x, x0, r.axis, r.angle * s), vscale(tvec, s)); };
    } else if (gm.kind === 'inversion') {
      M.apply = function (s, x) { return vadd(x0, vscale(vsub(x, x0), 1 - 2 * s)); };
    } else if (gm.kind === 'mirror') {
      var nrm = vnorm(mvec(mtrans(Ai), gm.normal)), hasG = vlen(tvec) > EPS;
      M.normal = nrm; if (hasG) M.kind = 'glide';
      M.apply = function (s, x) {
        var s1 = hasG ? Math.min(1, s / 0.6) : s, s2 = hasG ? Math.max(0, (s - 0.6) / 0.4) : 0;
        var h = vdot(vsub(x, x0), nrm);
        return vadd(vsub(x, vscale(nrm, 2 * s1 * h)), vscale(tvec, s2));
      };
    } else {
      var Rm = mlin(W, -1, W, 0), rr = rotator(Rm, gm.u);
      M.axis = rr.axis; M.angle = rr.angle;
      M.apply = function (s, x) {
        var s1 = Math.min(1, s / 0.55), s2 = Math.max(0, (s - 0.55) / 0.45);
        var y = rotate(x, x0, rr.axis, rr.angle * s1);
        return vadd(x0, vscale(vsub(y, x0), 1 - 2 * s2));
      };
    }
    return M;
  }

  // ------------------------------------------------------------ orbits, site symmetry, Wyckoff
  function applyOp(op, x) {
    var p = mvec(op.W, x);
    return [p[0] + op.w[0], p[1] + op.w[1], p[2] + op.w[2]];
  }
  function wrap(p) { return [mod1(p[0]), mod1(p[1]), mod1(p[2])]; }
  function samePos(a, b, tol) {
    tol = tol || 1e-4;
    for (var i = 0; i < 3; i++) { var d = Math.abs(a[i] - b[i]); d = Math.min(d, 1 - d); if (d > tol) return false; }
    return true;
  }
  /** every operation applied to x: [{pos (wrapped into the cell), oi}] — `order` entries */
  function orbit(g, x) {
    return g.ops.map(function (op, oi) { return { pos: wrap(applyOp(op, x)), oi: oi }; });
  }
  /** distinct positions of the orbit, each with the list of operations leading to it */
  function orbitSites(g, x) {
    var sites = [];
    orbit(g, x).forEach(function (o) {
      for (var i = 0; i < sites.length; i++) if (samePos(sites[i].pos, o.pos)) { sites[i].ops.push(o.oi); return; }
      sites.push({ pos: o.pos, ops: [o.oi] });
    });
    return sites;
  }
  /** copies of a position on the faces / edges / corners of the cell */
  function boundaryImages(p, tol) {
    tol = tol || 1e-4;
    var out = [[]];
    for (var i = 0; i < 3; i++) {
      var opts = Math.abs(p[i]) < tol ? [0, 1] : [p[i]], nxt = [];
      out.forEach(function (o) { opts.forEach(function (v) { nxt.push(o.concat([v])); }); });
      out = nxt;
    }
    return out;
  }
  var pgLookup = null;
  function pointGroupOf(Ws) {
    var data = global.SG_DATA, census = data.typeOrder.map(function () { return 0; });
    Ws.forEach(function (W) {
      var t = TYPE_NAME[Math.round(det3(W)) + ',' + Math.round(trace(W))];
      census[data.typeOrder.indexOf(t)]++;
    });
    if (!pgLookup) { pgLookup = {}; Object.keys(data.pgCensus).forEach(function (k) { pgLookup[data.pgCensus[k].join(',')] = k; }); }
    return pgLookup[census.join(',')] || '?';
  }
  /** stabiliser of the point x: {order, ops:[{oi, t}], pg} */
  function siteSymmetry(g, x) {
    var ops = [], Ws = [];
    g.ops.forEach(function (op, oi) {
      var p = applyOp(op, x), d = vsub(p, x), t = d.map(Math.round);
      if (Math.abs(d[0] - t[0]) < 1e-4 && Math.abs(d[1] - t[1]) < 1e-4 && Math.abs(d[2] - t[2]) < 1e-4) {
        ops.push({ oi: oi, t: t.map(function (q) { return -q || 0; }) });
        Ws.push(op.W);
      }
    });
    return { order: ops.length, ops: ops, pg: pointGroupOf(Ws), mult: g.order / ops.length };
  }
  var wyCache = {};
  function wyParsed(g) {
    if (!wyCache[g.n]) wyCache[g.n] = g.wy.map(function (wp) {
      var o = parseTriplet(wp[2]);
      o.free = [0, 1, 2].filter(function (j) { return Math.abs(o.W[0][j]) + Math.abs(o.W[1][j]) + Math.abs(o.W[2][j]) > EPS; });
      return { mult: wp[0], letter: wp[1], str: wp[2], M: o.W, v: o.w, free: o.free };
    });
    return wyCache[g.n];
  }
  /** does q lie on the affine set {M t + v} (mod lattice)? returns parameters or null */
  function solveOn(wp, q) {
    for (var sx = -1; sx <= 1; sx++) for (var sy = -1; sy <= 1; sy++) for (var sz = -1; sz <= 1; sz++) {
      var r = [q[0] + sx - wp.v[0], q[1] + sy - wp.v[1], q[2] + sz - wp.v[2]], t = [0, 0, 0], ok = true;
      for (var f = 0; f < wp.free.length && ok; f++) {
        var j = wp.free[f], found = false;
        for (var i = 0; i < 3 && !found; i++) {
          if (Math.abs(wp.M[i][j]) < EPS) continue;
          var others = false;
          for (var k = 0; k < 3; k++) if (k !== j && Math.abs(wp.M[i][k]) > EPS) others = true;
          if (!others) { t[j] = r[i] / wp.M[i][j]; found = true; }
        }
        if (!found) ok = false;
      }
      if (!ok) continue;
      var rr = mvec(wp.M, t);
      if (Math.abs(rr[0] - r[0]) < 1e-4 && Math.abs(rr[1] - r[1]) < 1e-4 && Math.abs(rr[2] - r[2]) < 1e-4) return t;
    }
    return null;
  }
  /** Wyckoff position of the point x: {mult, letter, str, index, site, t: values of its free parameters} */
  function identifyWyckoff(g, x) {
    var ss = siteSymmetry(g, x), list = wyParsed(g), sites = null;
    for (var i = list.length - 1; i >= 0; i--) {
      var wp = list[i];
      if (wp.mult !== ss.mult) continue;
      if (i === 0) return { mult: wp.mult, letter: wp.letter, str: wp.str, index: 0, site: ss, t: x.slice() };
      if (!sites) sites = orbitSites(g, x);
      for (var s = 0; s < sites.length; s++) {
        var t = solveOn(wp, sites[s].pos);
        if (t) return { mult: wp.mult, letter: wp.letter, str: wp.str, index: i, site: ss, t: t };
      }
    }
    return { mult: ss.mult, letter: '?', str: '', index: -1, site: ss };
  }
  /** a point on Wyckoff position i using the free parameters of `xyz` */
  function wyckoffPoint(g, i, xyz) {
    var wp = wyParsed(g)[i];
    return wrap(vadd(mvec(wp.M, xyz), wp.v));
  }

  global.SG = {
    EPS: EPS, SYSTEMS: SYSTEMS, CATS: CATS,
    I3: I3, mmul: mmul, mvec: mvec, mlin: mlin, mtrans: mtrans, minv: minv, det3: det3, trace: trace,
    vadd: vadd, vsub: vsub, vscale: vscale, vdot: vdot, vcross: vcross, vlen: vlen, vnorm: vnorm, mod1: mod1,
    parseTriplet: parseTriplet, parseNum: parseNum,
    toFrac: toFrac, fmtFrac: fmtFrac, fmtVec: fmtVec, opString: opString, hmHTML: hmHTML, schHTML: schHTML,
    symHTML: symHTML, symText: symText,
    systemIndex: systemIndex, defaultCell: defaultCell, completeCell: completeCell, cellMatrix: cellMatrix,
    linearGeom: linearGeom, buildGroup: buildGroup, findElements: findElements, describeOp: describeOp,
    opMotion: opMotion, glideName: glideName, reduceHalf: reduceHalf, isLatticeVec: isLatticeVec, planeBasis: planeBasis,
    applyOp: applyOp, wrap: wrap, samePos: samePos, orbit: orbit, orbitSites: orbitSites,
    boundaryImages: boundaryImages, siteSymmetry: siteSymmetry, identifyWyckoff: identifyWyckoff,
    wyckoffPoint: wyckoffPoint, wyParsed: wyParsed, pointGroupOf: pointGroupOf
  };
})(typeof window !== 'undefined' ? window : globalThis);
