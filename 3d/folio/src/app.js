// app.js — the live stage. One model, one canvas.
//
// Everything you can do goes through do(action): the buttons under the model,
// the links further down the page, and the fifteen keys on the model's own deck.
// Without WebGL the poster image stays, a line says why, and the controls never appear.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id), stageEl = $('top'), canvas = $('view');
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
  const flat = () => { document.documentElement.classList.add('flat'); stageEl.classList.remove('live'); $('bar').hidden = true; $('flat').hidden = false; document.querySelectorAll('[data-go],[data-ed],#glb').forEach((b) => { b.disabled = true; }); };
  let renderer, stage;
  try { renderer = FolioStudio.makeRenderer(canvas); stage = FolioStudio.createStage(renderer, { shadow: coarse ? 1024 : 2048 }); }
  catch (e) { canvas.remove(); flat(); return; }
  const F = stage.folio, SH = F.shared, W = F.DIM.W, K = 1.0625 / W, cam = new THREE.PerspectiveCamera(28, 1, 3, 900);
  $('bar').hidden = false;

  // ---- State -------------------------------------------------------------------
  const S = { mode: 'local', deck: 'center', view: 'front', edition: 'compute', light: 0, tilt: 108, t: still ? 1 : 0, typed: '', caps: false, focus: false };
  // With reduced motion the wave stands still until you give it a speed yourself.
  const goal = { t: 1, amp: 1, speed: still ? 0 : 1, bright: 1, rain: 0 }, cur = { explode: 0, host: 0, dusk: still ? 1 : 0, speed: still ? 0 : 1, ui: 0, tilt: 108, cursor: 0 };
  const ORDER = { left: ['deck', 'left', 'right'], center: ['left', 'deck', 'right'], right: ['left', 'right', 'deck'] };
  const OWN = { local: [0, 0, 0], host: [1, 1, 1], split: [1, 1, 0] };
  const VIEWS = { front: { az: 0.0, pol: 1.17 }, rear: { az: Math.PI - 0.3, pol: 1.2 }, inside: { az: 0, pol: 0.93 } };
  const V = { az: 0, pol: 1.17, taz: 0, tpol: 1.17, dist: 90, ty: 6, tz: 0, shift: 0 };
  let tapped = false, playing = still ? 0 : 1, wait = still ? 0 : 0.7, nudge = 0;

  const HINTS = { start: 'Click a key and type. Turn a dial. Drag the desk to look around.', packed: 'Three modules, one 20 cm stack.', dock: 'Dock has no computer of its own, so the laptop takes over.', typing: 'You are typing on it. Press Escape to stop.', inside: 'The lids lift off to show what is underneath.' };
  let hintNow = ''; const hint = (k) => { if (hintNow !== k) { hintNow = k; $('hint').textContent = HINTS[k]; } };
  function refreshHint() { hint(S.t < 0.05 && !playing ? 'packed' : S.view === 'inside' ? 'inside' : S.focus && S.typed && S.view === 'front' ? 'typing' : S.edition === 'dock' ? 'dock' : 'start'); }
  function buttons() {
    for (const g of ['mode', 'deck', 'view', 'edition']) document.querySelectorAll('[data-group=' + g + '] button').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.v === S[g])); if (g === 'mode') b.disabled = S.edition === 'dock' && b.dataset.v !== 'host'; });
    stageEl.classList.toggle('inside', S.view === 'inside'); stageEl.classList.toggle('busy', busy()); $('play').textContent = goal.t > 0.5 ? 'Pack' : 'Unfold';
    refreshHint(); dirty = true;
  }

  // Once the laptop or the inside needs the room, the headline steps aside.
  function busy() { return S.view !== 'front' || S.mode !== 'local'; }

  function run(a, v) {
    if (a === 'mode') { if (S.edition === 'dock' && v !== 'host') { S.edition = 'compute'; F.set({ edition: 'compute' }); } S.mode = v; if (S.view === 'inside') run('view', 'front'); open(); }
    if (a === 'edition') { S.edition = v; F.set({ edition: v }); if (v === 'dock') S.mode = 'host'; drawTags(); }
    if (a === 'deck') { if (v !== S.deck) { S.deck = v; F.state.k = 1; F.order(ORDER[v]); if (S.t < 0.45) F.state.k = 1; } }
    if (a === 'view') { S.view = v; const p = VIEWS[v]; V.taz = p.az; V.tpol = p.pol; while (V.taz - V.az > Math.PI) V.az += 2 * Math.PI; while (V.az - V.taz > Math.PI) V.az -= 2 * Math.PI; if (v !== 'front') open(); }
    if (a === 'pack') { goal.t = goal.t > 0.5 ? 0 : 1; playing = 1; wait = 0; if (!goal.t && S.view !== 'front') run('view', 'front'); }
    if (a === 'light') S.light = S.light ? 0 : 1;
    if (a === 'sea') Object.assign(goal, { calm: { amp: 0.55, speed: 0.5, rain: 0 }, swell: { amp: 1, speed: 1, rain: 0 }, storm: { amp: 1.5, speed: 2.8, rain: 0 }, rain: { amp: 0.7, speed: 1, rain: 1 }, still: { speed: 0, rain: 0 } }[v]);
    buttons();
  }
  function open() { if (goal.t < 1 || S.t < 1) { goal.t = 1; playing = 1; wait = 0; } }
  const MACRO = { local: ['mode', 'local'], host: ['mode', 'host'], split: ['mode', 'split'], pack: ['pack'], inside: ['view', 'inside'], left: ['deck', 'left'], center: ['deck', 'center'], right: ['deck', 'right'], rear: ['view', 'rear'], light: ['light'], calm: ['sea', 'calm'], swell: ['sea', 'swell'], storm: ['sea', 'storm'], rain: ['sea', 'rain'], still: ['sea', 'still'] };

  // ---- Typing --------------------------------------------------------------------
  function strike(id, key) {
    const k = F.press(id); if (!k) return;
    F.ripple((F.modules[k.mod].g.position.x + k.mesh.position.x) * K, 0.07); nudge = 1;
    if (id[1] === ':') { const m = MACRO[id.slice(2)]; if (m[0] === 'view' && S.view === m[1]) run('view', 'front'); else run(m[0], m[1]); return; }
    if (id === 'CapsLock' && !key) S.caps = !S.caps;
    let c = key || k.char; if (!key && c && S.caps) c = c.toUpperCase();
    if (id === 'Backspace' || id === 'Delete') S.typed = S.typed.slice(0, -1);
    else if (id === 'Enter') S.typed += '\n';
    else if (c && c.length === 1) S.typed += c;
    S.typed = S.typed.split('\n').slice(-6).join('\n').slice(-150); draw.text = true; refreshHint();
  }
  for (const list of [F.KEYS.L, F.KEYS.R]) for (const k of list) F.keys[k.id].char = k.id.startsWith('Space') ? ' ' : k.label.length === 1 && !k.id.startsWith('Arrow') ? ({ '–': '-', '’': "'" }[k.label] || k.label.toLowerCase()) : '';
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { canvas.blur(); return; }
    if (e.key === 'Tab' || e.metaKey || e.ctrlKey) return;
    if (e.key.startsWith('Arrow')) { V.taz += { ArrowLeft: -0.12, ArrowRight: 0.12 }[e.key] || 0; V.tpol = clamp(V.tpol + ({ ArrowUp: -0.06, ArrowDown: 0.06 }[e.key] || 0), 0.5, 1.45); }
    if (F.keys[e.code]) { e.preventDefault(); if (e.repeat && e.key.length > 1 && e.key !== 'Backspace') return; strike(e.code, e.key); }
  });
  canvas.addEventListener('keyup', (e) => F.release(e.code));
  canvas.addEventListener('focus', () => { S.focus = true; canvas.classList.toggle('keys', !tapped); tapped = false; draw.text = true; }); canvas.addEventListener('blur', () => { S.focus = false; draw.text = true; for (const id in F.keys) F.release(id); refreshHint(); });

  // ---- Pointer -------------------------------------------------------------------
  const ray = new THREE.Raycaster(), P = new THREE.Vector2(); let grab = null;
  const DIALS = { bright: ['bright', 0.15, 1.4], height: ['amp', 0.15, 1.6], speed: ['speed', 0, 3] };
  function hit(e) { const r = canvas.getBoundingClientRect(); P.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(P, cam); const h = S.t > 0.9 ? ray.intersectObjects(F.picks, false)[0] : null; return h && { h, d: h.object.userData }; }
  function point(q) {              // trackpad and screens both move the cursor
    const p = q.h.object.worldToLocal(q.h.point.clone()), c = SH.uCur.value; cur.cursor = 2.2;
    if (q.d.kind === 'pad') { c.x = p.x / 7.5 * 1.5; c.y = clamp(0.5 - (p.z - 5.37) / 8, 0.02, 0.98); }
    else { c.x = F.modules[q.d.module].own.uSlot.value * 1.0625 + q.h.uv.x - 0.5; c.y = q.h.uv.y; }
  }
  canvas.addEventListener('pointerdown', (e) => {
    const q = hit(e); tapped = true; canvas.focus({ preventScroll: true }); grab = { x: e.clientX, y: e.clientY, kind: 'orbit' };
    if (q && q.d.kind === 'key') { grab.kind = 'key'; grab.id = q.d.id; strike(q.d.id); }
    else if (q && q.d.kind === 'dial') { grab.kind = 'dial'; grab.id = q.d.id; }
    else if (q && q.d.kind === 'pad') { grab.kind = 'pad'; point(q); }
    try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
    if (grab.kind === 'orbit') canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!grab) { if (e.pointerType === 'touch') return; const q = hit(e); canvas.classList.toggle('on', !!q && q.d.kind !== 'screen'); if (q && (q.d.kind === 'screen' || q.d.kind === 'pad')) point(q); return; }
    const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.x = e.clientX; grab.y = e.clientY;
    if (grab.kind === 'orbit') { const k = 3.4 / canvas.clientWidth; V.taz -= dx * k; if (e.pointerType !== 'touch') V.tpol = clamp(V.tpol - dy * k * 0.7, 0.5, 1.45); }
    if (grab.kind === 'dial') { const [n, a, b] = DIALS[grab.id]; goal[n] = clamp(goal[n] + (dx - dy) * (b - a) / 220, a, b); draw.dials = true; }
    if (grab.kind === 'pad') { const q = hit(e); if (q && q.d.kind === 'pad') point(q); }
  });
  const drop = () => { if (grab && grab.kind === 'key') F.release(grab.id); grab = null; canvas.classList.remove('drag'); };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop); canvas.addEventListener('lostpointercapture', drop);

  // ---- Controls ------------------------------------------------------------------
  document.querySelectorAll('[data-group]').forEach((g) => g.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) run(g.dataset.group, b.dataset.v); }));
  $('play').onclick = () => run('pack');
  $('t').oninput = (e) => { playing = 0; S.t = e.target.value / 1000; goal.t = S.t > 0.5 ? 1 : 0; if (S.view !== 'front' && S.t < 0.95) run('view', 'front'); buttons(); };
  $('tilt').oninput = (e) => { S.tilt = +e.target.value; $('tiltOut').textContent = S.tilt + '°'; };
  const up = () => scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { up(); run('view', 'front'); run('mode', b.dataset.go); }; });
  document.querySelectorAll('[data-ed]').forEach((b) => { b.onclick = () => { up(); run('edition', b.dataset.ed); run('view', 'inside'); }; });

  // ---- What the screens say --------------------------------------------------------
  const draw = { text: true, dials: true, clock: true, owner: '' }, SANS = '"Schibsted Grotesk","Helvetica Neue",Arial,sans-serif'; let minute = -1, blink = false;
  function slotModule(i) { return F.modules[F.state.to[i]]; }
  function paint(i, fn) { const m = slotModule(i), g = m.uiCanvas.getContext('2d'); g.clearRect(0, 0, 1024, 768); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.font = '500 34px ' + SANS; g.fillText(OWN[S.mode][i] ? 'Laptop' : 'FOLIO', 64, 706); fn(g); m.uiTex.needsUpdate = true; }
  function screens() {
    const now = new Date(), key = S.mode + S.deck; if (now.getMinutes() !== minute) { minute = now.getMinutes(); draw.clock = true; }
    if (key !== draw.owner) { draw.owner = key; draw.text = draw.dials = draw.clock = true; }
    const b = S.focus && Math.floor(performance.now() / 530) % 2 === 0; if (b !== blink) { blink = b; draw.text = true; }
    if (draw.clock) paint(0, (g) => { g.font = '500 190px ' + SANS; g.fillText(now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: false }), 54, 210); g.font = '500 40px ' + SANS; g.fillText(now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }), 64, 282); });
    if (draw.text) paint(1, (g) => {
      const n = S.typed.length, px = n < 24 ? 96 : n < 70 ? 70 : 52, lines = []; g.font = '500 ' + px + 'px ' + SANS; if (!n) { g.globalAlpha = 0.72; }
      for (const para of (n ? S.typed : 'Type here').split('\n')) { let l = ''; for (const w of para.split(/(?<= )/)) { if (g.measureText(l + w).width > 890 && l) { lines.push(l); l = ''; } l += w; } lines.push(l); }
      const show = lines.slice(-Math.floor(560 / (px * 1.14))); show.forEach((l, i) => g.fillText(l, 64, 64 + px + i * px * 1.14)); g.globalAlpha = 1;
      if (blink) g.fillRect(n ? 70 + g.measureText(show[show.length - 1]).width : 52, 64 + px * 0.2 + (show.length - 1) * px * 1.14, 5, px * 0.95);
    });
    if (draw.dials) paint(2, (g) => [['Brightness', 'bright'], ['Wave height', 'height'], ['Speed', 'speed']].forEach(([label, id], i) => {
      const [n, a, z] = DIALS[id], v = clamp((goal[n] - a) / (z - a), 0, 1), y = 110 + i * 96; g.font = '500 40px ' + SANS; g.fillText(label, 64, y); g.textAlign = 'right'; g.fillText(String(Math.round(v * 100)), 960, y); g.textAlign = 'left';
      g.globalAlpha = 0.35; g.fillRect(64, y + 22, 896, 4); g.globalAlpha = 1; g.fillRect(64, y + 20, 896 * v, 8);
    }));
    draw.clock = draw.text = draw.dials = false;
  }

  // ---- Labels for the inside view ----------------------------------------------------
  const TAGS = {
    dock: [['left', 0, -8, 'Screen driver', 46, 1], ['deck', -4.6, -8, 'Display and USB hub', 46, 1], ['right', 0, -8, 'Screen driver', 46, 1]],
    compute: [['left', -1.4, 0.4, 'Processor', 60], ['left', 0, -8, 'Fan', 40, 1], ['deck', 4.8, -8, 'Computer switch', 46, 1], ['right', 0, 4, 'Battery', 50]],
    pro: [['left', -1.4, 0.4, 'Processor', 60], ['deck', 0, 5, 'Smaller battery', 46], ['right', -1.4, 0.4, 'Graphics', 60], ['right', 0, -8, 'Second fan', 40, 1]],
  }; let tags = [];
  function drawTags() { const box = $('tags'); box.textContent = ''; tags = TAGS[S.edition].map(([m, x, z, text, h, upw]) => { const s = document.createElement('span'), b = document.createElement('b'); b.textContent = text; s.append(b); s.style.setProperty('--h', h + 'px'); if (!upw) s.className = 'down'; box.append(s); return { s, m, h, upw, p: new THREE.Vector3(x, 1.4, z) }; }); }
  drawTags();
  const tv = new THREE.Vector3();
  function placeTags() {
    const on = S.view === 'inside' && cur.explode > 0.93; $('tags').classList.toggle('on', on); if (!on) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    for (const t of tags) { tv.copy(t.p); tv.y += 1.4; F.modules[t.m].g.localToWorld(tv); tv.project(cam); const x = (tv.x + 1) / 2 * w, y = (1 - tv.y) / 2 * h; t.s.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (t.upw ? y - t.h - t.s.offsetHeight : y + t.h).toFixed(1) + 'px)'; }
  }

  // ---- Frame -------------------------------------------------------------------------
  let w = 0, h = 0, ratio = 1, drops = 0, times = [], free = { top: 0, bottom: 0 }, dirty = true;
  const sharp = () => { const full = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2, 2800 / w); return Math.max(full * ratio, Math.min(full, 1)); };
  // Ease off on slow GPUs, but only when most of the last second was slow, never
  // below one pixel per point, and climb back when there is room.
  function pace(real) {
    if (document.hidden || real > 0.25) { times = []; return; }
    times.push(real); if (times.length < 60) return;
    const mid = times.sort((a, b) => a - b)[30]; times = [];
    if (mid > 0.03 && sharp() > 1) { ratio = Math.max(0.5, ratio * 0.8); drops++; measure(); }
    else if (mid < 0.018 && ratio < 1 && drops < 4) { ratio = Math.min(1, ratio / 0.8); measure(); }
  }
  function measure() {
    w = canvas.clientWidth; h = canvas.clientHeight; const phone = getComputedStyle(stageEl).display === 'flex';
    free.full = $('head').offsetHeight + (phone ? 12 : 6); free.nav = 58; if (!free.top) free.top = free.full; free.bottom = phone ? 14 : $('bar').offsetHeight + 10;
    renderer.setPixelRatio(sharp()); renderer.setSize(w, h, false); cam.aspect = w / h; dirty = true;
  }
  function camera(dt, snap) {
    const o = ease(0.02, 0.4, S.t), host = ease(0, 1, cur.host), x = ease(0, 1, cur.explode), tall = w / h < 0.9, sw = Math.sin(Math.PI * clamp(F.state.k, 0, 1)) * (S.t > 0.45);
    const c = Math.abs(Math.cos(V.az)), s = Math.abs(Math.sin(V.az));
    const hw = 18 + (tall ? 13.6 : 16.5) * o * c + 3 * host + (1 - c) * 2, hh = 11 + 0.6 * o + 12.5 * host + 9.6 * x + 1.4 * s + 5 * sw;
    const tf = busy() ? free.nav : free.full; free.top += (tf - free.top) * (snap ? 1 : 1 - Math.exp(-dt * 4.2));
    const f = clamp((h - free.top - free.bottom) / h, 0.3, 1), tn = Math.tan(cam.fov * Math.PI / 360);
    const dist = Math.max(hw / (tn * w / h), hh / (tn * f)) + 11 + 6 * s, ty = 3 + 3.6 * o + 12.4 * host + 7.2 * x, tz = -5 * host - 3 * x + 9 * sw;
    const e = snap ? 1 : 1 - Math.exp(-dt * 4.2), e2 = snap ? 1 : 1 - Math.exp(-dt * (grab ? 22 : 5));
    V.az += (V.taz - V.az) * e2; V.pol += (V.tpol - V.pol) * e2; V.dist += (dist - V.dist) * e; V.ty += (ty - V.ty) * e; V.tz += (tz - V.tz) * e;
    const lead = still || S.view !== 'front' ? 0 : 0.3 * (1 - ease(0.25, 0.85, S.t)), az = V.az + lead, pol = V.pol - lead * 0.35, sp = Math.sin(pol);
    cam.position.set(V.dist * sp * Math.sin(az), Math.max(3, V.ty + V.dist * Math.cos(pol)), V.tz + V.dist * sp * Math.cos(az)); cam.lookAt(0, V.ty, V.tz);
    cam.setViewOffset(w, h, 0, -(free.top - free.bottom) / 2, w, h);
  }
  const toward = (a, b, dt, r) => { const n = a + (b - a) * (1 - Math.exp(-dt * r)); return Math.abs(b - n) < 0.0006 ? b : n; };
  function step(dt, snap) {
    if (wait > 0) wait -= dt;
    else if (playing) { const d = Math.sign(goal.t - S.t); S.t = still ? goal.t : clamp(S.t + d * dt / (goal.t ? 6.2 : 4.4), 0, 1); if (S.t === goal.t) { playing = 0; refreshHint(); } }
    const st = F.state; if (st.k < 1) { st.k = Math.min(1, still ? 1 : st.k + dt / 2.1); }
    cur.explode = snap || still ? +(S.view === 'inside') : clamp(cur.explode + Math.sign((S.view === 'inside' && S.t > 0.98 ? 1 : 0) - cur.explode) * Math.min(dt / 0.9, Math.abs((S.view === 'inside' && S.t > 0.98 ? 1 : 0) - cur.explode)), 0, 1);
    const wantHost = S.mode !== 'local' && S.t > 0.7 && S.view === 'front' ? 1 : 0; cur.host = still ? wantHost : clamp(cur.host + clamp(wantHost - cur.host, -dt / 1.3, dt / 1.3), 0, 1);
    cur.tilt = toward(cur.tilt, S.tilt, dt, 12);
    F.set({ t: S.t, hinge: cur.tilt, explode: ease(0, 1, cur.explode) });
    let d = ease(0.38, 0.9, S.t); d *= S.view === 'rear' ? 0.12 : S.view === 'inside' ? 0.55 : 1; if (S.light) d = S.t < 0.4 ? 1 : d > 0.5 ? 0.06 : 1; cur.dusk = snap ? d : toward(cur.dusk, d, dt, 3.4);
    for (let i = 0; i < 3; i++) { const u = slotModule(i).own.uOwn, g = OWN[S.mode][i] * (cur.host > 0.72 || S.view !== 'front' ? 1 : 0); u.value = still ? g : u.value + clamp(g - u.value, -dt / 0.7, dt / 0.7); }
    SH.uAmp.value = toward(SH.uAmp.value, goal.amp, dt, 3); SH.uBright.value = toward(SH.uBright.value, goal.bright, dt, 8); SH.uRain.value = toward(SH.uRain.value, goal.rain, dt, 2.5); cur.speed = toward(cur.speed, goal.speed, dt, 2.5);
    cur.ui = toward(cur.ui, S.t > 0.98 && st.k >= 1 && S.view !== 'inside' ? 1 : 0, dt, st.k < 1 ? 14 : 4); SH.uUi.value = cur.ui;
    cur.cursor = Math.max(0, cur.cursor - dt); SH.uCur.value.z = toward(SH.uCur.value.z, cur.cursor > 0 ? 1 : 0, dt, 6);
    for (const id in DIALS) { const [n, a, b] = DIALS[id]; F.dials[id].rotation.y = -(clamp((goal[n] - a) / (b - a), 0, 1) - 0.5) * 4.6; }
    if (cur.ui < 0.02 || st.k >= 1) screens();
    F.tick(dt, cur.speed); Object.assign(stage.state, { dusk: cur.dusk, host: cur.host }); stage.sync();
    $('t').value = Math.round(S.t * 1000); stageEl.style.setProperty('--k', (ease(0.2, 0.5, cur.dusk) * 100).toFixed(1) + '%');
  }
  let seen = true, last = 0, raf = 0;
  function frame(now) {
    raf = 0; if (!seen) return; const real = last ? (now - last) / 1000 : 0, dt = Math.min(0.05, real || 0.016); last = now;
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) measure();
    step(dt); camera(dt); renderer.render(stage.scene, cam); placeTags();
    if (real > 0) pace(real);
    raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf && seen) { last = 0; raf = requestAnimationFrame(frame); } };
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; go(); }).observe(canvas);
  addEventListener('resize', measure); canvas.addEventListener('webglcontextlost', () => { seen = false; flat(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw.clock = draw.text = draw.dials = true; measure(); });
  buttons(); measure(); step(0.016, true); camera(0, true); renderer.render(stage.scene, cam); stageEl.classList.add('live'); go();

  // ---- Export: the model exactly as it is posed, as binary glTF --------------------------
  function glb() {
    const mats = new Map(), byMat = new Map(), n3 = new THREE.Matrix3(), v = new THREE.Vector3(); F.root.updateMatrixWorld(true);
    F.root.traverseVisible((o) => { if (!o.isMesh) return; if (!byMat.has(o.material)) byMat.set(o.material, { p: [], n: [] }); const q = byMat.get(o.material), g = o.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.index, c = I ? I.count : P.count; n3.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < c; i += 3) {
        const at = [0, 1, 2].map((d) => (I ? I.getX(i + d) : i + d)), [a, b, d] = at.map((j) => new THREE.Vector3().fromBufferAttribute(P, j).applyMatrix4(o.matrixWorld).multiplyScalar(0.01));
        const face = b.clone().sub(a).cross(d.clone().sub(a)); if (face.length() < 1e-14) continue; face.normalize();   // slivers have no direction: leave them out
        [a, b, d].forEach((x, e) => { q.p.push(x.x, x.y, x.z); v.fromBufferAttribute(N, at[e]).applyMatrix3(n3); if (v.length() < 1e-6) v.copy(face); v.normalize(); q.n.push(v.x, v.y, v.z); });
      } });
    const J = { asset: { version: '2.0', generator: 'FOLIO' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'FOLIO' }], meshes: [{ primitives: [] }], materials: [], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }] }, parts = []; let off = 0;
    const push = (a, mm) => { const f = new Float32Array(a); J.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: f.byteLength, target: 34962 }); const acc = { bufferView: J.bufferViews.length - 1, componentType: 5126, count: a.length / 3, type: 'VEC3' }; if (mm) { acc.min = [1e9, 1e9, 1e9]; acc.max = [-1e9, -1e9, -1e9]; for (let i = 0; i < f.length; i++) { acc.min[i % 3] = Math.min(acc.min[i % 3], f[i]); acc.max[i % 3] = Math.max(acc.max[i % 3], f[i]); } } J.accessors.push(acc); parts.push(f); off += f.byteLength; return J.accessors.length - 1; };
    byMat.forEach((q, m) => { const c = m.map ? new THREE.Color(0.02, 0.022, 0.024) : m.color; J.materials.push({ pbrMetallicRoughness: { baseColorFactor: [c.r, c.g, c.b, 1], metallicFactor: m.metalness, roughnessFactor: m.roughness } }); J.meshes[0].primitives.push({ attributes: { POSITION: push(q.p, true), NORMAL: push(q.n) }, material: J.materials.length - 1 }); });
    J.buffers[0].byteLength = off; let js = new TextEncoder().encode(JSON.stringify(J)); const pad = (4 - js.length % 4) % 4; if (pad) { const x = new Uint8Array(js.length + pad).fill(32); x.set(js); js = x; }
    const H = new Uint32Array([0x46546C67, 2, 28 + js.length + off, js.length, 0x4E4F534A]), B = new Uint32Array([off, 0x004E4942]); return new Blob([H, js, B, ...parts], { type: 'model/gltf-binary' });
  }
  $('glb').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(glb()); a.download = 'folio.glb'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  window.folio = { run, get sharp() { return renderer.getPixelRatio(); }, state: S, goal, cur, model: F, stage, glb, camera: cam, renderer, step, settle(n) { for (let i = 0; i < (n || 400); i++) { step(0.03); camera(0.03); } renderer.render(stage.scene, cam); placeTags(); } };
})();
