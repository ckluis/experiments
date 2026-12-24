// A figure that can stand, walk, fight and be fought: it owns its pose, its props and where its effects come from.
(function () {
const E = self.EBB, V = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V(x, y, z), clamp = THREE.MathUtils.clamp;
E.HEROES = ['berrit', 'ilo', 'abel', 'nerys', 'dot'];
const PROPS = { berrit: { sword: 1, shield: 1 }, ilo: { bow: 1 }, abel: { staff: 1 }, nerys: { staff: 1 }, dot: { gun: 1, pack: 1, gogUp: 1, gogDown: 0 } };
const faceCache = {};
E.actor = function (name, scene, fx, o = {}) {
  const f = E.figure(name), a = { name, f, group: f.group, pos: f.group.position, yaw: 0, t: Math.random() * 9, war: false, state: 'idle', speed: 0, phase: 0, height: (x, z) => 0, scale: o.scale || 1, hidden: false };
  const hero = !!PROPS[name]; f.show(PROPS[name] || Object.fromEntries(Object.keys(f.data.groups).map(k => [k, 1])));
  if (hero && E.paintFaces) { E.paintFaces(f); f.expr && f.expr('calm'); } if (hero) E.rig(f);
  f.group.scale.setScalar(a.scale); scene.add(f.group);
  const M = new THREE.Matrix4(), inv = n => f.rest[n]; f.group.updateMatrixWorld(true);
  a.point = (bone, p) => v(p[0], p[1], p[2]).sub(f.rest[bone]).applyMatrix4(f.bones[bone].matrixWorld);
  a.boneAt = n => f.bones[n].getWorldPosition(v());
  a.fwd = () => v(Math.sin(a.yaw), 0, Math.cos(a.yaw));
  const m = f.meta;
  a.at = n => { switch (n) {
    case 'handL': return a.point('handL', f.rest.handL.toArray()).add(v()); case 'head': return a.boneAt('head').add(v(0, .09 * a.scale, 0));
    case 'gate': return m.gate ? a.point('handL', m.gate) : a.at('handL'); case 'lamp': return m.lamp ? (f.bones.lamp_0 ? f.bones.lamp_0.localToWorld(v(0, -.13, 0)) : a.point('handR', m.lamp[0])) : a.at('handR');
    case 'orb': return m.orb ? a.point('handR', m.orb) : a.at('handR'); case 'muzzle': return m.muzzle ? a.point('handR', m.muzzle) : a.at('handR');
    case 'bow': return m.tips ? a.point('handL', m.tips[0]).lerp(a.point('handL', m.tips[1]), .5) : a.at('handL'); case 'rest': return a.boneAt('handL').add(v(0, .03 * a.scale, 0)).addScaledVector(a.fwd(), .05 * a.scale); case 'nock': return a.nocked ? a.boneAt('handR').add(v(0, .02, 0)) : a.at('bow');
    case 'claw': return a.boneAt('clawRc'); case 'rim': return a.point('shell', [0, .5, .3]); case 'eyes': return a.boneAt('eyeL').lerp(a.boneAt('eyeR'), .5).addScaledVector(a.fwd(), .05 * a.scale).add(v(0, .17 * a.scale, 0));
    case 'handR': return a.boneAt('handR'); case 'blade': return a.blade()[1]; case 'mouth': return m.mouth ? a.point('head', m.mouth) : a.boneAt('head'); default: return a.pos.clone(); } };
  a.blade = () => m.blade ? [a.point('handR', m.blade[0]), a.point('handR', m.blade[1])] : [a.at('handR'), a.at('handR').add(v(0, .3, 0))];
  a.mid = () => a.pos.clone().add(v(0, (hero ? 1.05 : name === 'bell' ? .75 : .45) * a.scale, 0));
  // Ilo's bowstring is two lines that meet at his fingers while an arrow is on it
  if (m.tips) { const g = new THREE.CylinderGeometry(.0035, .0035, 1, 5); g.translate(0, .5, 0); const mt = new THREE.MeshBasicMaterial({ color: E.lin('#f2ead8') }); a.string = [0, 1].map(() => { const q = new THREE.Mesh(g, mt); q.frustumCulled = false; scene.add(q); return q; }); }
  const UP = v(0, 1, 0); const stretch = (q, A, B) => { const d = B.clone().sub(A); q.position.copy(A); q.scale.set(a.scale, d.length(), a.scale); q.quaternion.setFromUnitVectors(UP, d.normalize()); };
  a.expr = x => { if (f.expr && a._x !== x) { a._x = x; f.expr(x); } };
  a.face = (p, k = 1) => { const d = Math.atan2(p.x - a.pos.x, p.z - a.pos.z); let q = d - a.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); a.yaw += q * k; };
  // Kip runs beside Ilo and out of his hand
  if (name === 'ilo' && o.pet !== false) { a.kip = E.actor('kip', scene, fx, { scale: a.scale }); a.kip.owner = a; }
  const bellK = { walk: 0, attack: 0, slam: 0, hurt: 0, down: 0 };
  a.play = (clip, ctx) => { a.clip = clip; a.ct = 0; a.ctx = ctx || {}; a.fired = 0; a.hits = 0; a.state = 'act'; a.from = a.pos.clone(); a.fxq = [...(clip.fx || [])].sort((p, q) => p[0] - q[0]); a.loose = (clip.fx || []).filter(q => q[1] === 'arrow').map(q => q[2].at); };
  a.fxctx = () => { const c = a.ctx; const foes = () => (c.foes || []).map(q => q.mid()), foe = () => c.foe ? c.foe.mid() : a.pos.clone().addScaledVector(a.fwd(), 5).add(v(0, 1, 0)), ally = () => c.ally ? c.ally.mid() : a.mid(); return { get now() { return a.ct; }, scale: a.scale, at: n => n === 'self' ? a.pos.clone() : n === 'foe' ? foe() : n === 'ally' ? ally() : a.at(n), blade: a.blade, dir: () => { const d = foe().sub(a.pos); d.y = 0; return d.lengthSq() > .01 && c.foe !== a ? d.normalize() : a.fwd(); }, aim: () => foe().sub(a.at('muzzle')).normalize(), get dist() { const d = foe().sub(a.pos); return Math.hypot(d.x, d.z); }, floor: p => a.height(p.x, p.z), foes: () => foes().length ? foes() : [foe()], allies: () => (c.allies || [a]).map(q => q.mid()), wide: c.wide, tall: c.tall, reveal: c.reveal, goggles: on => { f.show({ gogUp: on ? 0 : 1, gogDown: on ? 1 : 0 }); }, ghost: w => a.ghosts.push([a.ct + w]), pet: () => a.kip && a.kip.pounce(c.foe) }; };
  a.ghosts = []; const root = v();
  // an after-image: the same skeleton frozen for a moment
  const trailG = []; const ghost = () => { const g = trailG.find(q => q.life <= 0) || (() => { if (trailG.length > 5) return trailG[0]; const g = { f: E.figure(name), life: 0 }; g.f.show(f.shown); scene.add(g.f.group); trailG.push(g); return g; })(); g.life = .38; g.f.show(f.shown); g.f.group.visible = true; g.f.group.position.copy(f.group.position); g.f.group.quaternion.copy(f.group.quaternion); g.f.group.scale.copy(f.group.scale); g.f.list.forEach((b, i) => { b.position.copy(f.list[i].position); b.quaternion.copy(f.list[i].quaternion); }); g.f.mesh.castShadow = false; g.f.u.uFlash.value = .75; g.f.u.uFlashC.value.copy(E.lin('#8fe26a')); g.f.ink(f.u.uInk.value > .5); };
  if (name === 'kip') { a.pounce = foe => { a.go = { t: 0, foe, home: a.pos.clone() }; }; }
  if (name === 'bell') a.act = (kind, foe, onhit, foes) => { const c = E.foeActs[kind], q = foe.mid ? foe : { ...foe, mid: () => foe.pos.clone().add(v(0, 1.1, 0)) }; a.ctx = { foe: q, foes: foes || [q] }; a.bt = { kind, c, t: 0, foe, onhit, home: a.pos.clone(), fx: [...c.fx] }; };
  a.hurt = (k = 1) => { a.flash = .55; a.hurtT = 0; a.state === 'idle' && hero && (a.clip = E.react.hurt(name), a.ct = 0, a.state = 'act', a.ctx = {}, a.fxq = [], a.from = a.pos.clone(), a.loose = []); };
  a.update = dt => {
    if (a.freeze > 0) { a.freeze -= dt; return; }
    a.t += dt; f.group.position.y = a.lift || 0; a.flash = Math.max(0, (a.flash || 0) - dt * 5); f.u.uFlash.value = a.flash > .4 ? .85 : a.flash * .4; f.u.uFlashC.value.setRGB(1, .97, .9);
    const y0 = a.height(a.pos.x, a.pos.z) + (a.lift || 0); let p = null;
    if (hero) {
      if (a.state === 'act') { const c = a.clip, t0 = a.ct; a.ct += dt; p = E.play(c.keys, a.ct); const X = a.fxctx(); while (a.fxq.length && a.fxq[0][0] <= a.ct) { const [, n, oo] = a.fxq.shift(); fx && fx.fire(n, X, oo); } if (c.hit) c.hit.forEach((h, i) => { if (h > t0 && h <= a.ct) a.ctx.onhit && a.ctx.onhit(i, c); }); a.nocked = a.loose.some(q => a.ct > .3 && a.ct < q); while (a.ghosts.length && a.ghosts[0][0] <= a.ct) { a.ghosts.shift(); ghost(); }
        if (c.melee && a.ctx.foe) { const d = a.ctx.foe.pos.clone().sub(a.from); d.y = 0; const L = Math.max(0, d.length() - (a.ctx.reach || (c.big ? 1.75 : 1.3)) * a.scale); d.normalize(); root.copy(a.from).addScaledVector(d, L * p.root[2]); a.pos.x = root.x; a.pos.z = root.z; a.face(a.ctx.foe.pos); p = { ...p, root: [p.root[0], p.root[1], 0] }; }
        if (a.ct >= c.dur) { a.state = 'idle'; a.nocked = false; if (c.melee) { a.pos.x = a.from.x; a.pos.z = a.from.z; } a.ghosts.length = 0; const e = a.ctx.onend; a.ctx = {}; e && e(); } }
      if (a.state === 'walk') { a.phase += dt * a.speed / (a.scale * (.86 + .22 * a.speed)); p = E.mixPose(E.idle(name, a.t, 0), E.walk(name, a.phase % 1, clamp((a.speed - 1.6) / 2.6, 0, 1)), clamp(a.speed / 1.1, 0, 1)); p.x = 'calm'; }
      if (a.state === 'idle') p = E.idle(name, a.t, a.war, { look: a.lookK });
      if (a.pose) p = a.pose(a.t, p); a.blendP && (a.blendT += dt / .16) < 1 && (p = E.mixPose(a.blendP, p, E.ease.io(a.blendT))); if (a.state !== a._s) { a.blendP = a.last; a.blendT = 0; a._s = a.state; }
      a.last = p; f.group.position.y = y0; f.group.rotation.y = a.yaw; f.rig.apply(p); f.group.updateMatrixWorld(true); f.rig.swing(dt, a.reset); a.reset = false; a.expr(a.mood || p.x || 'calm'); f.group.updateMatrixWorld(true);
      if (a.string) { const A = a.point('handL', m.tips[0]), B = a.point('handL', m.tips[1]), N = a.nocked ? a.boneAt('handR') : A.clone().lerp(B, .5); stretch(a.string[0], A, N); stretch(a.string[1], B, N); a.string.forEach(q => q.visible = f.group.visible && f.u.uFade.value > .6); }
      if (a.kip) { const k = a.kip; if (!k.go) { const g = k.stay ? k.stay.clone() : a.pos.clone().add(v(Math.cos(a.yaw) * .85 - Math.sin(a.yaw) * .1, 0, -Math.sin(a.yaw) * .85 - Math.cos(a.yaw) * .1).multiplyScalar(a.scale)); const d = g.sub(k.pos); d.y = 0; const L = d.length(); k.speed = L > .12 ? Math.min(6, L * 3.4 + (a.state === 'walk' ? .8 : 0)) : 0; if (k.speed) { k.pos.addScaledVector(d.normalize(), Math.min(L, k.speed * dt)); k.face(k.pos.clone().add(d), Math.min(1, dt * 9)); } else k.face(k.pos.clone().add(a.fwd()), Math.min(1, dt * 4)); } k.height = a.height; k.update(dt); }
    } else if (name === 'kip') {
      let run = clamp((a.speed || 0) / 3.4, 0, 1), air = 0; const g = a.go; if (g) { g.t += dt; const tp = g.foe ? g.foe.pos : g.home, T1 = .5, T2 = 1.1, T3 = 1.75; const d = tp.clone().sub(g.home); d.y = 0; const L = d.length(), n = d.clone().normalize(), side = v(n.z, 0, -n.x); if (g.t < T1) { const u = E.ease.io(g.t / T1); a.pos.copy(g.home).addScaledVector(n, u * Math.max(0, L - 1.5)); a.face(tp, .5); run = 1; } else if (g.t < T1 + .25) { const u = (g.t - T1) / .25; a.pos.copy(g.home).addScaledVector(n, L - 1.5 + u * 2.3).addScaledVector(side, u * .5); a.jump = Math.sin(u * Math.PI) * .75; air = Math.sin(u * Math.PI); } else if (g.t < T1 + .4) { a.jump = 0; a.face(tp, .4); } else if (g.t < T1 + .72) { const u = (g.t - T1 - .4) / .32; a.pos.copy(g.home).addScaledVector(n, L + .8 - u * 2.4).addScaledVector(side, .5 - u); a.jump = Math.sin(u * Math.PI) * .8; air = Math.sin(u * Math.PI); } else if (g.t < 2.3) { const u = E.ease.io((g.t - T1 - .72) / 1.08); a.jump = 0; a.pos.copy(g.home).addScaledVector(n, L - 1.6).addScaledVector(side, -.5).lerp(g.home, u); a.face(g.home, .3); run = 1; } else a.go = null; }
      a.phase += dt * (1.2 + (a.speed || (g ? 5 : 0)) * .42); f.group.position.y = a.height(a.pos.x, a.pos.z) + (a.jump || 0) * a.scale; f.group.rotation.y = a.yaw; E.petPose(f, a.t, { run, ph: a.phase, air, sit: a.sit || 0 }); a.sit = clamp((a.sit || 0) + (run < .05 && !g && !(a.owner && a.owner.war) ? dt : -dt * 5), 0, 1); f.group.updateMatrixWorld(true);
      if (!a.chain) { a.chain = E.rig(f); } a.chain.swing && a.chain.swing(dt, a.reset); a.reset = false;
    } else {
      bellK.hurt = Math.max(0, bellK.hurt - dt * 2.6); if (a.flash > .5) bellK.hurt = 1; bellK.walk = clamp((a.speed || 0) / 1.5, 0, 1); Object.assign(bellK, { attack: 0, slam: 0, tuck: 0, rear: 0, ring: 0 }); let spin = 0; const b = a.bt;
      if (b) { const c = b.c; b.t += dt; const t = b.t, d = b.foe.pos.clone().sub(b.home); d.y = 0; const L = c.go ? Math.max(0, d.length() - c.gap * a.scale) : 0; d.normalize(); a.face(b.foe.pos, .3); const D = E.foeDials(b.kind, t); spin = D.spin; Object.assign(bellK, D); if (c.go) { const [g0, g1, g2, g3] = c.go, go = t < g1 ? E.ease[b.kind === 'spin' ? 'in' : 'io'](clamp((t - g0) / (g1 - g0), 0, 1)) : t > g2 ? 1 - E.ease.io(clamp((t - g2) / (g3 - g2), 0, 1)) : 1; a.pos.x = b.home.x + d.x * L * go; a.pos.z = b.home.z + d.z * L * go; }
        a.ct = t; const X = a.fxctx(); while (b.fx.length && b.fx[0][0] <= t) { const [, n, oo] = b.fx.shift(); fx && fx.fire(n, X, oo); } if (t > c.hit && !b.done) { b.done = 1; b.onhit && b.onhit(); } if (t > c.dur) { a.bt = null; a.ctx = {}; b.onend && b.onend(); } }
      if (a.dead) { bellK.down = Math.min(1, bellK.down + dt * 2.2); a.fade = Math.max(0, (a.fade ?? 1.8) - dt); f.u.uFade.value = clamp(a.fade, 0, 1) || .0001; if (a.fade <= 0) f.group.visible = false; } else { bellK.down = 0; }
      f.group.position.y = y0; f.group.rotation.y = a.yaw + spin; E.bellPose(f, a.t, bellK); f.group.updateMatrixWorld(true); f.u.uGlow.value = .5 + bellK.attack * 2;
    }
    for (const g of trailG) { g.life -= dt; g.f.u.uFade.value = clamp(g.life / .38, 0, 1) * .6 || .0001; if (g.life <= 0) g.f.group.visible = false; else g.f.group.updateMatrixWorld(true); }
  };
  a.revive = () => { a.dead = false; a.fade = undefined; bellK.down = 0; f.u.uFade.value = 1; f.group.visible = true; };
  a.visible = on => { f.group.visible = on; a.string && a.string.forEach(q => q.visible = on); a.kip && a.kip.visible(on); };
  a.ink = on => { f.ink(on); a.kip && a.kip.ink(on); if (a.string) a.string.forEach(q => q.material.color.copy(E.lin(on ? '#2a1a26' : '#f2ead8'))); };
  a.figs = () => [f, ...(a.kip ? [a.kip.f] : []), ...trailG.filter(g => g.life > 0).map(g => g.f)];
  a.reset = true; return a;
};
})();
