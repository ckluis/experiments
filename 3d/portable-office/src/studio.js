// studio.js — where STOWORK is photographed: rooms, lights and camera framing.
// Shared by the live deploy viewer (app.js) and by the page that shoots
// renders/*.webp (render.html), so the stills match the live model.
//
// Two settings, both drawn here with no image files:
//   'hotel'    a walnut desk in a hotel room at dusk, city lights outside
//   'terminal' a polished airport floor in front of a night window
//
// Classic script; defines one global: StoworkStudio. Requires THREE (r128).
(function () {
  'use strict';
  const PI = Math.PI;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const ease = (k) => { k = clamp01(k); return k * k * (3 - 2 * k); };

  // Front-right three-quarter, slightly above. Azimuth from +Z toward +X.
  const VIEW = { az: 0.42, pol: 1.2 };
  const DESK_Y = 0, FLOOR_Y = -74;

  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const lin = (o) => { const m = new THREE.MeshStandardMaterial(o); m.color.convertSRGBToLinear(); return m; }; // r128 does not convert hex colours
  function srgb(c) { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; }

  // --- the room, as an out-of-focus panorama ---------------------------------
  // Broad shapes are painted tiny and scaled up, which blurs them the way a
  // fast lens would; the lights outside are then drawn sharp-edged, as bokeh.
  // u runs with the azimuth, so the default camera looks at u ≈ 0.57.
  function panorama(kind) {
    const Wd = 4096, Hd = 1024, s = canvas(256, 64), g = s.getContext('2d'), night = kind === 'terminal';
    const box = (u0, u1, v0, v1, fill) => { g.fillStyle = fill; g.fillRect(u0 * 256, v0 * 64, (u1 - u0) * 256, (v1 - v0) * 64); };
    const vgrad = (v0, v1, stops) => { const q = g.createLinearGradient(0, v0 * 64, 0, v1 * 64); stops.forEach((c, i) => q.addColorStop(i / (stops.length - 1), c)); return q; };
    const lamp = (u, v, r, c) => { const q = g.createRadialGradient(u * 256, v * 64, 0, u * 256, v * 64, r * 256); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(0, 0, 256, 64); };
    let win;
    if (night) {
      box(0, 1, 0, 1, vgrad(0, 1, ['#17191d', '#1f242b', '#262b32', '#14171b']));
      win = [0.30, 0.86, 0.06, 0.70];
      box(win[0], win[1], win[2], win[3], vgrad(win[2], win[3], ['#0d1a2e', '#1d3a5a', '#5b6d85', '#c08a5e']));
      for (let i = 0; i <= 8; i++) box(win[0] + i * 0.07 - 0.002, win[0] + i * 0.07 + 0.002, 0, 0.72, '#0b0d10');
      box(0.3, 0.86, 0.69, 0.725, '#0b0d10');
      for (let i = 0; i < 14; i++) lamp(i / 14, 0.03, 0.03, 'rgba(255,238,214,.7)');
    } else {
      box(0, 1, 0, 1, vgrad(0, 1, ['#1d1713', '#2c221b', '#271d17', '#120e0c']));
      box(0, 1, 0.74, 1, vgrad(0.74, 1, ['#1b1512', '#0f0c0a']));
      win = [0.485, 0.665, 0.10, 0.70];
      box(win[0], win[1], win[2], win[3], vgrad(win[2], win[3], ['#070d1a', '#0f1d33', '#24344f', '#8a5a44']));
      box(0.573, 0.577, win[2], win[3], '#15110e');
      for (const [a, b] of [[0.435, 0.49], [0.66, 0.715]]) for (let i = 0; i < 9; i++) { const u = a + (b - a) * i / 9; box(u, u + (b - a) / 9, 0.05, 0.78, i % 2 ? '#453529' : '#2b2019'); }
      box(0.76, 0.86, 0.22, 0.48, '#6b4a33'); box(0.77, 0.85, 0.25, 0.45, '#8c6a4c');   // picture
      box(0.95, 1, 0.56, 0.76, '#7a6c5e'); box(0, 0.2, 0.56, 0.76, '#7a6c5e');             // bed
      box(0.0, 0.17, 0.42, 0.58, '#4b3628');
      lamp(0.745, 0.44, 0.10, 'rgba(255,176,98,.95)'); lamp(0.745, 0.44, 0.03, 'rgba(255,226,178,1)');
      lamp(0.385, 0.40, 0.11, 'rgba(255,164,86,.75)'); lamp(0.385, 0.42, 0.025, 'rgba(255,220,170,1)');
      lamp(0.23, 0.40, 0.09, 'rgba(255,170,92,.8)');
    }
    const c = canvas(Wd, Hd), k = c.getContext('2d');
    k.imageSmoothingEnabled = true; k.imageSmoothingQuality = 'high';
    const mid = canvas(1024, 256), mk = mid.getContext('2d'); mk.imageSmoothingQuality = 'high'; mk.drawImage(s, 0, 0, 1024, 256);
    k.drawImage(mid, 0, 0, Wd, Hd);
    // city or apron lights
    const r = rng(night ? 12 : 41), cols = ['255,190,110', '255,214,160', '255,150,84', '150,196,255', '255,240,214', '255,108,82'];
    k.save(); k.beginPath(); k.rect(win[0] * Wd, win[2] * Hd, (win[1] - win[0]) * Wd, (win[3] - win[2]) * Hd); k.clip();
    k.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (night ? 190 : 210); i++) {
      const u = win[0] + (win[1] - win[0]) * r(), v = win[3] - (win[3] - win[2]) * Math.pow(r(), 1.9) * 0.62 - 0.01, R = 4 + r() * r() * 13, a = 0.05 + r() * 0.34, col = cols[(r() * cols.length) | 0];
      const q = k.createRadialGradient(u * Wd, v * Hd, R * 0.2, u * Wd, v * Hd, R);
      q.addColorStop(0, `rgba(${col},${a * 0.8})`); q.addColorStop(0.86, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`);
      k.save(); k.translate(u * Wd, v * Hd); k.scale(0.81, 1); k.translate(-u * Wd, -v * Hd); // round once wrapped
      k.fillStyle = q; k.beginPath(); k.arc(u * Wd, v * Hd, R, 0, 7); k.fill(); k.restore();
    }
    k.restore();
    return c;
  }

  // --- walnut ------------------------------------------------------------------
  function noise2(seed) {
    const r = rng(seed), T = new Float32Array(65536); for (let i = 0; i < 65536; i++) T[i] = r();
    return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (i, j) => T[((i & 255) << 8) | (j & 255)];
      return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v; };
  }
  function wood() {
    const w = 1536, h = 768, c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), n = noise2(3), d = im.data;
    const A = [70, 43, 28], B = [101, 64, 41], C = [126, 83, 54];
    for (let y = 0; y < h; y++) {
      const plank = Math.floor(y / 192), oy = plank * 37.3, ox = plank * 211.7;
      for (let x = 0; x < w; x++) {
        const X = (x + ox * 3) / w, Y = y / h, warp = n(X * 5 + 9, Y * 7 + oy) * 1.5 + n(X * 2, Y * 3 + oy + 40) * 2.4;
        const ring = 0.5 + 0.5 * Math.sin((Y * 44 + warp * 1.9) * 2.4), fine = n(X * 26, Y * 420 + oy), pore = n(X * 60, Y * 700 + 11 + oy) > 0.83 ? 0.72 : 1;
        const t = clamp01(ring * 0.42 + fine * 0.5 + 0.02), tone = (0.86 + 0.24 * n(plank * 9.1, 3.3)) * pore * ((y % 192) < 1.5 ? 0.45 : 1), i = (y * w + x) * 4;
        for (let k = 0; k < 3; k++) { const v = t < 0.5 ? A[k] + (B[k] - A[k]) * t * 2 : B[k] + (C[k] - B[k]) * (t - 0.5) * 2; d[i + k] = v * tone; }
        d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // Soft contact shadow under anything that sits on a surface.
  let blobT = null;
  function contact(w, d, x, z, y, op) {
    if (!blobT) { const c = canvas(128, 128), g = c.getContext('2d'), im = g.createImageData(128, 128);
      for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const u = Math.max(Math.abs(i - 63.5) - 40, 0) / 23, v = Math.max(Math.abs(j - 63.5) - 40, 0) / 23; im.data[(j * 128 + i) * 4 + 3] = 255 * Math.pow(clamp01(1 - Math.hypot(u, v)), 2); }
      g.putImageData(im, 0, 0); blobT = new THREE.CanvasTexture(c); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.58, d * 1.58), new THREE.MeshBasicMaterial({ map: blobT, color: 0x000000, transparent: true, opacity: op, depthWrite: false }));
    m.rotation.x = -PI / 2; m.position.set(x, y + 0.02, z); m.renderOrder = 1;
    return m;
  }

  function shadeTex() {
    const c = canvas(8, 128), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128);
    q.addColorStop(0, '#b8763a'); q.addColorStop(0.45, '#f0b56c'); q.addColorStop(0.75, '#ffd9a0'); q.addColorStop(1, '#e9a65c');
    g.fillStyle = q; g.fillRect(0, 0, 8, 128); return srgb(c);
  }
  // Things on the desk whose size everybody knows.
  function props(room) {
    const S = lin;
    const add = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || room).add(o); return o; };
    const china = S({ color: 0xe9e3d8, roughness: 0.28 });
    // coffee
    const L = (pts, seg) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg || 48);
    const cup = new THREE.Group(); cup.name = 'cup'; cup.position.set(53, 0, 17); room.add(cup);
    china.side = THREE.DoubleSide;
    add(L([[0, .5], [3.2, .5], [4, .6], [7.2, 1.5], [7.4, 1.6], [7.3, 1.75], [4, 1.0], [0, .9]]), china, 0, 0, 0, cup);
    add(L([[0, 1.1], [2.4, 1.1], [2.7, 1.5], [3.6, 3.4], [4.1, 6.6], [4.15, 6.9], [3.95, 6.9], [3.8, 6.5], [3.3, 3.4], [2.4, 1.8], [0, 1.7]]), china, 0, 0, 0, cup);
    add(new THREE.CylinderGeometry(3.72, 3.72, 0.1, 40), S({ color: 0x2a140a, roughness: 0.3, envMapIntensity: 0.4 }), 0, 6.0, 0, cup);
    const ear = add(new THREE.TorusGeometry(1.5, 0.36, 12, 28, PI * 1.15), china, 3.9, 4.1, 0, cup); ear.rotation.z = -PI * 0.57;
    room.add(contact(15, 15, 53, 17, DESK_Y, 0.5));
    // notebook and pen
    const nb = new THREE.Group(); nb.position.set(-49, 0, 16); nb.rotation.y = 0.24; room.add(nb);
    add(new THREE.BoxGeometry(14, 1.1, 21), S({ color: 0xe8e0d0, roughness: 0.9 }), 0, 0.75, 0, nb);
    for (const y of [0.12, 1.36]) add(new THREE.BoxGeometry(14.6, 0.2, 21.6), S({ color: 0x243b3a, roughness: 0.7 }), 0, y, 0, nb);
    add(new THREE.BoxGeometry(0.7, 1.5, 21.7), S({ color: 0x182827, roughness: 0.6 }), 5.2, 0.76, 0, nb);
    const pen = add(new THREE.CylinderGeometry(0.42, 0.42, 13.5, 20), S({ color: 0x17181a, metalness: 0.6, roughness: 0.25 }), -0.5, 1.9, 1, nb); pen.rotation.set(PI / 2, 0, 0.5);
    const tip = add(new THREE.CylinderGeometry(0.43, 0.43, 3, 20), S({ color: 0xd9a35c, metalness: 1, roughness: 0.25 }), -0.5, 1.9, 1, nb); tip.rotation.copy(pen.rotation); tip.translateY(4.4);
    room.add(contact(15, 21, -49, 16, DESK_Y, 0.45));
    // room key card
    const kc = add(new THREE.BoxGeometry(8.6, 0.1, 5.4), S({ color: 0xb98a52, roughness: 0.4, metalness: 0.3 }), 43, 0.06, 30, room); kc.rotation.y = -0.35;
    // desk lamp, far left
    const lamp = new THREE.Group(); lamp.position.set(-66, 0, -20); room.add(lamp);
    const brass = S({ color: 0xb58145, metalness: 1, roughness: 0.3 });
    add(L([[0, 0], [8, 0], [8.2, .5], [7.8, 1.1], [1.2, 1.5], [.7, 2.2], [.7, 34], [0, 34]]), brass, 0, 0, 0, lamp);
    const shade = add(L([[13, 31], [8.6, 49]], 56), new THREE.MeshBasicMaterial({ map: shadeTex(), side: THREE.DoubleSide }), 0, 0, 0, lamp); shade.castShadow = false;
    for (const [y, r] of [[31, 13], [49, 8.6]]) { const e = add(new THREE.TorusGeometry(r, 0.22, 8, 60), brass, 0, y, 0, lamp); e.rotation.x = PI / 2; }
    room.add(contact(17, 17, -66, -20, DESK_Y, 0.5));
  }

  // --- the settings --------------------------------------------------------------
  const pano = {};
  function backdrop(kind) {
    if (!pano[kind]) pano[kind] = srgb(panorama(kind));
    const g = new THREE.CylinderGeometry(330, 330, 420, 96, 1, true);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: pano[kind], side: THREE.BackSide, depthWrite: false }));
    m.position.y = kind === 'hotel' ? 62 : 118; m.renderOrder = -10;
    return m;
  }

  // Image-based light: the room itself plus three photographer's softboxes.
  function environment(renderer, kind) {
    const sc = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), B = backdrop(kind); sc.add(B);
    const lid = new THREE.Mesh(new THREE.CircleGeometry(330, 32), new THREE.MeshBasicMaterial({ color: kind === 'hotel' ? 0x4a3a2e : 0x353a42 })); lid.rotation.x = PI / 2; lid.position.y = B.position.y + 205; sc.add(lid);
    const flo = new THREE.Mesh(new THREE.CircleGeometry(330, 32), new THREE.MeshBasicMaterial({ color: kind === 'hotel' ? 0x24160e : 0x2b2e33 })); flo.rotation.x = -PI / 2; flo.position.y = -60; sc.add(flo);
    const soft = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.lookAt(0, 20, 0); sc.add(m); };
    soft(190, 90, 60, 230, 90, 0xfff0dd, 3.6);           // overhead, a little in front
    soft(60, 190, 240, 90, 60, 0xffd9ae, 3.2);           // tall strip, right
    soft(70, 170, -240, 100, 30, 0x9fc4f2, 2.4);         // tall strip, left, cool
    soft(170, 50, -40, 150, -220, 0xffe2c0, 2.6);        // rim, behind
    const rt = pm.fromScene(sc, 0.015, 1, 1000); pm.dispose();
    return rt.texture;
  }

  // Dress a scene. Returns the lights so a caller can trim them.
  function dress(scene, renderer, kind, opt) {
    kind = kind || 'hotel'; opt = opt || {};
    const room = new THREE.Group(); room.name = 'room'; scene.add(room);
    scene.environment = environment(renderer, kind);
    if (opt.backdrop !== false) room.add(backdrop(kind));

    const key = new THREE.SpotLight(0xffe6c8, kind === 'hotel' ? 1.5 : 1.7, 0, 0.62, 0.7, 0);
    key.position.set(74, 150, 96); key.target.position.set(0, 12, 0);
    key.castShadow = true; key.shadow.mapSize.set(opt.shadowSize || 2048, opt.shadowSize || 2048);
    key.shadow.camera.near = 60; key.shadow.camera.far = 330; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.12; key.shadow.radius = 4;
    room.add(key, key.target);
    const moon = new THREE.DirectionalLight(0x86aee6, 0.55); moon.position.set(-60, 70, -120); room.add(moon);

    if (kind === 'hotel') {
      const warm = new THREE.PointLight(0xffa557, 1.5, 170, 1.7); warm.position.set(-64, 34, -14); room.add(warm);
      const t = srgb(wood()); t.wrapS = t.wrapT = THREE.RepeatWrapping;
      const top = new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, metalness: 0, envMapIntensity: 0.75 });
      const slab = new THREE.Shape(), hw = 95, hd = 45, r = 7;
      slab.moveTo(-hw + r, -hd); slab.lineTo(hw - r, -hd); slab.absarc(hw - r, -hd + r, r, -PI / 2, 0); slab.lineTo(hw, hd - r); slab.absarc(hw - r, hd - r, r, 0, PI / 2);
      slab.lineTo(-hw + r, hd); slab.absarc(-hw + r, hd - r, r, PI / 2, PI); slab.lineTo(-hw, -hd + r); slab.absarc(-hw + r, -hd + r, r, PI, 1.5 * PI);
      const dg = new THREE.ExtrudeGeometry(slab, { depth: 2, bevelEnabled: true, bevelThickness: 0.9, bevelSize: 0.9, bevelOffset: -0.9, bevelSegments: 5, curveSegments: 14 });
      dg.rotateX(-PI / 2); dg.computeBoundingBox();
      const dp = dg.attributes.position, du = dg.attributes.uv; for (let i = 0; i < dp.count; i++) du.setXY(i, dp.getX(i) / 190 + 0.5, dp.getZ(i) / 90 + 0.5 - dp.getY(i) / 90);
      const desk = new THREE.Mesh(dg, top); desk.position.set(0, -2.9, -2); desk.receiveShadow = true; room.add(desk);
      const floor = new THREE.Mesh(new THREE.CircleGeometry(330, 48), lin({ color: 0x1f1814, roughness: 1, envMapIntensity: 0.3 })); floor.rotation.x = -PI / 2; floor.position.y = FLOOR_Y; room.add(floor);
      if (opt.props !== false) props(room);
      if (opt.contact !== false) room.add(contact(53, 35, 0, 0, DESK_Y, 0.72));
    } else {
      // Polished stone: the caller adds a mirrored copy of its subject below.
      const c = canvas(1024, 1024), g = c.getContext('2d'), r = rng(8); g.fillStyle = '#5a5f66'; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 26000; i++) { const v = 60 + r() * 90; g.fillStyle = `rgba(${v},${v},${v + 6},.35)`; g.fillRect(r() * 1024, r() * 1024, 1 + r() * 2, 1 + r() * 2); }
      g.fillStyle = 'rgba(16,18,21,.7)'; g.fillRect(0, 0, 1024, 3); g.fillRect(0, 0, 3, 1024);
      const t = srgb(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10);
      
      const floor = new THREE.Mesh(new THREE.CircleGeometry(330, 64), new THREE.MeshStandardMaterial({ map: t, color: 0x8a8a8a, roughness: 0.22, metalness: 0.1, transparent: true, opacity: 0.86 }));
      floor.rotation.x = -PI / 2; floor.receiveShadow = true; room.add(floor);
    }
    return { room, key, moon };
  }

  // Camera distance and look-at height for a deploy value and a canvas aspect.
  function frame(t, aspect) {
    const lift = ease((t - 0.12) / 0.33), wide = ease((t - 0.4) / 0.3), end = ease((t - 0.84) / 0.12);
    const open = ease(t / 0.14);
    let dist = 116 + 16 * open + 6 * lift + 14 * wide + 2 * end;
    const ty = 9 + 10 * open + 4 * lift + 2 * wide;
    const ref = 1.5;
    if (aspect < ref) dist *= Math.min(1.5, ref / aspect);
    return { dist, targetY: ty };
  }
  function placeCamera(camera, t, aspect, az, pol) {
    if (az === undefined) az = VIEW.az; if (pol === undefined) pol = VIEW.pol;
    const f = frame(t, aspect), s = Math.sin(pol);
    camera.position.set(f.dist * s * Math.sin(az), f.targetY + f.dist * Math.cos(pol), f.dist * s * Math.cos(az));
    camera.lookAt(0, f.targetY, 0);
  }

  // Creates the context first, so a browser without WebGL fails quietly.
  function makeRenderer(cv, opts) {
    if (!cv) cv = document.createElement('canvas');
    const attrs = Object.assign({ alpha: false, antialias: true, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, failIfMajorPerformanceCaveat: false }, opts);
    let gl = null;
    try { gl = cv.getContext('webgl2', attrs) || cv.getContext('webgl', attrs); } catch (e) { gl = null; }
    if (!gl) throw new Error('WebGL unavailable');
    const r = new THREE.WebGLRenderer(Object.assign({ canvas: cv, context: gl }, attrs));
    r.setClearColor(0x0f0c0a, 1);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    r.outputEncoding = THREE.sRGBEncoding;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    return r;
  }

  window.StoworkStudio = { VIEW, dress, environment, frame, placeCamera, makeRenderer, contact };
})();
