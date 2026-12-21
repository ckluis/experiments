// patio.js — where omegaClass stands: a stone patio at dusk, with a cedar
// screen, string lights and planters, plus the lights and camera framing.
// Shared by the configurator (app.js) and by render.html, which shoots
// assets/*.webp, so the stills match the live model.
//
// Everything is drawn here; there are no image files.
// Classic script; defines one global: OmegaPatio. Requires THREE (r128).
(function () {
  'use strict';
  const PI = Math.PI;
  const VIEW = { az: 0.2, pol: 1.47 };
  const TARGET = [2, 126, 10];

  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function srgb(c) { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; }
  const lin = (o) => { const m = new THREE.MeshStandardMaterial(o); m.color.convertSRGBToLinear(); return m; }; // r128 does not convert hex colours
  function noise2(seed) {
    const r = rng(seed), T = new Float32Array(65536); for (let i = 0; i < 65536; i++) T[i] = r();
    return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (i, j) => T[((i & 255) << 8) | (j & 255)];
      return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v; };
  }
  function paint(w, h, f) { const c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = f(x / w, y / h), i = (y * w + x) * 4; im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return c; }

  // --- the garden and sky all around, out of focus. u = azimuth / 2π, the lit
  // house stands behind the camera (u ≈ 0) and is what the steel reflects.
  let panoC = null;
  function panorama() {
    if (panoC) return panoC;
    const s = canvas(512, 128), g = s.getContext('2d'), r = rng(6);
    const q = g.createLinearGradient(0, 0, 0, 128);
    [[0, '#0b1426'], [0.3, '#1b2f4d'], [0.48, '#4a5573'], [0.58, '#a9705a'], [0.64, '#d98f58'], [0.66, '#1a1a18'], [1, '#0d0d0c']].forEach((c) => q.addColorStop(c[0], c[1]));
    g.fillStyle = q; g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 150; i++) { const x = r() * 512, h = 10 + r() * 24, w = 10 + r() * 22; g.fillStyle = ((v) => `rgb(${14 + v},${22 + v},${26 + v})`)(r() * 13); g.beginPath(); g.ellipse(x, 84 - h * 0.35, w, h, 0, 0, 7); g.fill(); }
    // house: warm windows on both sides of u = 0
    for (const [a, b] of [[-0.16, 0.13]]) { const x0 = a * 512, w = (b - a) * 512; for (const o of [0, 512]) { g.fillStyle = '#2a221c'; g.fillRect(x0 + o, 34, w, 62); for (let i = 0; i < 5; i++) { const x = x0 + o + 8 + i * (w - 12) / 5; const l = g.createLinearGradient(0, 46, 0, 92); l.addColorStop(0, '#ffdfb8'); l.addColorStop(1, '#c9966a'); g.fillStyle = l; g.fillRect(x, 46, (w - 60) / 5, 46); } } }
    panoC = canvas(4096, 1024); const k = panoC.getContext('2d'); k.imageSmoothingQuality = 'high'; const m = canvas(1024, 256), mk = m.getContext('2d'); mk.imageSmoothingQuality = 'high'; mk.drawImage(s, 0, 0, 1024, 256); k.drawImage(m, 0, 0, 4096, 1024);
    k.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 150; i++) { const x = r() * 4096, y = 560 + r() * 110, R = 4 + r() * 11, a = 0.08 + r() * 0.35; const w = k.createRadialGradient(x, y, 0, x, y, R); w.addColorStop(0, `rgba(255,190,110,${a})`); w.addColorStop(0.85, `rgba(255,176,96,${a})`); w.addColorStop(1, 'rgba(255,170,90,0)'); k.fillStyle = w; k.beginPath(); k.arc(x, y, R, 0, 7); k.fill(); }
    return panoC;
  }
  let panoT = null;
  function sky() {
    panoT = panoT || srgb(panorama());
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1500, 1500, 1900, 96, 1, true), new THREE.MeshBasicMaterial({ map: panoT, side: THREE.BackSide, depthWrite: false }));
    m.position.y = 330; m.renderOrder = -10; return m;
  }

  function pavers() {
    const n = noise2(2), n2 = noise2(5);
    // 4 × 4 slabs, broken-bond, each its own shade
    return paint(1024, 1024, (u, v) => {
      const row = Math.floor(v * 4), x = u * 4 + (row % 2) * 0.5, bx = Math.floor(x) % 4, fx = x % 1, fy = (v * 4) % 1, id = n(bx * 9.1 + 0.3, row * 5.7), j = Math.min(fx, 1 - fx, fy, 1 - fy);
      const k = (0.70 + id * 0.34) * (0.80 + n(u * 14, v * 14) * 0.22 + n2(u * 90, v * 90) * 0.16) * (j < 0.012 ? 0.34 : j < 0.022 ? 0.8 : 1);
      return [112 * k, 110 * k, 108 * k];
    });
  }
  function cedar() {
    const n = noise2(12), n2 = noise2(13);
    return paint(1024, 512, (u, v) => {
      const b = Math.floor(v * 16), f = (v * 16) % 1, o = b * 13.7, g = n(u * 7 + o, v * 180 + o), h = n2(u * 60 + o, v * 700), id = n(b * 3.3, 7.7), gap = f < 0.09 ? 0.12 : f < 0.14 ? 0.7 : 1;
      const k = (0.62 + id * 0.42) * (0.66 + g * 0.42 + h * 0.18) * gap; return [150 * k, 112 * k, 82 * k];
    });
  }

  function leaves(n, seed, place, size, color) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.42, 0.45, 0.06, 0, 1, 0, -0.42, 0.45, 0.06], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
    const im = new THREE.InstancedMesh(g, lin({ color: 0xffffff, roughness: 0.72, side: THREE.DoubleSide }), n), o = new THREE.Object3D(), r = rng(seed), c = new THREE.Color();
    for (let i = 0; i < n; i++) { place(o, r); o.scale.set(size[0] * (0.7 + r() * 0.6), size[1] * (0.7 + r() * 0.6), 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); c.set(color).convertSRGBToLinear().multiplyScalar(0.55 + r() * 0.8); im.setColorAt(i, c); }
    im.castShadow = im.receiveShadow = true; return im;
  }

  let blobT = null;
  function contact(w, d, x, z, op) {
    if (!blobT) { const c = canvas(128, 128), g = c.getContext('2d'), im = g.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const u = Math.max(Math.abs(i - 63.5) - 40, 0) / 23, v = Math.max(Math.abs(j - 63.5) - 40, 0) / 23; im.data[(j * 128 + i) * 4 + 3] = 255 * Math.pow(Math.max(0, 1 - Math.hypot(u, v)), 2); } g.putImageData(im, 0, 0); blobT = new THREE.CanvasTexture(c); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.58, d * 1.58), new THREE.MeshBasicMaterial({ map: blobT, color: 0, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -PI / 2; m.position.set(x, 0.3, z); m.renderOrder = 1; return m;
  }

  function environment(renderer) {
    const sc = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer); sc.add(sky());
    const cap = new THREE.Mesh(new THREE.CircleGeometry(1500, 32), new THREE.MeshBasicMaterial({ color: 0x060c18 })); cap.rotation.x = PI / 2; cap.position.y = 1270; sc.add(cap);
    const flo = new THREE.Mesh(new THREE.CircleGeometry(1500, 32), new THREE.MeshBasicMaterial({ color: 0x17140f })); flo.rotation.x = -PI / 2; flo.position.y = -90; sc.add(flo);
    const soft = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
    soft(900, 260, 200, 1000, 500, 0xf4efe8, 2.8);
    soft(150, 760, 1000, 380, 620, 0xffe2c0, 3.0);
    soft(220, 760, -1050, 380, 480, 0x8fb4ea, 1.5);
    soft(90, 620, -420, 300, 1080, 0xf6ead8, 1.6);
    const rt = pm.fromScene(sc, 0.01, 1, 4000); pm.dispose(); return rt.texture;
  }

  function dress(scene, renderer, opt) {
    opt = opt || {};
    const room = new THREE.Group(); room.name = 'patio'; scene.add(room);
    scene.environment = environment(renderer); room.add(sky());
    const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; room.add(o); return o; };

    const pt = srgb(pavers()); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(7, 7);
    const stone = lin({ map: pt, color: 0xffffff, roughness: 0.62, bumpMap: pt, bumpScale: 0.8, envMapIntensity: 0.55 });
    const ground = add(new THREE.PlaneGeometry(1960, 1960), stone, 0, 0, 0); ground.rotation.x = -PI / 2; ground.castShadow = false;
    room.add(contact(238, 66, 0, 0, 0.82));

    // cedar screen, washed by lights at its foot
    const ct = srgb(cedar()); ct.wrapS = THREE.RepeatWrapping; ct.repeat.set(2.4, 1);
    const wash = canvas(512, 128), wg = wash.getContext('2d'); wg.fillStyle = '#000'; wg.fillRect(0, 0, 512, 128); wg.globalCompositeOperation = 'lighter';
    for (const x of [40, 150, 256, 362, 472]) { const q = wg.createRadialGradient(x, 128, 2, x, 128, 105); q.addColorStop(0, 'rgba(255,190,110,.95)'); q.addColorStop(0.4, 'rgba(220,130,62,.4)'); q.addColorStop(1, 'rgba(120,60,20,0)'); wg.fillStyle = q; wg.save(); wg.translate(x, 0); wg.scale(0.62, 1); wg.translate(-x, 0); wg.fillRect(0, 0, 512, 128); wg.restore(); }
    const cedarM = lin({ map: ct, color: 0xffffff, roughness: 0.8, envMapIntensity: 0.35 });
    const screen = add(new THREE.BoxGeometry(860, 215, 5), cedarM, 0, 109, -128); screen.castShadow = false;
    // the wash multiplies the boards rather than fogging them
    const washM = new THREE.MeshBasicMaterial({ map: ct, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, alphaMap: new THREE.CanvasTexture(wash) }); washM.map = srgb(cedar()); washM.map.wrapS = THREE.RepeatWrapping;
    const wp = new THREE.Mesh(new THREE.PlaneGeometry(860, 215), washM); wp.position.set(0, 109, -125.2); room.add(wp);
    for (const x of [-430, -215, 0, 215, 430]) add(new THREE.BoxGeometry(9, 222, 9), lin({ color: 0x3b2a1f, roughness: 0.8 }), x, 111, -133);

    // planters
    const concrete = lin({ color: 0x8b8781, roughness: 0.9 }), soil = lin({ color: 0x20180f, roughness: 1 });
    for (const [x, z, s] of [[-186, -70, 1], [192, -66, 1.05]]) {
      const w = 46 * s; add(new THREE.BoxGeometry(w, 44, w), concrete, x, 22, z); add(new THREE.BoxGeometry(w - 5, 1, w - 5), soil, x, 44.2, z); room.add(contact(w, w, x, z, 0.7));
      const R = 31 * s; const core = add(new THREE.SphereGeometry(R * 0.9, 24, 18), lin({ color: 0x14200e, roughness: 1 }), x, 44 + R * 0.92, z); core.castShadow = true;
      const im = leaves(2600, 7 + x, (o, r) => { const a = r() * 2 * PI, y = r() * 2 - 1, q = Math.sqrt(1 - y * y), k = R * (0.88 + r() * 0.13); o.position.set(Math.cos(a) * q * k, y * k, Math.sin(a) * q * k); o.lookAt(o.position.x * 3 + (r() - 0.5) * 60, o.position.y * 3 + (r() - 0.2) * 60, o.position.z * 3 + (r() - 0.5) * 60); o.rotateX(0.9); }, [3.1, 4.4], 0x4d7032); im.position.set(x, 44 + R * 0.92, z); room.add(im);
    }
    for (const [x, seed] of [[-268, 3], [274, 4], [-330, 8], [338, 9]]) { const im = leaves(420, seed, (o, r) => { const a = r() * 6.3, q = Math.sqrt(r()) * 14; o.position.set(Math.cos(a) * q, 0, Math.sin(a) * q); o.rotation.set((r() - 0.5) * 0.9, r() * 6.3, (r() - 0.5) * 0.9); }, [3.4, 105], 0x748049); im.position.set(x, 0, -92); room.add(im); }

    // string lights
    const glowC = canvas(64, 64), gg = glowC.getContext('2d'), gr = gg.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,214,150,.9)'); gr.addColorStop(0.2, 'rgba(255,180,96,.32)'); gr.addColorStop(1, 'rgba(255,150,60,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, 64, 64);
    const glowM = new THREE.SpriteMaterial({ map: srgb(glowC), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }), bulbM = new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), wire = lin({ color: 0x0b0b0b, roughness: 0.9 });
    const strand = (a, b, sag, n) => { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 4 * sag * u * (1 - u), a[2] + (b[2] - a[2]) * u)); } const c = new THREE.CatmullRomCurve3(pts); const t = add(new THREE.TubeGeometry(c, 80, 0.45, 6), wire, 0, 0, 0); t.castShadow = false;
      for (let i = 1; i < n; i++) { const p = c.getPointAt(i / n); const o = add(new THREE.SphereGeometry(2.3, 14, 12), bulbM, p.x, p.y - 4.5, p.z); o.castShadow = o.receiveShadow = false; o.scale.y = 1.25; add(new THREE.CylinderGeometry(1, 1, 3, 10), wire, p.x, p.y - 1.4, p.z).castShadow = false; const s = new THREE.Sprite(glowM); s.position.copy(o.position); s.scale.setScalar(34); room.add(s); } };
    strand([-430, 292, -133], [430, 300, -133], 40, 13); strand([-430, 300, -133], [120, 340, 420], 46, 12); strand([430, 300, -133], [-60, 340, 420], 46, 12);
    for (const x of [-430, 430]) add(new THREE.CylinderGeometry(3, 3, 304, 14), lin({ color: 0x1a1613, roughness: 0.7 }), x, 152, -133);

    // light
    const key = new THREE.SpotLight(0xfff0de, 1.1, 0, 0.5, 0.8, 0); key.color.convertSRGBToLinear(); key.position.set(330, 430, 480); key.target.position.set(0, 80, 0); key.castShadow = true; key.shadow.mapSize.set(opt.shadowSize || 2048, opt.shadowSize || 2048); key.shadow.camera.near = 300; key.shadow.camera.far = 1200; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.5; key.shadow.radius = 4; room.add(key, key.target);
    const dusk = new THREE.DirectionalLight(0x7f9cd4, 0.55); dusk.position.set(-300, 260, -120); room.add(dusk);
    return { room, key, dusk };
  }

  // Distance that fits the open station (roofs up) in a given aspect.
  function distance(fov, aspect) { const v = fov * PI / 360, h = Math.atan(Math.tan(v) * aspect); return Math.max(150 / Math.tan(v), 150 / Math.tan(h)) + 78; }
  function makeRenderer(cv, opts) {
    const r = new THREE.WebGLRenderer(Object.assign({ canvas: cv || undefined, antialias: true, alpha: false }, opts));
    r.setClearColor(0x0b0b0d, 1); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.outputEncoding = THREE.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; return r;
  }
  window.OmegaPatio = { VIEW, TARGET, dress, distance, makeRenderer };
})();
