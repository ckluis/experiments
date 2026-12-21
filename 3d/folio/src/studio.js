// studio.js — the room FOLIO stands in: a linoleum desk against a plaster wall,
// with a daylight and a dusk setting that crossfade. Everything is drawn here,
// so the live stage (app.js) and the stills (render.html) are the same scene.
// Classic script; defines FolioStudio. Requires THREE (r128) and folioModel.js.
(function () {
  'use strict';
  const PI = Math.PI, { slab, plan, rrect, merge, box, cyl, at, cv, tex, rng, screenMaterial } = window.FolioKit;
  const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
  const lin = (o) => { const m = new THREE.MeshStandardMaterial(o); m.color.convertSRGBToLinear(); return m; };
  const mesh = (p, g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = o.receiveShadow = true; p.add(o); return o; };

  // Each screen lights its own keys. The lamp that stands in for a screen is a
  // point, so its mirror image would be a hot dot; keep the light, drop the dot.
  THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(/(#if \( NUM_SPOT_LIGHTS > 0 \) && defined\( RE_Direct \))([\s\S]*?)(#endif\s*#if \( NUM_DIR_LIGHTS)/, '$1\nvec3 specBefore = reflectedLight.directSpecular;$2\nreflectedLight.directSpecular = mix( specBefore, reflectedLight.directSpecular, .05 );\n$3');

  // Painted small, then enlarged, which blurs the shapes like a fast lens.
  // u = 0.5 is straight behind the desk, u = 0 is behind the camera.
  function wall(dusk) {
    const s = cv(512, 128), g = s.getContext('2d'), Q = (u) => u * 512, V = (v) => v * 128;
    const grad = (a, b, l) => { const q = g.createLinearGradient(0, V(a), 0, V(b)); l.forEach((c, i) => q.addColorStop(i / (l.length - 1), c)); return q; };
    const pool = (u, v, r, c) => { const q = g.createRadialGradient(Q(u), V(v), 0, Q(u), V(v), r * 512); q.addColorStop(0, c); q.addColorStop(0.45, c.replace(/[\d.]+\)$/, (a) => parseFloat(a) * 0.42 + ')')); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(0, 0, 512, 128); };
    g.fillStyle = dusk ? grad(0, 1, ['#0d1212', '#151c1b', '#121716', '#080a0a']) : grad(0, 1, ['#c3c6be', '#cfd1c8', '#c2c4ba', '#8c8f85']); g.fillRect(0, 0, 512, 128);
    if (dusk) { pool(0.36, 0.62, 0.17, 'rgba(226,132,70,.42)'); pool(0.62, 0.3, 0.2, 'rgba(66,98,120,.30)'); }
    else {
      pool(0.42, 0.35, 0.22, 'rgba(255,250,236,.40)');
      g.save(); g.fillStyle = 'rgba(255,246,222,.62)';           // window light on the plaster
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const u = 0.335 + i * 0.036, v = 0.12 + j * 0.24; g.beginPath(); g.moveTo(Q(u), V(v)); g.lineTo(Q(u + 0.032), V(v + 0.03)); g.lineTo(Q(u + 0.044), V(v + 0.25)); g.lineTo(Q(u + 0.012), V(v + 0.22)); g.fill(); }
      g.restore();
    }
    for (const u of [0.02, 0.9]) {                                // the window itself, behind the camera
      g.fillStyle = dusk ? grad(0.08, 0.7, ['#0b1a2c', '#1f3d58', '#a0644a']) : grad(0.08, 0.7, ['#f4f8fa', '#ffffff', '#f3f1e6']); g.fillRect(Q(u), V(0.08), Q(0.075), V(0.62));
      g.fillStyle = dusk ? '#0a0d0d' : '#a9aca3'; g.fillRect(Q(u + 0.036), V(0.08), 2, V(0.62)); g.fillRect(Q(u), V(0.36), Q(0.075), 1.5);
    }
    g.fillStyle = dusk ? '#0d1110' : '#9fa298'; g.fillRect(Q(0.72), V(0.44), Q(0.12), V(0.4));   // low cabinet
    const c = cv(4096, 1024), k = c.getContext('2d'), m = cv(1536, 384), mk = m.getContext('2d'); mk.imageSmoothingQuality = k.imageSmoothingQuality = 'high';
    mk.filter = 'blur(6px)'; mk.drawImage(s, 0, 0, 1536, 384); k.drawImage(m, 0, 0, 4096, 1024);
    const n = cv(256, 256), nk = n.getContext('2d'), im = nk.createImageData(256, 256), r = rng(9);  // hides banding
    for (let i = 0; i < 65536; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = r() * 255; im.data[i * 4 + 3] = dusk ? 3 : 4; }
    nk.putImageData(im, 0, 0); k.fillStyle = k.createPattern(n, 'repeat'); k.fillRect(0, 0, 4096, 1024);
    return tex(c, true);
  }
  function lino() {
    const n = 1024, c = cv(n, n), g = c.getContext('2d'), r = rng(17); g.fillStyle = '#56614f'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 5200; i++) { const x = r() * n, y = r() * n, w = 8 + r() * 46, h = 1 + r() * 2.4, d = r() < 0.5; g.fillStyle = d ? 'rgba(62,72,58,.10)' : 'rgba(118,132,110,.09)'; for (const ox of [0, -n]) g.fillRect(x + ox, y, w, h); }
    for (let i = 0; i < 14000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(48,56,46,.16)' : 'rgba(150,162,140,.10)'; g.fillRect(r() * n, r() * n, 1 + r(), 1); }
    const t = tex(c, true); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  let soft = null;
  function shadowTex() {
    if (soft) return soft;
    const c = cv(128, 128), g = c.getContext('2d'), im = g.createImageData(128, 128);
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const u = Math.max(Math.abs(i - 63.5) - 42, 0) / 21, v = Math.max(Math.abs(j - 63.5) - 42, 0) / 21; im.data[(j * 128 + i) * 4 + 3] = 255 * Math.pow(clamp(1 - Math.hypot(u, v), 0, 1), 2.2); }
    g.putImageData(im, 0, 0); return (soft = tex(c));
  }
  function contact(w, d, op) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, d * 1.5), new THREE.MeshBasicMaterial({ map: shadowTex(), color: 0, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.x = -PI / 2; m.position.y = 0.012; m.renderOrder = 1; return m;
  }

  function environment(renderer, dayWall) {
    const sc = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(200, 200, 300, 64, 1, true), new THREE.MeshBasicMaterial({ map: dayWall, side: THREE.BackSide })); b.position.y = 60; sc.add(b);
    const disc = (y, c, up) => { const m = new THREE.Mesh(new THREE.CircleGeometry(200, 32), new THREE.MeshBasicMaterial({ color: c })); m.rotation.x = up ? -PI / 2 : PI / 2; m.position.y = y; sc.add(m); };
    disc(200, 0x55584f); disc(-3, 0x1d221c, true);
    const panel = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
    panel(130, 150, -170, 90, 70, 0xfff4e0, 4.4); panel(150, 40, 20, 170, -80, 0xe8f2ff, 3.4); panel(36, 170, 180, 70, 10, 0xdce9ff, 2.2); panel(90, 60, 30, 185, 60, 0xffffff, 1.6); panel(260, 60, 0, 28, 185, 0xf2efe4, 1.25);
    const t = pm.fromScene(sc, 0.012, 1, 1000).texture; pm.dispose(); return t;
  }

  function props(room) {
    const L = (p, m, x, y, z, par) => mesh(par || room, new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(q[0], q[1])), 64), m, x, y, z);
    const clay = lin({ color: 0xd9d5c8, roughness: 0.42, side: THREE.DoubleSide });
    const cup = new THREE.Group(); cup.position.set(41.5, 0, -3); cup.rotation.y = -0.5; room.add(cup);
    L([[0, .35], [3.3, .35], [3.75, .7], [3.95, 1.6], [3.95, 8.4], [3.82, 8.6], [3.68, 8.4], [3.68, 1.5], [3.2, .9], [0, .9]], clay, 0, 0, 0, cup);
    mesh(cup, new THREE.CylinderGeometry(3.67, 3.67, 0.05, 40), lin({ color: 0x24140c, roughness: 0.75, envMapIntensity: 0.3 }), 0, 7.4, 0);
    const ear = mesh(cup, new THREE.TorusGeometry(2.1, 0.42, 14, 32, PI * 1.1), clay, 3.9, 4.8, 0); ear.rotation.z = -PI * 0.55; cup.add(contact(8.4, 8.4, 0.5));
    const book = new THREE.Group(); book.position.set(-46, 0, -2); book.rotation.y = 0.2; room.add(book);
    mesh(book, slab(12.4, 18.6, 1.5, 0.1), lin({ color: 0xe6e1d2, roughness: 0.95 }), 0, 0.16, 0);
    const cloth = lin({ color: 0xc9502a, roughness: 0.85 }); mesh(book, slab(13, 19.2, 0.17, 0.12, 0.05), cloth, 0, 0, 0); mesh(book, slab(13, 19.2, 0.17, 0.12, 0.05), cloth, 0, 1.64, 0); mesh(book, at(slab(0.18, 19.2, 1.6, 0.05), 0, 0, 0), cloth, -6.42, 0.1, 0); book.add(contact(13, 19.2, 0.5));
    const pen = mesh(book, new THREE.CylinderGeometry(0.36, 0.36, 14, 6), lin({ color: 0x20302b, roughness: 0.5 }), 1, 2.14, 0.5); pen.rotation.set(PI / 2, 0, 0.45);
    const tip = mesh(book, new THREE.ConeGeometry(0.36, 1.3, 6), lin({ color: 0xd8b98a, roughness: 0.8 }), 1, 2.14, 0.5); tip.rotation.copy(pen.rotation); tip.translateY(7.6);
    return { cup, book };
  }

  // A plain silver laptop on a bent-steel stand, for host and split modes.
  function laptop(shared) {
    const g = new THREE.Group(); g.name = 'laptop';
    const al = lin({ color: 0xaeb3b4, metalness: 0.85, roughness: 0.4 }), st = lin({ color: 0x2b2f30, metalness: 0.7, roughness: 0.45 }), dk = lin({ color: 0x0c0d0e, roughness: 0.5 });
    const body = new THREE.Group(); body.position.y = 14.6; body.rotation.x = 0.1; g.add(body);
    mesh(body, slab(31.2, 22, 1.1, 1, 0.12, 0.3), al); mesh(body, slab(27.4, 9.6, 0.02, 0.3), dk, 0, 1.09, -3.4); mesh(body, slab(12, 7.4, 0.02, 0.4), lin({ color: 0x969b9d, metalness: 0.7, roughness: 0.42 }), 0, 1.09, 6.4);
    const kk = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) kk.push(at(slab(1.66, 1.6, 0.1, 0.18, 0.04), (c - 6.5) * 1.92, 1.09, -7.2 + r * 1.9)); mesh(body, merge(kk), lin({ color: 0x1b1d1f, roughness: 0.6 }));
    const lid = new THREE.Group(); lid.position.set(0, 1.0, -10.6); lid.rotation.x = -1.92; body.add(lid);
    const sh = rrect(new THREE.Shape(), -15.6, 0.1, 15.6, 21.4, [1, 1, 0.2, 0.2]); mesh(lid, plan(sh, -0.24, 0.24, 0.08), al);
    mesh(lid, plan(rrect(new THREE.Shape(), -15.3, 0.6, 15.3, 21.1, [0.8, 0.8, 0.1, 0.1]), -0.255, -0.2, 0), dk);
    const q = new THREE.PlaneGeometry(29.6, 18.5); q.rotateX(PI / 2); { const uv = q.attributes.uv, p = q.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 29.6 + 0.5, p.getZ(i) / 18.5 + 0.5); }
    const blank = tex(cv(4, 4)), own = Object.assign({}, shared, { uOn: { value: 1 }, uSlot: { value: 0.35 }, uOwn: { value: 1 }, uTex: { value: blank }, uCur: { value: new THREE.Vector3() } });
    const s = mesh(lid, q, screenMaterial(own), 0, -0.262, 11.1); s.castShadow = false;
    for (const x of [-9.5, 9.5]) { mesh(g, slab(2, 21, 0.35, 0.5, 0.05), st, x, 0, 0); const a = mesh(g, slab(2, 15.6, 0.35, 0.2, 0.05), st, x, 7.4, -8.4); a.rotation.x = PI / 2 - 0.06; a.position.y = 7.6; const b = mesh(g, slab(2, 21, 0.35, 0.3, 0.05), st, x, 14.2, 0); b.rotation.x = 0.1; }
    g.add(contact(23, 21, 0.45));
    const glow = new THREE.SpotLight(0x3f8cff, 0, 70, 1.2, 0.9, 1.4); glow.position.set(0, 27, -6); glow.target.position.set(0, 14, 8); g.add(glow, glow.target);
    return { g, own, glow };
  }

  function makeRenderer(canvas, opt) {
    const a = Object.assign({ antialias: true, alpha: false, powerPreference: 'high-performance' }, opt);
    canvas = canvas || document.createElement('canvas');
    const gl = canvas.getContext('webgl2', a) || canvas.getContext('webgl', a); if (!gl) throw new Error('WebGL unavailable');
    const r = new THREE.WebGLRenderer(Object.assign({ canvas, context: gl }, a));
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.outputEncoding = THREE.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; return r;
  }

  const EMBER = new THREE.Color(1, 0.24, 0.05), TIDE = new THREE.Color(0.12, 0.42, 1), KE = new THREE.Color(1, 0.42, 0.16), KT = new THREE.Color(0.35, 0.66, 1);

  function createStage(renderer, opt) {
    opt = opt || {};
    const scene = new THREE.Scene(), room = new THREE.Group(); scene.add(room);
    const folio = window.createFolio(); scene.add(folio.root);
    const day = wall(false), dusk = wall(true); scene.environment = environment(renderer, day);
    const cylG = new THREE.CylinderGeometry(200, 200, 300, 96, 1, true);
    const back = (t, tr) => { const m = new THREE.Mesh(cylG, new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false, transparent: !!tr, opacity: tr ? 0 : 1, toneMapped: false })); m.position.y = 60; m.renderOrder = tr ? -9 : -10; room.add(m); return m; };
    back(day); const night = back(dusk, true);

    const lt = lino(), top = new THREE.MeshStandardMaterial({ map: lt, roughness: 0.62, envMapIntensity: 0.55 });
    const dg = plan(rrect(new THREE.Shape(), -82, -78, 82, 72, 3), -0.35, 0, 0.05, 14), p = dg.attributes.position, uv = dg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 60, p.getZ(i) / 60);
    const desk = mesh(room, dg, top); desk.castShadow = false;
    mesh(room, plan(rrect(new THREE.Shape(), -82, -78, 82, 72, 3), -2.6, -0.35, 0.08, 14), lin({ color: 0xb98f5e, roughness: 0.6 })).castShadow = false;
    const fl = mesh(room, new THREE.CircleGeometry(200, 48), lin({ color: 0x6f6a5e, roughness: 1, envMapIntensity: 0.3 }), 0, -72, 0); fl.rotation.x = -PI / 2;
    const things = props(room), lap = laptop(folio.shared); scene.add(lap.g);
    const cableM = lin({ color: 0x1c1f20, roughness: 0.7 }), cable = mesh(scene, new THREE.BufferGeometry(), cableM), plugs = mesh(scene, merge([at(slab(1.1, 1.9, 0.6, 0.25, 0.1, 0.1), 0, -0.3, -0.95)]), folio.materials.ember);

    const key = new THREE.DirectionalLight(0xffefd6, 1); key.position.set(-95, 120, 70); key.target.position.set(0, 2, 0); key.castShadow = true;
    const ss = opt.shadow || 2048; key.shadow.mapSize.set(ss, ss); Object.assign(key.shadow.camera, { near: 60, far: 280, left: -62, right: 62, top: 46, bottom: -46 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 5;
    const fill = new THREE.HemisphereLight(0xe9f0f4, 0x59624f, 1), rim = new THREE.DirectionalLight(0x9dbfe0, 1); rim.position.set(40, 60, -90);
    const lamp = new THREE.PointLight(0xff9a55, 0, 130, 1.5); lamp.position.set(52, 34, -20);
    scene.add(key, key.target, fill, rim, lamp);

    const blobs = {}; for (const n in folio.modules) { blobs[n] = contact(20.4, 20.4, 0.5); scene.add(blobs[n]); }
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: (() => { const c = cv(128, 128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(0.5, 'rgba(255,255,255,.28)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return tex(c); })() })); pool.rotation.x = -PI / 2; pool.position.set(0, 0.014, 13); pool.renderOrder = 2; scene.add(pool);

    const mats = new Map(); scene.traverse((o) => { if (o.material && o.material.isMeshStandardMaterial) mats.set(o.material, o.material.envMapIntensity); });
    const S = { dusk: 0, host: 0 }, V = (x, y, z) => new THREE.Vector3(x, y, z); let lastCable = '';

    // Bring lights, shadows, laptop and cable in line with the model's state.
    function sync() {
      const d = S.dusk, m = folio.modules, bright = folio.shared.uBright.value;
      night.material.opacity = d;
      key.intensity = lerp(1.35, 0.10, d); fill.intensity = lerp(0.26, 0.05, d); rim.intensity = lerp(0.35, 0.42, d); lamp.intensity = lerp(0, 0.9, d);
      const e = lerp(1, 0.24, d); mats.forEach((v, k) => { k.envMapIntensity = v * e; });
      const c = new THREE.Color(0, 0, 0); let sum = 0;
      for (const n in m) {
        const q = m[n], o = q.own.uOwn.value, on = q.own.uOn.value * bright * clamp(q.open / 60, 0, 1), col = EMBER.clone().lerp(TIDE, o);
        q.glow.color.copy(col); q.glow.intensity = on * lerp(0.3, 1.3, d);
        q.km.emissive.copy(KE).lerp(KT, o); q.km.emissiveIntensity = on * lerp(0.15, 1.5, d);
        c.add(col.multiplyScalar(on)); sum += on;
        const h = q.g.position.y; blobs[n].position.set(q.g.position.x, 0.012, q.g.position.z); blobs[n].material.opacity = 0.5 * clamp(1 - h / 7, 0, 1); blobs[n].visible = h < 7;
      }
      pool.material.color.copy(c.multiplyScalar(0.33 * lerp(0.015, 0.07, d))); pool.visible = sum > 0.01;
      const k = S.host, kk = k * k * (3 - 2 * k); lap.g.visible = k > 0.003; lap.g.position.set(lerp(95, 0, kk), 0, -30); lap.g.rotation.y = lerp(-0.5, 0, kk);
      lap.own.uOn.value = clamp(k * 3 - 2, 0, 1); lap.glow.intensity = lap.own.uOn.value * lerp(0.2, 1, d);
      const px = m.deck.g.position.x - 1.6, pz = m.deck.g.position.z - 10.2, id = [k > 0.75, px.toFixed(2), pz.toFixed(2)].join();
      cable.visible = plugs.visible = k > 0.75;
      if (id !== lastCable && k > 0.75) {
        lastCable = id; plugs.position.set(px, 1.62, pz);
        const curve = new THREE.CatmullRomCurve3([V(px, 1.62, pz - 1.8), V(px, 1.5, pz - 4), V(px - 3 - px * 0.2, 0.3, pz - 7), V(-19 + px * 0.2, 0.3, -20), V(-23, 3, -28), V(-22, 12, -33), V(-18, 16.3, -34.5), V(-15.6, 16.4, -34.5)], false, 'catmullrom', 0.5);
        cable.geometry.dispose(); cable.geometry = new THREE.TubeGeometry(curve, 90, 0.2, 10);
      }
    }
    return { scene, folio, sync, state: S, things, lap, key };
  }
  window.FolioStudio = { createStage, makeRenderer, contact };
})();
