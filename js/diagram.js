/* diagram.js — 2D projection of the cell along a, b or c (in the spirit of the ITA diagrams).
 *
 *   axes parallel to the viewing direction   polygon symbols (2: lens, 3: triangle, 4: square, 6: hexagon)
 *   axes in the plane of projection          lines with arrow heads (screw axes: half arrows, dashed)
 *   planes seen edge-on                      lines: solid = m, dashed = glide in the plane of projection,
 *                                            dotted = glide along the viewing direction, dash-dot = both
 *   planes parallel to the projection        listed below the drawing with their heights
 *   atoms                                    circles with their height along the viewing direction
 *
 * Elements inclined to the viewing direction (cubic groups) are not drawn.
 * Orientation: looking against the axis, origin at the top left; along c: b to the right, a down (cyclic).
 */
(function (global) {
  'use strict';
  var SG = global.SG, NS = 'http://www.w3.org/2000/svg';

  function node(tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function f2(x) { return (Math.round(x * 1000) / 1000).toString(); }

  function draw(svg, cx) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var g = cx.group, A = cx.A, k = 'abc'.indexOf(cx.axis), dn = (k + 1) % 3, rt = (k + 2) % 3;
    var col = function (i) { return [A[0][i], A[1][i], A[2][i]]; };
    var d = SG.vnorm(col(k));
    // the "right" axis is horizontal (as in ITA); the other one points downwards, obliquely if need be
    var cr = col(rt), X = SG.vnorm(SG.vsub(cr, SG.vscale(d, SG.vdot(cr, d)))), Y = SG.vcross(d, X);
    function proj(fr) { var p = SG.mvec(A, fr); return [SG.vdot(p, X), -SG.vdot(p, Y)]; }
    var ink = cx.dark ? '#e7ecf3' : '#18202c', soft = cx.dark ? '#8794a8' : '#7a8597', paper = cx.dark ? '#171d27' : '#ffffff';
    var PAL = global.SGViewer ? global.SGViewer : null;
    function ecol(e) { return PAL ? PAL.hex(PAL.elementColor(e)) : ink; }

    // ---- frame
    var O = proj([0, 0, 0]), e1 = [0, 0, 0], e2 = [0, 0, 0]; e1[dn] = 1; e2[rt] = 1;
    var P1 = proj(e1), P2 = proj(e2), P3 = [P1[0] + P2[0] - O[0], P1[1] + P2[1] - O[1]];
    var xs = [O[0], P1[0], P2[0], P3[0]], ys = [O[1], P1[1], P2[1], P3[1]];
    var minx = Math.min.apply(null, xs), maxx = Math.max.apply(null, xs), miny = Math.min.apply(null, ys), maxy = Math.max.apply(null, ys);
    var S = Math.max(maxx - minx, maxy - miny), m = S * 0.12, sw = S * 0.0055, fs = S * 0.046;
    var layerBack = node('g'), layerPl = node('g'), layerEl = node('g'), layerAt = node('g'), layerTxt = node('g');
    layerBack.appendChild(node('polygon', { points: [O, P2, P3, P1].map(function (p) { return f2(p[0]) + ',' + f2(p[1]); }).join(' '),
      fill: 'none', stroke: ink, 'stroke-width': sw * 1.3, 'stroke-linejoin': 'round' }));
    function text(x, y, s, o) {
      o = o || {};
      var t = node('text', { x: f2(x), y: f2(y), 'font-size': f2(o.size || fs), fill: o.fill || ink, 'text-anchor': o.anchor || 'middle',
        'dominant-baseline': 'central', 'font-style': o.italic ? 'italic' : 'normal', 'font-family': o.serif ? 'Georgia, serif' : 'system-ui, sans-serif',
        'paint-order': 'stroke', stroke: paper, 'stroke-width': f2((o.size || fs) * 0.22), 'stroke-linejoin': 'round' }, s);
      (o.layer || layerTxt).appendChild(t);
      return t;
    }
    function unitv(a, b) { var x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }
    var u1 = unitv(O, P1), u2 = unitv(O, P2);
    text(O[0] - (u1[0] + u2[0]) * m * 0.42, O[1] - (u1[1] + u2[1]) * m * 0.42, '0', { fill: soft, size: fs * 0.9 });
    text(P1[0] + u1[0] * m * 0.45, P1[1] + u1[1] * m * 0.45, 'abc'[dn], { italic: true, serif: true, size: fs * 1.25 });
    text(P2[0] + u2[0] * m * 0.45, P2[1] + u2[1] * m * 0.45, 'abc'[rt], { italic: true, serif: true, size: fs * 1.25 });

    // ---- symmetry elements
    var parallelPlanes = {}, centres = {}, dv = d, inPlane = {}, inOrder = [];
    function hfrac(x) { return SG.fmtFrac(SG.mod1(x)); }
    (cx.els || []).forEach(function (e) {
      var c = ecol(e);
      if (e.shape === 'line') {
        var uc = SG.vnorm(SG.mvec(A, e.u)), along = Math.abs(SG.vdot(uc, dv));
        if (along > 1 - 1e-6) {                                   // seen end-on
          var p = proj(e.a), n = parseInt(e.sym.replace('-', ''), 10), r = S * (n === 2 ? 0.022 : 0.026);
          var open = e.cat === 'rotoinv';
          var shape;
          if (n === 2) shape = node('ellipse', { cx: f2(p[0]), cy: f2(p[1]), rx: f2(r * 0.55), ry: f2(r * 1.15) });
          else {
            var pts = [];
            for (var i = 0; i < n; i++) { var a = -Math.PI / 2 + i * 2 * Math.PI / n + (n === 4 ? Math.PI / 4 : 0); pts.push(f2(p[0] + r * 1.15 * Math.cos(a)) + ',' + f2(p[1] + r * 1.15 * Math.sin(a))); }
            shape = node('polygon', { points: pts.join(' ') });
          }
          shape.setAttribute('fill', open ? paper : c); shape.setAttribute('stroke', c); shape.setAttribute('stroke-width', f2(sw * 1.4));
          layerEl.appendChild(shape);
          if (open) layerEl.appendChild(node('circle', { cx: f2(p[0]), cy: f2(p[1]), r: f2(r * 0.3), fill: c }));
          if (e.cat !== 'rot') text(p[0] + r * 1.5, p[1] - r * 1.5, SG.symText(e.sym), { fill: c, size: fs * 0.78, anchor: 'start', serif: true });
        } else if (along < 1e-6) {                                // lying in the plane of projection
          var a2 = proj(e.a), b2 = proj(e.b);
          if (a2[0] > b2[0] + 1e-9 || (Math.abs(a2[0] - b2[0]) < 1e-9 && a2[1] > b2[1])) { var sw2 = a2; a2 = b2; b2 = sw2; }
          var lk = [a2[0], a2[1], b2[0], b2[1]].map(f2).join(',') + '|' + (e.cat === 'screw');
          if (!inPlane[lk]) { inPlane[lk] = { a: a2, b: b2, c: c, screw: e.cat === 'screw', h: [] }; inOrder.push(lk); }
          var hz = SG.mod1(e.a[k]);
          if (inPlane[lk].h.every(function (z) { return Math.abs(z - hz) > 1e-6; })) inPlane[lk].h.push(hz);
        }
      } else if (e.shape === 'plane') {
        if (e.normal[k] === 0) {                                  // edge-on
          var pp = e.poly.map(proj), far = 0, A2 = pp[0], B2 = pp[0];
          for (var i2 = 0; i2 < pp.length; i2++) for (var j2 = i2 + 1; j2 < pp.length; j2++) {
            var L = Math.hypot(pp[i2][0] - pp[j2][0], pp[i2][1] - pp[j2][1]);
            if (L > far) { far = L; A2 = pp[i2]; B2 = pp[j2]; }
          }
          var pl = node('line', { x1: f2(A2[0]), y1: f2(A2[1]), x2: f2(B2[0]), y2: f2(B2[1]), stroke: c, 'stroke-width': f2(sw * 3) });
          if (e.cat === 'glide') {
            var inPl = false, out = false;
            (e.glides || []).forEach(function (v) {
              if (Math.abs(SG.mod1(v[k])) > 1e-6) out = true;
              var w = v.slice(); w[k] = 0;
              if (SG.vlen(w) > 1e-6) inPl = true;
            });
            var D = sw * 5, G = sw * 3.2, dot = sw * 1.2;
            var dash = e.glides.length > 1 ? [D, G, dot, G, dot, G] : inPl && out ? [D, G, dot, G] : out ? [dot, G] : [D, G];
            pl.setAttribute('stroke-dasharray', dash.map(f2).join(' '));
            if (out || e.glides.length > 1) pl.setAttribute('stroke-linecap', 'round');
          }
          layerPl.appendChild(pl);
        } else if (e.normal[(k + 1) % 3] === 0 && e.normal[(k + 2) % 3] === 0) {
          var hgt = SG.mod1(e.d / e.normal[k]);
          (parallelPlanes[e.sym] = parallelPlanes[e.sym] || {})[hfrac(hgt)] = hgt;
        }
      } else {
        var q = proj(e.pos), key = f2(q[0]) + ',' + f2(q[1]);
        var hh = SG.mod1(e.pos[k]);
        if (!centres[key]) centres[key] = { p: q, h: [] };
        if (centres[key].h.every(function (z) { return Math.abs(z - hh) > 1e-6; })) centres[key].h.push(hh);
      }
    });
    inOrder.forEach(function (lk) {                              // axes lying in the plane of projection
      var q = inPlane[lk], a2 = q.a, b2 = q.b, c = q.c, dir = unitv(a2, b2), nrm = [-dir[1], dir[0]], hl = S * 0.028;
      var ln = node('line', { x1: f2(a2[0]), y1: f2(a2[1]), x2: f2(b2[0]), y2: f2(b2[1]), stroke: c, 'stroke-width': f2(sw * 1.1), 'stroke-linecap': 'round' });
      if (q.screw) ln.setAttribute('stroke-dasharray', f2(sw * 5) + ' ' + f2(sw * 3.5));
      layerEl.appendChild(ln);
      [[b2, 1], [a2, -1]].forEach(function (t) {
        var tip = t[0], s = t[1], bx = tip[0] - dir[0] * s * hl, by = tip[1] - dir[1] * s * hl;
        var d1 = 'M' + f2(bx + nrm[0] * hl * 0.42) + ' ' + f2(by + nrm[1] * hl * 0.42) + 'L' + f2(tip[0]) + ' ' + f2(tip[1]);
        if (!q.screw) d1 += 'L' + f2(bx - nrm[0] * hl * 0.42) + ' ' + f2(by - nrm[1] * hl * 0.42);
        layerEl.appendChild(node('path', { d: d1, fill: 'none', stroke: c, 'stroke-width': f2(sw * 1.1), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      });
    });
    Object.keys(centres).forEach(function (key) {
      var c = centres[key];
      layerEl.appendChild(node('circle', { cx: f2(c.p[0]), cy: f2(c.p[1]), r: f2(S * 0.011), fill: paper, stroke: ink, 'stroke-width': f2(sw * 1.1) }));
      c.h.sort(function (a, b) { return a - b; });
      if (c.h[0] > 1e-6) text(c.p[0] + S * 0.018, c.p[1] + S * 0.024, SG.fmtFrac(c.h[0]), { fill: soft, size: fs * 0.62, anchor: 'start' });
    });

    // ---- atoms
    var z0 = cx.atoms.length ? cx.atoms[0].pos[k] : 0, spots = {}, order = [];
    cx.atoms.forEach(function (at) {
      var p = proj(at.pos), key = f2(p[0]) + ',' + f2(p[1]) + (at.el ? at.el : '');
      var lab;
      if (cx.generic) {
        var W = g.ops[at.ops[0]].W, row = W[k], zk = SG.mod1(at.pos[k]);
        var pure = Math.abs(row[dn]) < 1e-9 && Math.abs(row[rt]) < 1e-9 && Math.abs(Math.abs(row[k]) - 1) < 1e-9;
        if (at.ops.length > 1 || !pure) lab = SG.toFrac(zk) ? SG.fmtFrac(zk) : zk.toFixed(2).replace(/^0\./, '.');
        else { var cst = SG.mod1(zk - row[k] * z0); lab = (cst > 1e-6 ? (SG.toFrac(cst) ? SG.fmtFrac(cst) : cst.toFixed(2)) : '') + (row[k] > 0 ? '+' : '−'); }
      } else {
        var z = SG.mod1(at.pos[k]); lab = SG.toFrac(z) ? SG.fmtFrac(z) : z.toFixed(2).replace(/^0\./, '.');
      }
      if (!spots[key]) { spots[key] = { p: p, labs: [], dets: {}, at: at }; order.push(key); }
      var s = spots[key];
      if (s.labs.indexOf(lab) < 0) s.labs.push(lab);
      s.dets[at.det == null ? 1 : at.det] = true;
    });
    order.forEach(function (key) {
      var s = spots[key], p = s.p, r, fill, stroke;
      if (cx.generic) { r = S * 0.021; fill = paper; stroke = ink; }
      else { var E = cx.elements[s.at.el]; r = S * 0.016 + E[1] * S * 0.022; fill = E[0]; stroke = cx.dark ? '#0b0f15' : '#2b3340'; }
      layerAt.appendChild(node('circle', { cx: f2(p[0]), cy: f2(p[1]), r: f2(r), fill: fill, stroke: stroke, 'stroke-width': f2(sw * 1.2) }));
      if (cx.generic) {
        var both = (s.dets[1] && s.dets[-1]) || s.dets[0], neg = s.dets[-1] && !both;
        if (both) layerAt.appendChild(node('line', { x1: f2(p[0]), y1: f2(p[1] - r), x2: f2(p[0]), y2: f2(p[1] + r), stroke: ink, 'stroke-width': f2(sw) }));
        if (both || neg) {
          var cxm = p[0] + (both ? r * 0.48 : 0);
          layerAt.appendChild(node('path', { d: 'M' + f2(cxm + r * 0.08) + ' ' + f2(p[1] - r * 0.28) + 'q' + f2(r * 0.2) + ' ' + f2(r * 0.42) + ' ' + f2(-r * 0.22) + ' ' + f2(r * 0.66),
            fill: 'none', stroke: ink, 'stroke-width': f2(sw * 1.5), 'stroke-linecap': 'round' }));
        }
      }
      var labs = s.labs.slice(0, 3).join(',') + (s.labs.length > 3 ? '…' : '');
      text(p[0] + r * 1.25, p[1] - r * 1.15, labs, { size: fs * 0.7, anchor: 'start', fill: cx.generic ? ink : soft, layer: layerAt });
    });

    // ---- planes parallel to the plane of projection
    var names = Object.keys(parallelPlanes), ty = maxy + m * 1.05, extra = 0;
    names.forEach(function (nm, i) {
      var hs = Object.keys(parallelPlanes[nm]).sort(function (a, b) { return parallelPlanes[nm][a] - parallelPlanes[nm][b]; });
      var c = nm === 'm' ? (PAL ? PAL.hex(PAL.PALETTE.mirror) : ink) : (PAL ? PAL.hex(PAL.PALETTE.glide) : ink);
      var y = ty + i * fs * 1.15, x = minx;
      layerTxt.appendChild(node('path', { d: 'M' + f2(x) + ' ' + f2(y + fs * 0.32) + 'v' + f2(-fs * 0.62) + 'h' + f2(fs * 0.9), fill: 'none', stroke: c, 'stroke-width': f2(sw * 2) }));
      text(x + fs * 1.5, y, nm, { anchor: 'start', italic: true, serif: true, fill: c, size: fs * 0.95 });
      text(x + fs * 2.5, y, '⊥ ' + cx.axis + ' :   ' + 'xyz'[k] + ' = ' + hs.join(', '), { anchor: 'start', size: fs * 0.78, fill: soft });
      extra = (i + 1) * fs * 1.15;
    });

    svg.appendChild(layerBack); svg.appendChild(layerPl); svg.appendChild(layerEl); svg.appendChild(layerAt); svg.appendChild(layerTxt);
    var vb = [minx - m, miny - m, maxx - minx + 2 * m, maxy - miny + 2 * m + (extra ? extra + m * 0.3 : 0)];
    svg.setAttribute('viewBox', vb.map(f2).join(' '));
  }

  global.SGDiagram = { draw: draw };
})(window);
