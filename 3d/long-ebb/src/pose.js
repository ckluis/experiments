// Turns a short description of a pose into joint angles, and lets cloth, hair and tails follow.
// A pose is written in hero space: metres on a 1.7 m figure, feet at y 0, facing +z, right hand at -x.
(function () {
const E = self.EBB = self.EBB || {}, V3 = THREE.Vector3, Q = THREE.Quaternion, v = (x, y, z) => new V3(x, y, z);
const T1 = v(), T2 = v(), T3 = v(), T4 = v(), Q1 = new Q(), Q2 = new Q(), M4 = new THREE.Matrix4(), EU = new THREE.Euler();
const basis = (x, y, z) => { M4.makeBasis(x, y, z); return new Q().setFromRotationMatrix(M4); };
E.POSE = { // the relaxed stand every other pose is written against
  hip: [0, 0, 0], hr: [0, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0], hd: [0, 0, 0],
  R: [-.25, .86, .1], L: [.25, .86, .1], Rt: [.12, .1, 1], Lt: [-.12, .1, 1], Rf: null, Lf: null, Re: [-1, -.35, -.75], Le: [1, -.35, -.75],
  FR: [-.1, 0, 0], FL: [.1, 0, 0], FRr: [0, -.2, 0], FLr: [0, .2, 0], KR: [-.15, 0, 1], KL: [.15, 0, 1], sh: [0, 0], root: [0, 0, 0], yaw: 0, roll: 0,
};
const KEYS = Object.keys(E.POSE);
E.full = p => { const o = {}; for (const k of KEYS) o[k] = k in p ? p[k] : E.POSE[k]; o.x = p.x; o.g = p.g; return o; };
E.mixPose = (a, b, t) => { const o = {}; for (const k of KEYS) { const x = a[k], y = b[k]; if (typeof x === 'number' || typeof y === 'number') o[k] = (x || 0) + ((y || 0) - (x || 0)) * t; else if (!x || !y) o[k] = t < .5 ? x : y; else o[k] = x.map((q, i) => q + (y[i] - q) * t); } o.x = t < .5 ? a.x : b.x; o.g = t < .5 ? a.g : b.g; return o; };

E.rig = function (f) {
  const B = f.bones, R = f.rest, m = f.meta, k = m.h, person = !!B.armL, rig = { t: 0 };
  const world = new Map(); // joint rotation in hero space
  if (person) {
    const armRest = v().subVectors(R.foreL, R.armL).normalize(), armRestR = v(-armRest.x, armRest.y, armRest.z);
    // rest hand frames: thumb forward, fingers down the arm
    const hx = v(0, 0, 1), frame = d => { const y = d.clone(), x = hx.clone(), z = v().crossVectors(x, y).normalize(); return basis(x, y, z).invert(); }, restL = frame(armRest), restR = frame(armRestR);
    const swing = (from, to, out) => out.setFromUnitVectors(from, to);
    const set = (n, q) => { const b = B[n], p = b.parent && world.get(b.parent.name) || new Q(); b.quaternion.copy(p).invert().multiply(q); world.set(n, q.clone()); };
    const pos = {}; // hero-space joint positions
    const place = (n, pn) => { pos[n] = v().subVectors(R[n], R[pn]).applyQuaternion(world.get(pn)).add(pos[pn]); return pos[n]; };
    const eul = a => new Q().setFromEuler(EU.set(a[0], a[1], a[2], 'YXZ'));
    const twoBone = (root, target, pole, l1, l2) => { const d = T1.subVectors(target, root), len = Math.min(d.length(), (l1 + l2) * .9985); d.normalize(); const tgt = v().copy(root).addScaledVector(d, len), a = Math.acos(THREE.MathUtils.clamp((l1 * l1 + len * len - l2 * l2) / (2 * l1 * len), -1, 1)); const p = T2.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); const mid = v().copy(root).addScaledVector(d, Math.cos(a) * l1).addScaledVector(p, Math.sin(a) * l1); return [mid, tgt]; };
    // orient a limb segment: along dir, with the bend facing pole
    const limbQ = (restDir, restPole, dir, pole) => { const mk = (d, p) => { const y = d.clone().normalize(), z = p.clone().addScaledVector(y, -p.dot(y)).normalize(), x = v().crossVectors(y, z); return basis(x, y, z); }; return mk(dir, pole).multiply(mk(restDir, restPole).invert()); };
    rig.apply = p => {
      world.clear(); const S = k; world.set('root', new Q()); B.root.quaternion.identity(); pos.root = v();
      const rq = eul([0, p.yaw || 0, p.roll || 0]); B.root.position.set(p.root[0] * S, p.root[1] * S, p.root[2] * S); B.root.quaternion.copy(rq);
      const hq = eul(p.hr); B.hips.position.copy(R.hips).add(T1.set(p.hip[0] * S, p.hip[1] * S, p.hip[2] * S)); pos.hips = B.hips.position.clone(); set('hips', hq);
      const sq = hq.clone().multiply(eul(p.sp)); set('spine', sq); place('spine', 'hips'); const cq = sq.clone().multiply(eul(p.ch)); set('chest', cq); place('chest', 'spine');
      const nq = cq.clone().slerp(eul([0, 0, 0]), .45).multiply(eul(p.nk)); place('neck', 'chest'); set('neck', nq); place('head', 'neck');
      // the head looks where it is told to in hero space, not where the chest happens to lean
      set('head', eul(p.hd).multiply(new Q().slerp(cq, .15)));
      for (const [s, g] of [['L', 1], ['R', -1]]) {
        const raise = p.sh[g > 0 ? 0 : 1]; const c2 = cq.clone().multiply(eul([0, 0, g * raise])); place('clav' + s, 'chest'); set('clav' + s, c2); place('arm' + s, 'clav' + s);
        // hands are given relative to the resting chest, then carried by the real one half way, so leaning reads
        const h = p[s], tgt = v(h[0] * S, h[1] * S, h[2] * S); const off = v().subVectors(pos.chest, R.chest); tgt.sub(R.chest).applyQuaternion(new Q().slerp(cq, p.free ? 0 : .8)).add(R.chest).add(off);
        const pole = v(...p[s + 'e']).normalize().applyQuaternion(cq), [el, end] = twoBone(pos['arm' + s], tgt, pole, m.armL, m.foreL), rd = g > 0 ? armRest : armRestR;
        const ud = v().subVectors(el, pos['arm' + s]).normalize(), fd = v().subVectors(end, el).normalize(); const bend = v().crossVectors(ud, fd); 
        const uq = swing(rd, ud, new Q()), bz = v(0, 0, -1); // keep the elbow crease turned towards the pole
        const uq2 = limbQ(rd, v(0, 0, -1), ud, v().copy(pole).addScaledVector(ud, -pole.dot(ud)).lengthSq() > .02 ? pole : bz); set('arm' + s, uq2);
        const t = v(...p[s + 't']).normalize().applyQuaternion(cq), fing = p[s + 'f'] ? v(...p[s + 'f']).normalize().applyQuaternion(cq) : fd.clone();
        const y = fing.addScaledVector(t, -fing.dot(t)); if (y.lengthSq() < .01) y.set(0, -1, 0).addScaledVector(t, t.y); y.normalize(); const hz = v().crossVectors(t, y), hqw = basis(t, y, hz).multiply(g > 0 ? restL : restR);
        // the forearm takes half the twist of the wrist
        const fq0 = swing(rd, fd, new Q()), tw = fq0.clone().invert().multiply(hqw), ax = rd, pr = tw.x * ax.x + tw.y * ax.y + tw.z * ax.z, twist = new Q(ax.x * pr, ax.y * pr, ax.z * pr, tw.w).normalize(); if (twist.w < 0) twist.set(-twist.x, -twist.y, -twist.z, -twist.w); const half = new Q().slerp(twist, .5);
        set('fore' + s, fq0.multiply(half)); set('hand' + s, hqw); pos['hand' + s] = end;
        // legs
        place('thigh' + s, 'hips'); const fr = eul(p['F' + s + 'r']), fp = p['F' + s], sole = v(fp[0] * S * (1), fp[1] * S, fp[2] * S), ank = v().subVectors(R['foot' + s], v(R['foot' + s].x, 0, R['foot' + s].z)).applyQuaternion(fr).add(sole);
        const kp = v(...p['K' + s]).normalize(), [kn, an] = twoBone(pos['thigh' + s], ank, kp, m.thighL, m.shinL); set('thigh' + s, limbQ(v().subVectors(R['shin' + s], R['thigh' + s]), v(0, 0, 1), v().subVectors(kn, pos['thigh' + s]), kp)); set('shin' + s, limbQ(v().subVectors(R['foot' + s], R['shin' + s]), v(0, 0, 1), v().subVectors(an, kn), kp)); set('foot' + s, fr); set('toe' + s, fr.clone().multiply(eul([-Math.max(0, p['F' + s + 'r'][0]) * .85, 0, 0])));
      }
      rig.pos = pos;
      if (p.g) f.show({ fistR: p.g[0] === 'f' ? 1 : 0, openR: p.g[0] === 'o' ? 1 : 0, pointR: p.g[0] === 'p' ? 1 : 0, fistL: p.g[1] === 'f' ? 1 : 0, openL: p.g[1] === 'o' ? 1 : 0, pointL: p.g[1] === 'p' ? 1 : 0 });
    };
  }
  // chains: skirts, capes, hair, lantern
  const chains = [], add = (names, tip, o) => chains.push({ b: names.map(n => B[n]), rest: names.map((n, i) => (i + 1 < names.length ? R[names[i + 1]] : tip).clone().sub(R[n])), p: null, q: null, ...o });
  const tipv = a => v(a[0], a[1], a[2]);
  if (m.skirt) for (let i = 0; i < m.skirt.n; i++) add(Array.from({ length: m.skirt.l }, (_, j) => `sk${i}_${j}`), tipv(m.skirt.tips[i]), { stiff: .2, drag: .82, grav: 5, skirt: i / m.skirt.n * Math.PI * 2 });
  if (m.cape) for (let i = 0; i < m.cape.n; i++) add(Array.from({ length: m.cape.l }, (_, j) => `cp${i}_${j}`), tipv(m.cape.tips[i]), { stiff: .045, drag: .9, grav: 5.5, cape: 1, side: i });
  for (const c of m.chains || []) add(Array.from({ length: c.l }, (_, j) => `${c.id}_${j}`), tipv(c.tip), c.hang ? { stiff: 0, drag: .97, grav: 9, hang: 1 } : c.id === 'tail' ? { stiff: .3, drag: .8, grav: 0, tail: 1 } : c.id === 'tip' ? { stiff: .35, drag: .8, grav: 1 } : { stiff: .06, drag: .9, grav: 6, hair: 1 });
  rig.chains = chains; rig.wind = v(.25, 0, -.35); rig.gust = 1;
  const wp = v(), wq = new Q(), dir = v(), want = v(), a = v(), b2 = v(), legs = person ? [['thighL', 'shinL'], ['shinL', 'footL'], ['thighR', 'shinR'], ['shinR', 'footR']].map(x => x.map(n => B[n])) : [], LP = legs.map(() => [v(), v()]);
  const spineP = v(), spineQ = new Q(), UP = v(0, 1, 0);
  rig.swing = (dt, reset) => {
    f.group.updateMatrixWorld(true); const s = f.group.getWorldScale(T1).x, steps = reset ? 40 : Math.max(1, Math.min(3, Math.round(dt / .0115))), h = reset ? .016 : Math.min(dt, .05) / steps; rig.t += dt;
    legs.forEach(([x, y], i) => { x.getWorldPosition(LP[i][0]); y.getWorldPosition(LP[i][1]); }); if (B.spine) { B.spine.getWorldPosition(spineP); B.chest ? B.chest.getWorldQuaternion(spineQ) : 0; }
    const back = v(0, 0, -1).applyQuaternion(spineQ), bp = v();
    for (const c of chains) {
      const n = c.b.length, par = c.b[0].parent; par.updateWorldMatrix(true, false); par.getWorldQuaternion(wq); c.b[0].getWorldPosition(wp);
      if (!c.p || reset) { c.p = [wp.clone()]; c.o = [wp.clone()]; for (let i = 0; i < n; i++) { const q = c.p[i].clone().add(dir.copy(c.rest[i]).multiplyScalar(s).applyQuaternion(wq)); c.p.push(q); c.o.push(q.clone()); } }
      c.p[0].copy(wp); const pq = wq.clone();
      for (let st = 0; st < steps; st++) for (let i = 1; i <= n; i++) {
        const p = c.p[i], o = c.o[i], L = c.rest[i - 1].length() * s; a.copy(p); const dg = Math.pow(c.drag, h * 60 * .55); p.addScaledVector(T2.subVectors(p, o), dg); o.copy(a);
        const wv = rig.gust * (.6 + .4 * Math.sin(rig.t * 1.7 + i * .8 + (c.side || 0) * .7) + .3 * Math.sin(rig.t * 4.1 + i * 1.3 + (c.skirt || 0)));
        p.y -= c.grav * h * h * s; if (!c.hang && !c.tail) p.addScaledVector(rig.wind, wv * h * h * (c.cape ? 9 : c.hair ? 5 : 3) * i / n * s);
        want.copy(c.rest[i - 1]).multiplyScalar(s).applyQuaternion(wq).add(c.p[i - 1]); const k2 = 1 - Math.pow(1 - c.stiff * (1 - .35 * (i - 1) / n), h * 60); p.lerp(want, k2);
        dir.subVectors(p, c.p[i - 1]).setLength(L); p.copy(c.p[i - 1]).add(dir);
        if (c.skirt !== undefined || c.cape) { const rad = (c.cape ? .1 : .098) * k * s; for (const [x, y] of LP) { b2.subVectors(y, x); const t = THREE.MathUtils.clamp(T3.subVectors(p, x).dot(b2) / b2.lengthSq(), 0, 1); T3.copy(x).addScaledVector(b2, t); T4.subVectors(p, T3); const d = T4.length(); if (d < rad) { if (c.cape) T4.addScaledVector(back, .5 * rad); else T4.addScaledVector(T2.set(Math.sin(c.skirt), 0, Math.cos(c.skirt)).applyQuaternion(wq), rad * .6); p.copy(T3).addScaledVector(T4.normalize(), rad); } } }
        if (c.cape || c.hair) { T3.subVectors(p, spineP); const d = T3.dot(back), min = (c.cape ? .135 : .15) * k * s; if (T3.y < .36 * k * s && d < min && T3.y > -.35 * k * s) p.addScaledVector(back, (min - d) * .7); }
        if (p.y < .02 * s && !c.hang) p.y = .02 * s;
      }
      for (let i = 0; i < n; i++) { dir.subVectors(c.p[i + 1], c.p[i]).normalize(); T3.copy(c.rest[i]).normalize().applyQuaternion(pq); Q1.setFromUnitVectors(T3, dir); const w = Q1.clone().multiply(pq); const pp = i ? c.last : wq; c.b[i].quaternion.copy(pp).invert().multiply(w); c.last = w; pq.copy(w); }
    }
  };
  return f.rig = rig;
};
/* a camera-independent little toolbox shared by the places */
E.ease = { lin: t => t, in: t => t * t * t, out: t => 1 - (1 - t) ** 3, io: t => t * t * (3 - 2 * t), snap: t => 1 - (1 - t) ** 6, back: t => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; }, hold: t => t < 1 ? 0 : 1 };
E.play = function (keys, t) { // keys: [time, pose, ease]; returns the pose at t
  if (t <= keys[0][0]) return keys[0][1]; const n = keys.length; for (let i = 1; i < n; i++) if (t < keys[i][0]) { const [a, p] = keys[i - 1], [b, q, e] = keys[i]; return E.mixPose(p, q, E.ease[e || 'io']((t - a) / (b - a))); } return keys[n - 1][1];
};
})();
