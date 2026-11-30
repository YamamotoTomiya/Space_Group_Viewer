/* viewer.js — three.js scene: unit cell, symmetry elements, atoms, animated operations.
 * All geometry is given in Cartesian Å; the viewer only draws and reports picks.
 */
(function (global) {
  'use strict';
  var THREE = global.THREE, SG = global.SG;

  var PALETTE = {
    2: 0xd9480f, 3: 0x2b8a3e, 4: 0x1c7ed6, 6: 0x7048e8,
    mirror: 0xe8a400, glide: 0x0c9e9e, inv: 0xffffff,
    a: 0xd6336c, b: 0x2f9e44, c: 0x1971c2
  };
  function hex(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }
  function elementColor(el) {
    if (el.shape === 'line') return PALETTE[parseInt(el.sym.replace('-', ''), 10)];
    if (el.shape === 'plane') return el.cat === 'mirror' ? PALETTE.mirror : PALETTE.glide;
    return PALETTE.inv;
  }
  function V3(a) { return new THREE.Vector3(a[0], a[1], a[2]); }

  // ---------------------------------------------------------------- label textures
  var labelCache = {};
  /** symbol such as "4_1", "-3", "m", "a" drawn on a canvas -> {texture, aspect} */
  function labelTexture(sym, color, halo) {
    var key = sym + '|' + color + '|' + halo;
    if (labelCache[key]) return labelCache[key];
    var H = 96, pad = 14, cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    var parts = [], i = 0;
    while (i < sym.length) {
      var ch = sym[i];
      if (ch === '-' && /\d/.test(sym[i + 1] || '')) { parts.push({ t: sym[i + 1], bar: true }); i += 2; }
      else if (ch === '_') { parts.push({ t: sym[i + 1], sub: true }); i += 2; }
      else { parts.push({ t: ch, it: /[a-z]/i.test(ch) }); i++; }
    }
    function font(p) { return (p.it ? 'italic ' : '') + '600 ' + (p.sub ? 40 : 64) + 'px Georgia, "Times New Roman", serif'; }
    var w = pad;
    parts.forEach(function (p) { ctx.font = font(p); p.w = ctx.measureText(p.t).width; p.x = w; w += p.w + 1; });
    cv.width = Math.ceil(w + pad); cv.height = H;
    ctx = cv.getContext('2d');
    ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    parts.forEach(function (p) {
      ctx.font = font(p);
      var y = p.sub ? 82 : 70;
      ctx.lineWidth = 9; ctx.strokeStyle = halo; ctx.strokeText(p.t, p.x, y);
      if (p.bar) { ctx.beginPath(); ctx.moveTo(p.x + 2, 18); ctx.lineTo(p.x + p.w - 2, 18); ctx.lineWidth = 12; ctx.stroke(); }
    });
    parts.forEach(function (p) {
      ctx.font = font(p);
      ctx.fillStyle = color; ctx.fillText(p.t, p.x, p.sub ? 82 : 70);
      if (p.bar) { ctx.beginPath(); ctx.moveTo(p.x + 2, 18); ctx.lineTo(p.x + p.w - 2, 18); ctx.lineWidth = 5; ctx.strokeStyle = color; ctx.stroke(); }
    });
    var tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    return (labelCache[key] = { texture: tex, aspect: cv.width / cv.height });
  }
  var dashTex = null;
  function dashTexture() {
    if (dashTex) return dashTex;
    var cv = document.createElement('canvas'); cv.width = 4; cv.height = 32;
    var ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 4, 19);
    dashTex = new THREE.CanvasTexture(cv);
    dashTex.wrapT = THREE.RepeatWrapping; dashTex.magFilter = THREE.NearestFilter; dashTex.minFilter = THREE.NearestFilter;
    dashTex.generateMipmaps = false;
    return dashTex;
  }

  var Y_AXIS = new THREE.Vector3(0, 1, 0), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(),
      tmpP = new THREE.Vector3(), tmpD = new THREE.Vector3(), tmpM = new THREE.Matrix4();
  /** matrix placing a unit cylinder (height 1 along y) between a and b */
  function stickMatrix(a, b, r, out) {
    tmpD.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    var len = tmpD.length() || 1e-9;
    tmpQ.setFromUnitVectors(Y_AXIS, tmpD.divideScalar(len));
    tmpP.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    tmpS.set(r, len, r);
    return out.compose(tmpP, tmpQ, tmpS);
  }
  function disposeTree(obj) {
    obj.traverse(function (o) {
      if (o.geometry && !o.isSprite && !o.geometry.userData.shared) o.geometry.dispose();
      if (o.material && !o.material.userData.shared) o.material.dispose();
    });
  }
  function clearGroup(g) { while (g.children.length) { var c = g.children[0]; g.remove(c); disposeTree(c); } }
  function buildInstanced(geo, mat, n) {
    var m = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
    m.count = n; m.frustumCulled = false;
    return m;
  }
  /** quaternion so that crystal direction `dir` points at the viewer and `up` points up */
  function quatFor(dir, up) {
    var z = V3(SG.vnorm(dir)), x = new THREE.Vector3().crossVectors(V3(up), z);
    if (x.lengthSq() < 1e-8) x.crossVectors(new THREE.Vector3(0.3, 1, 0.2), z);
    x.normalize();
    var y = new THREE.Vector3().crossVectors(z, x);
    var m = new THREE.Matrix4().set(x.x, x.y, x.z, 0, y.x, y.y, y.z, 0, z.x, z.y, z.z, 0, 0, 0, 0, 1);
    return new THREE.Quaternion().setFromRotationMatrix(m);
  }
  /** the standard oblique view of a cell with basis vectors [a, b, c]: a towards the viewer, c up, slightly turned */
  function standardQuat(basis) {
    var q = quatFor(basis[0], basis[2]);
    var ry = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -24 * Math.PI / 180);
    var rx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 14 * Math.PI / 180);
    return rx.multiply(ry).multiply(q);
  }
  function addLights(scene) {
    scene.add(new THREE.AmbientLight(0xffffff, 0.66));
    var d1 = new THREE.DirectionalLight(0xffffff, 0.52); d1.position.set(0.5, 0.8, 1); scene.add(d1);
    var d2 = new THREE.DirectionalLight(0xffffff, 0.16); d2.position.set(-0.8, -0.3, 0.6); scene.add(d2);
  }

  // ---------------------------------------------------------------- thumbnails
  /** Small off-screen renderer for structure thumbnails: unit cell, atoms and bonds in the standard view,
   *  on a transparent background. One instance draws any number of pictures; dispose() frees the GL context. */
  function Thumbs(px) {
    this.px = px;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(px, px, false);
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -500, 500);
    this.camera.position.set(0, 0, 100);
    addLights(this.scene);
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.content = new THREE.Group(); this.root.add(this.content);
    this.geoSphere = new THREE.SphereGeometry(1, 20, 14); this.geoSphere.userData.shared = true;
    this.geoCyl = new THREE.CylinderGeometry(1, 1, 1, 10, 1, false); this.geoCyl.userData.shared = true;
  }
  /** A: cell matrix (columns a, b, c); data: {spheres, sticks} as for Viewer.setAtoms; target: a 2D canvas to copy into */
  Thumbs.prototype.draw = function (A, data, target) {
    var basis = [[A[0][0], A[1][0], A[2][0]], [A[0][1], A[1][1], A[2][1]], [A[0][2], A[1][2], A[2][2]]];
    var ctr = SG.vscale(SG.vadd(SG.vadd(basis[0], basis[1]), basis[2]), 0.5), q = standardQuat(basis);
    clearGroup(this.content);
    this.root.quaternion.copy(q);
    this.content.position.set(-ctr[0], -ctr[1], -ctr[2]);

    // frame the picture on what is drawn (cell and atoms), as seen in this orientation
    var v = new THREE.Vector3(), lo = [1e9, 1e9], hi = [-1e9, -1e9], corners = [];
    function grow(p, r) {
      v.set(p[0] - ctr[0], p[1] - ctr[1], p[2] - ctr[2]).applyQuaternion(q);
      lo[0] = Math.min(lo[0], v.x - r); hi[0] = Math.max(hi[0], v.x + r);
      lo[1] = Math.min(lo[1], v.y - r); hi[1] = Math.max(hi[1], v.y + r);
    }
    for (var i = 0; i < 8; i++) { corners.push(SG.mvec(A, [i & 1, (i >> 1) & 1, (i >> 2) & 1])); grow(corners[i], 0); }
    data.spheres.forEach(function (s) { grow(s.p, s.r); });
    var half = Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 2 * 1.06, cx = (lo[0] + hi[0]) / 2, cy = (lo[1] + hi[1]) / 2;
    this.camera.left = cx - half; this.camera.right = cx + half; this.camera.top = cy + half; this.camera.bottom = cy - half;
    this.camera.updateProjectionMatrix();

    var col = new THREE.Color();
    if (data.spheres.length) {
      var sm = buildInstanced(this.geoSphere, new THREE.MeshPhongMaterial({ shininess: 55, specular: 0x333333 }), data.spheres.length);
      data.spheres.forEach(function (s, k) {
        tmpM.makeScale(s.r, s.r, s.r).setPosition(s.p[0], s.p[1], s.p[2]);
        sm.setMatrixAt(k, tmpM); sm.setColorAt(k, col.set(s.color));
      });
      this.content.add(sm);
    }
    var E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    var edge = half * 0.011, n = data.sticks.length + E.length;
    var cm = buildInstanced(this.geoCyl, new THREE.MeshPhongMaterial({ shininess: 30, specular: 0x222222 }), n);
    data.sticks.forEach(function (s, k) { cm.setMatrixAt(k, stickMatrix(s.a, s.b, s.r, tmpM)); cm.setColorAt(k, col.set(s.color)); });
    E.forEach(function (e, k) {   // a mid grey that reads on light and on dark cards
      cm.setMatrixAt(data.sticks.length + k, stickMatrix(corners[e[0]], corners[e[1]], edge, tmpM));
      cm.setColorAt(data.sticks.length + k, col.set(0x8a94a6));
    });
    this.content.add(cm);

    this.renderer.render(this.scene, this.camera);
    if (target) {
      var ctx = target.getContext('2d');
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.drawImage(this.renderer.domElement, 0, 0, target.width, target.height);
    }
  };
  Thumbs.prototype.dispose = function () {
    clearGroup(this.content);
    this.geoSphere.dispose(); this.geoCyl.dispose();
    this.renderer.dispose();
    if (this.renderer.forceContextLoss) this.renderer.forceContextLoss();
  };

  // ---------------------------------------------------------------- Viewer
  function Viewer(wrap) {
    var self = this;
    this.wrap = wrap;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    this.canvas = this.renderer.domElement;
    wrap.insertBefore(this.canvas, wrap.firstChild);
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -500, 500);
    this.camera.position.set(0, 0, 100);
    addLights(this.scene);

    this.root = new THREE.Group(); this.scene.add(this.root);
    this.content = new THREE.Group(); this.root.add(this.content);
    var names = ['gCell', 'gAtoms', 'gPoints', 'gAxes', 'gPlanes', 'gRep', 'gLabels', 'gHi', 'gGhost', 'gTrail'];
    names.forEach(function (n) { self[n] = new THREE.Group(); self.content.add(self[n]); });

    this.R = 5;                 // radius of the scene
    this.zoom = 1;
    this.pan = new THREE.Vector2(0, 0);
    this.theme = { fg: '#1b2330', bg: '#ffffff', cell: 0x6b7385 };
    this.cats = { rot: true, screw: true, rotoinv: true, mirror: true, glide: true, inv: true };
    this.showLabels = true; this.showAxes = true; this.planeOpacity = 0.2;
    this.elements = []; this.elObjs = [];
    this.spin = false; this.anim = null; this.viewAnim = null;
    this.onHover = null; this.onPickAtom = null; this.onPickElement = null;
    this.atomMeta = []; this.atomMesh = null; this.marked = [];
    this.hiId = -1;
    this.needs = true;

    this.geoSphere = new THREE.SphereGeometry(1, 24, 16); this.geoSphere.userData.shared = true;
    this.geoSphereLo = new THREE.SphereGeometry(1, 14, 10); this.geoSphereLo.userData.shared = true;
    this.geoCyl = new THREE.CylinderGeometry(1, 1, 1, 12, 1, false); this.geoCyl.userData.shared = true;
    this.geoCylOpen = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true); this.geoCylOpen.userData.shared = true;
    this.geoOcta = new THREE.OctahedronGeometry(1, 0); this.geoOcta.userData.shared = true;

    this._bindPointer();
    if (global.ResizeObserver) { new ResizeObserver(function () { self.resize(); }).observe(wrap); }
    global.addEventListener('resize', function () { self.resize(); });
    this.resize();
    this._last = performance.now();
    var loop = function (t) { self._frame(t); global.requestAnimationFrame(loop); };
    global.requestAnimationFrame(loop);
  }
  var P = Viewer.prototype;

  P.invalidate = function () { this.needs = true; };
  P.resize = function () {
    var w = this.wrap.clientWidth, h = this.wrap.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.w = w; this.h = h;
    this._updateCamera();
  };
  P._updateCamera = function () {
    var asp = (this.w || 1) / (this.h || 1), half = this.R * 1.22 / this.zoom;
    var hx = asp >= 1 ? half * asp : half, hy = asp >= 1 ? half : half / asp;
    this.camera.left = -hx + this.pan.x; this.camera.right = hx + this.pan.x;
    this.camera.top = hy + this.pan.y; this.camera.bottom = -hy + this.pan.y;
    this.camera.updateProjectionMatrix();
    this.unitsPerPx = 2 * hy / (this.h || 1);
    this.needs = true;
  };
  P.setTheme = function (t) {
    this.theme = t;
    if (this._cellArgs) this.setCell.apply(this, this._cellArgs);
    if (this.elements.length) this.setElements(this.elements);
    this.needs = true;
  };

  // ---------------------------------------------------------------- cell
  /** the cells of a supercell n1×n2×n3: a block of whole cells around the unit cell (3 → from −1 to 2) */
  function region(sc) {
    var lo = sc.map(function (n) { return n === 3 ? -1 : 0; });
    return { lo: lo, hi: lo.map(function (l, i) { return l + sc[i]; }) };
  }
  P.setCell = function (A, sc) {
    sc = sc || [1, 1, 1];
    this._cellArgs = [A, sc];
    this.A = A; this.sc = sc;
    var a = [A[0][0], A[1][0], A[2][0]], b = [A[0][1], A[1][1], A[2][1]], c = [A[0][2], A[1][2], A[2][2]];
    this.basis = [a, b, c];
    var rg = region(sc), lo = rg.lo, hi = rg.hi;
    var ctr = SG.mvec(A, [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2]);
    this.center = ctr;
    this.content.position.set(-ctr[0], -ctr[1], -ctr[2]);
    var R = 0, R1 = 0, c1 = SG.mvec(A, [0.5, 0.5, 0.5]);
    for (var i = 0; i < 8; i++) {
      var f = [i & 1, (i >> 1) & 1, (i >> 2) & 1];
      R1 = Math.max(R1, SG.vlen(SG.vsub(SG.mvec(A, f), c1)));
      R = Math.max(R, SG.vlen(SG.vsub(SG.mvec(A, [f[0] ? hi[0] : lo[0], f[1] ? hi[1] : lo[1], f[2] ? hi[2] : lo[2]]), ctr)));
    }
    this.R = R * 1.12;
    this.unit = R1 * 1.12 / 5;                    // drawing unit ≈ 1 Å for a 6 Å cell (from the unit cell alone)
    // translations to the other cells of the supercell (the symmetry elements are repeated there)
    this.repOffsets = [];
    for (var x = lo[0]; x < hi[0]; x++) for (var y = lo[1]; y < hi[1]; y++) for (var z = lo[2]; z < hi[2]; z++) {
      if (x || y || z) this.repOffsets.push(SG.mvec(A, [x, y, z]));
    }
    clearGroup(this.gCell);
    if (this.repOffsets.length) {               // the grid of the supercell, faint
      var gp = [];
      for (var ax = 0; ax < 3; ax++) {
        var o1 = (ax + 1) % 3, o2 = (ax + 2) % 3;
        for (var u1 = lo[o1]; u1 <= hi[o1]; u1++) for (var u2 = lo[o2]; u2 <= hi[o2]; u2++) {
          var s0 = [0, 0, 0], s1 = [0, 0, 0];
          s0[ax] = lo[ax]; s1[ax] = hi[ax]; s0[o1] = s1[o1] = u1; s0[o2] = s1[o2] = u2;
          var q0 = SG.mvec(A, s0), q1 = SG.mvec(A, s1);
          gp.push(q0[0], q0[1], q0[2], q1[0], q1[1], q1[2]);
        }
      }
      var gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
      this.gCell.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: this.theme.cell, transparent: true, opacity: 0.38 })));
    }
    var pts = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    E.forEach(function (e) {
      e.forEach(function (k) { var q = SG.mvec(A, [k & 1, (k >> 1) & 1, (k >> 2) & 1]); pts.push(q[0], q[1], q[2]); });
    });
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.gCell.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: this.theme.cell })));
    // basis arrows a, b, c from the origin
    var self = this, axes = new THREE.Group(); axes.name = 'axes';
    ['a', 'b', 'c'].forEach(function (name, k) {
      var v = self.basis[k], len = SG.vlen(v), dir = SG.vnorm(v), L = Math.min(len * 0.34, self.unit * 2.0);
      var col = PALETTE[name], mat = new THREE.MeshLambertMaterial({ color: col });
      var shaft = new THREE.Mesh(self.geoCyl, mat);
      stickMatrix([0, 0, 0], SG.vscale(dir, L), self.unit * 0.035, shaft.matrix); shaft.matrixAutoUpdate = false;
      var cone = new THREE.Mesh(new THREE.ConeGeometry(self.unit * 0.085, self.unit * 0.26, 14), mat);
      cone.position.copy(V3(SG.vscale(dir, L + self.unit * 0.1)));
      cone.quaternion.setFromUnitVectors(Y_AXIS, V3(dir));
      var lt = labelTexture(name, hex(col), self.theme.bg);
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt.texture, depthTest: false, transparent: true }));
      sp.material.map.userData = { shared: true };
      var hgt = self.unit * 0.5; sp.scale.set(hgt * lt.aspect, hgt, 1);
      sp.position.copy(V3(SG.vscale(dir, L + self.unit * 0.48)));
      sp.renderOrder = 20;
      axes.add(shaft, cone, sp);
    });
    axes.visible = this.showAxes;
    this.gCell.add(axes); this.axesObj = axes;
    this._updateCamera();
    if (this.elObjs.length) this._replicate();
  };
  P.setAxesVisible = function (v) { this.showAxes = v; if (this.axesObj) this.axesObj.visible = v; this.needs = true; };

  // ---------------------------------------------------------------- symmetry elements
  P.cart = function (f) { return SG.mvec(this.A, f); };

  P.setElements = function (els) {
    var self = this, u = this.unit, A = this.A;
    this.elements = els; this.elObjs = [];
    clearGroup(this.gAxes); clearGroup(this.gPlanes); clearGroup(this.gPoints); clearGroup(this.gLabels); clearGroup(this.gHi);
    this.hiId = -1;
    var lineMats = {}, ext = u * 0.28;
    var dense = els.length > 100;
    var rAxis = u * Math.max(0.024, Math.min(0.038, 0.042 - 0.00012 * els.length));

    els.forEach(function (el) {
      var rec = { el: el, objs: [], label: null }, col = elementColor(el);
      if (el.shape === 'line') {
        var a = self.cart(el.a), b = self.cart(el.b), d = SG.vnorm(SG.vsub(b, a));
        var a2 = SG.vsub(a, SG.vscale(d, ext)), b2 = SG.vadd(b, SG.vscale(d, ext));
        var len = SG.vlen(SG.vsub(b2, a2));
        var screw = el.cat === 'screw', bars = el.cat === 'rotoinv';
        var rep = screw ? Math.max(2, Math.round(len / (u * 0.36))) : 0;
        var mk = col + '|' + rep + '|' + (bars ? 1 : 0);
        var mat = lineMats[mk];
        if (!mat) {
          mat = new THREE.MeshLambertMaterial({ color: col });
          if (screw) { mat.map = dashTexture().clone(); mat.map.needsUpdate = true; mat.map.repeat.set(1, rep); mat.alphaTest = 0.5; mat.side = THREE.DoubleSide; }
          mat.userData.shared = false;
          lineMats[mk] = mat;
        }
        var mesh = new THREE.Mesh(screw ? self.geoCylOpen : self.geoCyl, mat);
        stickMatrix(a2, b2, rAxis * (bars ? 0.8 : 1), mesh.matrix); mesh.matrixAutoUpdate = false;
        self.gAxes.add(mesh); rec.objs.push(mesh);
        rec.a = a2; rec.b = b2; rec.r = rAxis;
        (el.pts || []).forEach(function (p) {            // −4 points
          var m = new THREE.Mesh(self.geoOcta, new THREE.MeshLambertMaterial({ color: col }));
          m.position.copy(V3(self.cart(p))); m.scale.setScalar(u * 0.1);
          m.quaternion.setFromUnitVectors(Y_AXIS, V3(d));
          self.gAxes.add(m); rec.objs.push(m);
        });
        rec.labelPos = SG.vadd(b2, SG.vscale(d, u * 0.2));
      } else if (el.shape === 'plane') {
        var pts = el.poly.map(function (p) { return self.cart(p); });
        var pos = [], idx = [];
        pts.forEach(function (p) { pos.push(p[0], p[1], p[2]); });
        for (var k = 1; k + 1 < pts.length; k++) idx.push(0, k, k + 1);
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
        var fill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: self.planeOpacity,
          side: THREE.DoubleSide, depthWrite: false }));
        fill.renderOrder = 5;
        var lg = new THREE.BufferGeometry();
        lg.setAttribute('position', new THREE.Float32BufferAttribute(pos.concat(pos.slice(0, 3)), 3));
        var glide = el.cat === 'glide';
        var outline = new THREE.Line(lg, glide
          ? new THREE.LineDashedMaterial({ color: col, dashSize: u * 0.16, gapSize: u * 0.11 })
          : new THREE.LineBasicMaterial({ color: col }));
        if (glide) outline.computeLineDistances();
        self.gPlanes.add(fill, outline); rec.objs.push(fill, outline); rec.fill = fill;
        var cen = [0, 0, 0];
        pts.forEach(function (p) { cen = SG.vadd(cen, p); });
        cen = SG.vscale(cen, 1 / pts.length);
        rec.center = cen; rec.pts = pts;
        // glide vectors as double-headed arrows through the centre of the plane
        (el.glides || []).forEach(function (gv) {
          var v = SG.mvec(A, gv), L = SG.vlen(v), dir = SG.vnorm(v);
          if (L < 1e-6) return;
          var p0 = SG.vsub(cen, SG.vscale(v, 0.5)), p1 = SG.vadd(cen, SG.vscale(v, 0.5));
          var nrm = SG.vnorm(SG.vcross(SG.vsub(pts[1], pts[0]), SG.vsub(pts[2], pts[0])));
          var side = SG.vcross(nrm, dir), hl = Math.min(u * 0.2, L * 0.3), hw = hl * 0.5, ap = [];
          function seg(x, y) { ap.push(x[0], x[1], x[2], y[0], y[1], y[2]); }
          seg(p0, p1);
          [[p1, -1], [p0, 1]].forEach(function (e) {
            var base = SG.vadd(e[0], SG.vscale(dir, e[1] * hl));
            seg(e[0], SG.vadd(base, SG.vscale(side, hw))); seg(e[0], SG.vsub(base, SG.vscale(side, hw)));
          });
          var ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3));
          var arrow = new THREE.LineSegments(ag, new THREE.LineBasicMaterial({ color: col }));
          self.gPlanes.add(arrow); rec.objs.push(arrow);
        });
        // label near the corner that is farthest from the cell centre (keeps the middle free)
        var best = pts[0], bd = -1;
        pts.forEach(function (p) { var q = SG.vlen(SG.vsub(p, self.center)); if (q > bd + 1e-6) { bd = q; best = p; } });
        rec.labelPos = SG.vadd(best, SG.vscale(SG.vnorm(SG.vsub(cen, best)), u * 0.42));
      } else {
        var c = self.cart(el.pos), r = u * (dense ? 0.055 : 0.075);
        var core = new THREE.Mesh(self.geoSphereLo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
        core.position.copy(V3(c)); core.scale.setScalar(r);
        var rim = new THREE.Mesh(self.geoSphereLo, new THREE.MeshBasicMaterial({ color: 0x1b2330, side: THREE.BackSide }));
        rim.position.copy(V3(c)); rim.scale.setScalar(r * 1.38);
        self.gPoints.add(rim, core); rec.objs.push(rim, core);
        rec.center = c; rec.r = r;
      }
      if (rec.labelPos) {
        var lt = labelTexture(el.sym, hex(col), self.theme.bg);
        var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt.texture, transparent: true, depthTest: false }));
        var hgt = u * (dense ? 0.34 : 0.44);
        sp.scale.set(hgt * lt.aspect, hgt, 1); sp.position.copy(V3(rec.labelPos)); sp.renderOrder = 15;
        self.gLabels.add(sp); rec.label = sp;
      }
      self.elObjs.push(rec);
    });
    this._applyVisibility();
  };
  P._applyVisibility = function () {
    var self = this;
    this.elObjs.forEach(function (rec) {
      var vis = !!self.cats[rec.el.cat] && !rec.hidden;
      rec.objs.forEach(function (o) { o.visible = vis; });
      if (rec.label) rec.label.visible = vis && self.showLabels;
      rec.visible = vis;
    });
    this._replicate();
    this.needs = true;
  };
  /** copies of the visible symmetry elements in the other cells of the supercell (sharing geometry and materials) */
  var REP_CAP = 6000;
  P._replicate = function () {
    var g = this.gRep, offs = this.repOffsets || [], objs = [];
    while (g.children.length) g.remove(g.children[0]);
    this.repCapped = false;
    if (!offs.length) return;
    this.elObjs.forEach(function (rec) { if (rec.visible) objs.push.apply(objs, rec.objs); });
    if (objs.length * offs.length > REP_CAP) { this.repCapped = true; return; }
    offs.forEach(function (t) { objs.forEach(function (o) { g.add(shifted(o, t)); }); });
    this.needs = true;
  };
  function shifted(o, t) {
    var c = o.clone();
    if (o.matrixAutoUpdate) c.position.set(o.position.x + t[0], o.position.y + t[1], o.position.z + t[2]);
    else { c.matrix.copy(o.matrix); c.matrix.elements[12] += t[0]; c.matrix.elements[13] += t[1]; c.matrix.elements[14] += t[2]; }
    c.visible = true;
    return c;
  }
  P.setCats = function (cats) { this.cats = cats; this._applyVisibility(); this.highlight(this.hiId); };
  P.setLabels = function (v) { this.showLabels = v; this._applyVisibility(); };
  P.setHidden = function (fn) { this.elObjs.forEach(function (rec) { rec.hidden = fn ? !!fn(rec.el) : false; }); this._applyVisibility(); };
  P.setPlaneOpacity = function (v) {
    this.planeOpacity = v;
    this.elObjs.forEach(function (rec) { if (rec.fill) rec.fill.material.opacity = v; });
    this.needs = true;
  };
  /** emphasise one element (id) — or none with -1 */
  P.highlight = function (id) {
    clearGroup(this.gHi);
    this.hiId = id;
    var rec = this.elObjs[id];
    if (rec && rec.visible !== false) {
      var col = elementColor(rec.el), u = this.unit;
      if (rec.el.shape === 'line') {
        var m = new THREE.Mesh(this.geoCyl, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.4, depthWrite: false }));
        stickMatrix(rec.a, rec.b, rec.r * 2.8, m.matrix); m.matrixAutoUpdate = false; this.gHi.add(m);
      } else if (rec.el.shape === 'plane') {
        var m2 = new THREE.Mesh(rec.fill.geometry.clone(), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.36,
          side: THREE.DoubleSide, depthWrite: false }));
        m2.renderOrder = 6; this.gHi.add(m2);
        var self = this;
        rec.pts.forEach(function (p, i) {
          var q = rec.pts[(i + 1) % rec.pts.length];
          var e = new THREE.Mesh(self.geoCyl, new THREE.MeshBasicMaterial({ color: col }));
          stickMatrix(p, q, u * 0.022, e.matrix); e.matrixAutoUpdate = false; self.gHi.add(e);
        });
      } else {
        var s = new THREE.Mesh(this.geoSphereLo, new THREE.MeshBasicMaterial({ color: 0xffb100, transparent: true, opacity: 0.55, depthWrite: false }));
        s.position.copy(V3(rec.center)); s.scale.setScalar(rec.r * 2.6); this.gHi.add(s);
      }
      // the same element in the other cells of the supercell
      var gHi = this.gHi, base = gHi.children.slice();
      (this.repOffsets || []).forEach(function (t) { base.forEach(function (o) { gHi.add(shifted(o, t)); }); });
    }
    this.needs = true;
  };

  // ---------------------------------------------------------------- atoms
  /** data: {spheres:[{p,r,color,id}], sticks:[{a,b,r,color}]} ; id >= 0 makes a sphere pickable */
  P.setAtoms = function (data) {
    clearGroup(this.gAtoms);
    this.atomData = data; this.atomMesh = null; this.pickIds = [];
    var col = new THREE.Color(), self = this;
    if (data.spheres.length) {
      var sm = buildInstanced(this.geoSphere, new THREE.MeshPhongMaterial({ shininess: 55, specular: 0x333333 }), data.spheres.length);
      data.spheres.forEach(function (s, i) {
        tmpM.makeScale(s.r, s.r, s.r).setPosition(s.p[0], s.p[1], s.p[2]);
        sm.setMatrixAt(i, tmpM); sm.setColorAt(i, col.set(s.color));
        self.pickIds.push(s.id == null ? -1 : s.id);
      });
      sm.instanceMatrix.needsUpdate = true; if (sm.instanceColor) sm.instanceColor.needsUpdate = true;
      this.gAtoms.add(sm); this.atomMesh = sm;
    }
    if (data.sticks.length) {
      var cm = buildInstanced(this.geoCyl, new THREE.MeshPhongMaterial({ shininess: 30, specular: 0x222222 }), data.sticks.length);
      data.sticks.forEach(function (s, i) {
        cm.setMatrixAt(i, stickMatrix(s.a, s.b, s.r, tmpM)); cm.setColorAt(i, col.set(s.color));
      });
      cm.instanceMatrix.needsUpdate = true; if (cm.instanceColor) cm.instanceColor.needsUpdate = true;
      this.gAtoms.add(cm);
    }
    this._drawMarks();
    this.needs = true;
  };
  /** marks: [{p, r, color}] halo spheres (marked atom, hovered image …) */
  P.setMarks = function (marks) { this.marked = marks || []; this._drawMarks(); };
  P._drawMarks = function () {
    var old = this.gAtoms.getObjectByName('marks');
    if (old) { this.gAtoms.remove(old); disposeTree(old); }
    if (!this.marked.length) { this.needs = true; return; }
    var g = new THREE.Group(); g.name = 'marks'; var self = this;
    this.marked.forEach(function (m) {
      var halo = new THREE.Mesh(self.geoSphere, new THREE.MeshBasicMaterial({ color: m.color || 0xff3b6b, side: THREE.BackSide }));
      halo.position.copy(V3(m.p)); halo.scale.setScalar(m.r * 1.32 + self.unit * 0.03);
      g.add(halo);
    });
    this.gAtoms.add(g);
    this.needs = true;
  };

  // ---------------------------------------------------------------- animated operation
  /**
   * motion: SG.opMotion result; payload: {spheres, sticks, extras:[{p,r,color}], trail:[x,y,z]|null}
   * The ghost copy of the structure is carried continuously onto itself.
   */
  P.play = function (motion, payload, done) {
    this.stop();
    var self = this, col = new THREE.Color();
    var ghost = new THREE.Group();
    var ms = new THREE.MeshPhongMaterial({ transparent: true, opacity: 0.62, shininess: 40, depthWrite: false });
    var sm = buildInstanced(this.geoSphere, ms, payload.spheres.length);
    payload.spheres.forEach(function (s, i) { sm.setColorAt(i, col.set(s.color)); });
    var cm = null;
    if (payload.sticks.length) {
      cm = buildInstanced(this.geoCyl, ms, payload.sticks.length);
      payload.sticks.forEach(function (s, i) { cm.setColorAt(i, col.set(s.color)); });
      ghost.add(cm);
    }
    ghost.add(sm);
    // targets outside the cell: faint spheres so that the ghost visibly lands on atoms
    var extras = payload.extras || [];
    if (extras.length) {
      var em = buildInstanced(this.geoSphere, new THREE.MeshPhongMaterial({ transparent: true, opacity: 0.22, depthWrite: false }), extras.length);
      extras.forEach(function (s, i) {
        tmpM.makeScale(s.r, s.r, s.r).setPosition(s.p[0], s.p[1], s.p[2]); em.setMatrixAt(i, tmpM); em.setColorAt(i, col.set(s.color));
      });
      ghost.add(em);
    }
    this.gGhost.add(ghost);
    var trail = null, N = 72;
    if (payload.trail) {
      var pts = [];
      for (var i = 0; i <= N; i++) { var q = motion.apply(i / N, payload.trail); pts.push(q[0], q[1], q[2]); }
      var tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xff3b6b }));
      tg.setDrawRange(0, 1);
      this.gTrail.add(trail);
    }
    var dur = motion.kind === 'identity' ? 300 : (motion.kind === 'rotoinversion' || motion.kind === 'glide') ? 2600 : 1900;
    this.anim = { t: 0, dur: dur, hold: 650, fade: 450, motion: motion, payload: payload, sm: sm, cm: cm, mat: ms,
                  ghost: ghost, trail: trail, N: N, done: done };
    this._stepAnim(0);
  };
  P._stepAnim = function (dt) {
    var an = this.anim; if (!an) return;
    an.t += dt;
    var s = Math.min(1, an.t / an.dur);
    s = s * s * (3 - 2 * s);                               // ease in/out
    var mo = an.motion;
    an.payload.spheres.forEach(function (sp, i) {
      var q = mo.apply(s, sp.p);
      tmpM.makeScale(sp.r, sp.r, sp.r).setPosition(q[0], q[1], q[2]); an.sm.setMatrixAt(i, tmpM);
    });
    an.sm.instanceMatrix.needsUpdate = true;
    if (an.cm) {
      an.payload.sticks.forEach(function (st, i) { an.cm.setMatrixAt(i, stickMatrix(mo.apply(s, st.a), mo.apply(s, st.b), st.r, tmpM)); });
      an.cm.instanceMatrix.needsUpdate = true;
    }
    if (an.trail) an.trail.geometry.setDrawRange(0, Math.max(1, Math.round(s * an.N) + 1));
    var over = an.t - an.dur;
    if (over > an.hold) an.mat.opacity = 0.62 * Math.max(0, 1 - (over - an.hold) / an.fade);
    if (over > an.hold + an.fade) {
      var done = an.done; this.anim = null; clearGroup(this.gGhost);
      if (done) done();
    }
    this.needs = true;
  };
  P.stop = function () {
    this.anim = null; clearGroup(this.gGhost); clearGroup(this.gTrail); this.needs = true;
  };
  P.isPlaying = function () { return !!this.anim; };

  // ---------------------------------------------------------------- orientation
  P._quatFor = function (dir, up) { return quatFor(dir, up); };
  P.standardQuat = function () { return standardQuat(this.basis); };
  P.setView = function (name, instant) {
    var q, b = this.basis;
    // same orientation as the 2D projection (and as ITA): looking against the axis with the origin
    // at the top left; along c: b to the right and a downwards — cyclic for a and b
    if (name === 'a') q = this._quatFor(b[0], SG.vcross(b[0], b[2]));
    else if (name === 'b') q = this._quatFor(b[1], SG.vcross(b[1], b[0]));
    else if (name === 'c') q = this._quatFor(b[2], SG.vcross(b[2], b[1]));
    else q = this.standardQuat();
    this._goto(q, instant);
    if (name === 'std' || !name) { this.pan.set(0, 0); this.zoom = 1; this._updateCamera(); }
  };
  /** look along a crystal direction (Cartesian), keeping "up" as close to the current one as possible */
  P.lookAlong = function (dir) {
    var d = SG.vnorm(dir);
    // of ±dir take the one that already faces the viewer
    var cur = V3(d).applyQuaternion(this.root.quaternion);
    if (cur.z < 0) d = SG.vscale(d, -1);
    var upW = new THREE.Vector3(0, 1, 0).applyQuaternion(this.root.quaternion.clone().invert());
    this._goto(this._quatFor(d, [upW.x, upW.y, upW.z]));
  };
  /** turn so that the plane with Cartesian normal n is seen edge-on (smallest turn) */
  P.lookEdgeOn = function (n) {
    var nn = V3(SG.vnorm(n));
    var view = new THREE.Vector3(0, 0, 1).applyQuaternion(this.root.quaternion.clone().invert());
    var inPlane = view.clone().sub(nn.clone().multiplyScalar(view.dot(nn)));
    if (inPlane.lengthSq() < 1e-6) inPlane = new THREE.Vector3(1, 0, 0).cross(nn);
    inPlane.normalize();
    this.lookAlong([inPlane.x, inPlane.y, inPlane.z]);
  };
  P._goto = function (q, instant) {
    if (instant) { this.root.quaternion.copy(q); this.viewAnim = null; this.needs = true; return; }
    this.viewAnim = { from: this.root.quaternion.clone(), to: q, t: 0, dur: 520 };
  };
  P.setSpin = function (v) { this.spin = v; };
  /** crystal direction currently pointing at the viewer (Cartesian, crystal frame) */
  P.viewDir = function () {
    var v = new THREE.Vector3(0, 0, 1).applyQuaternion(this.root.quaternion.clone().invert());
    return [v.x, v.y, v.z];
  };

  // ---------------------------------------------------------------- frame loop
  P._frame = function (t) {
    var dt = Math.min(60, t - this._last); this._last = t;
    if (this.viewAnim) {
      var va = this.viewAnim; va.t += dt;
      var s = Math.min(1, va.t / va.dur); s = s * s * (3 - 2 * s);
      this.root.quaternion.slerpQuaternions(va.from, va.to, s);
      if (va.t >= va.dur) this.viewAnim = null;
      this.needs = true;
    } else if (this.spin && !this.dragging) {
      tmpQ.setFromAxisAngle(Y_AXIS, dt * 0.00035);
      this.root.quaternion.premultiply(tmpQ); this.needs = true;
    }
    if (this.anim) this._stepAnim(dt);
    if (this.needs) { this.needs = false; this.renderer.render(this.scene, this.camera); if (this.onRender) this.onRender(); }
  };

  // ---------------------------------------------------------------- pointer interaction
  P._bindPointer = function () {
    var self = this, cv = this.canvas, ptrs = {}, moved = 0, lastPinch = 0;
    function count() { return Object.keys(ptrs).length; }
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    cv.addEventListener('pointerdown', function (e) {
      cv.setPointerCapture(e.pointerId);
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY, btn: e.button, shift: e.shiftKey };
      moved = 0; self.dragging = true; self.viewAnim = null; lastPinch = 0;
    });
    cv.addEventListener('pointermove', function (e) {
      var p = ptrs[e.pointerId];
      if (!p) { self._hover(e); return; }
      var dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (count() >= 2) {                                     // pinch zoom
        var ids = Object.keys(ptrs), a = ptrs[ids[0]], b = ptrs[ids[1]];
        var dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (lastPinch) { self.zoom = Math.max(0.3, Math.min(12, self.zoom * dist / lastPinch)); self._updateCamera(); }
        lastPinch = dist; return;
      }
      if (p.btn === 2 || p.btn === 1 || p.shift) {
        self.pan.x -= dx * self.unitsPerPx; self.pan.y += dy * self.unitsPerPx; self._updateCamera(); return;
      }
      var ang = Math.hypot(dx, dy) * 0.0085;
      if (ang > 0) {
        tmpQ.setFromAxisAngle(tmpD.set(dy, dx, 0).normalize(), ang);
        self.root.quaternion.premultiply(tmpQ); self.needs = true;
      }
    });
    function up(e) {
      var p = ptrs[e.pointerId]; delete ptrs[e.pointerId];
      if (!count()) self.dragging = false;
      lastPinch = 0;
      if (p && moved < 5 && e.type === 'pointerup') self._click(e);
    }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', function () { if (self.onHover) self.onHover(null); });
    cv.addEventListener('wheel', function (e) {
      e.preventDefault();
      self.zoom = Math.max(0.3, Math.min(12, self.zoom * Math.exp(-e.deltaY * 0.0012)));
      self._updateCamera();
    }, { passive: false });
  };
  P._screen = function (p) { // crystal Cartesian -> canvas px
    tmpP.set(p[0], p[1], p[2]).applyMatrix4(this.content.matrixWorld).project(this.camera);
    return [(tmpP.x + 1) / 2 * this.w, (1 - tmpP.y) / 2 * this.h, tmpP.z];
  };
  /** what is under the pointer: {type:'atom', id} | {type:'el', id} | null */
  P.pick = function (cx, cy) {
    var rect = this.canvas.getBoundingClientRect(), x = cx - rect.left, y = cy - rect.top;
    this.root.updateMatrixWorld(true);
    var ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.camera);
    if (this.atomMesh) {
      var hit = ray.intersectObject(this.atomMesh, false);
      for (var h = 0; h < hit.length; h++) {
        var id = this.pickIds[hit[h].instanceId];
        if (id >= 0) return { type: 'atom', id: id };
      }
    }
    var best = null, bd = 9, self = this;
    this.elObjs.forEach(function (rec, i) {
      if (!rec.visible) return;
      var d;
      if (rec.el.shape === 'point') {
        var s = self._screen(rec.center); d = Math.hypot(s[0] - x, s[1] - y) - 3;
      } else if (rec.el.shape === 'line') {
        var a = self._screen(rec.a), b = self._screen(rec.b);
        var vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy;
        var tt = L2 ? Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / L2)) : 0;
        d = Math.hypot(a[0] + tt * vx - x, a[1] + tt * vy - y);
      } else return;
      if (d < bd) { bd = d; best = i; }
    });
    if (best != null) return { type: 'el', id: best };
    var planes = [], map = [];
    this.elObjs.forEach(function (rec, i) { if (rec.visible && rec.fill) { planes.push(rec.fill); map.push(i); } });
    var ph = ray.intersectObjects(planes, false);
    if (ph.length) return { type: 'el', id: map[planes.indexOf(ph[0].object)] };
    return null;
  };
  P._hover = function (e) {
    if (!this.onHover) return;
    var now = performance.now();
    if (this._hv && now - this._hv < 40) return;
    this._hv = now;
    this.onHover(this.pick(e.clientX, e.clientY), e);
  };
  P._click = function (e) {
    var p = this.pick(e.clientX, e.clientY);
    if (p && p.type === 'atom' && this.onPickAtom) this.onPickAtom(p.id);
    else if (p && p.type === 'el' && this.onPickElement) this.onPickElement(p.id);
    else if (!p && this.onPickNothing) this.onPickNothing();
  };

  global.SGViewer = { Viewer: Viewer, Thumbs: Thumbs, PALETTE: PALETTE, elementColor: elementColor, hex: hex };
})(window);
