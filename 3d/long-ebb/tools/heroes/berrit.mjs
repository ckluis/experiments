import { person, head, hands, limb, torso, trunk, boots, armBones, legBones, skirtBones, skirtSkin, skirt, capeBones, capeSkin, chain, chainSkin, lock, combed, cap, plate, headM, handM, HS, ringTube, V, M, S, solid, sheet, loft, tube, oval, round, lathe, join, xf, mirror, spline, prof, clamp, mix, smooth, TAU, box, aim } from '../body.mjs';
import { trunkSDF, armRim, suit, layer, mantle, trousers, boot, band, ringOn, cast, only, above, below, armTo, armhole, any } from '../tailor.mjs';

// BERRIT STROUD, gatewarden. The shield is the last sluice gate of the old sea wall, handwheel and all.
export default function () {
  const F = person('berrit', { h: 1.05, sh: 0.182, hip: 0.094, head: 1.13, hand: 1.12, wide: 1.02 }), s = F.o.h, Y0 = F.b('hips')[1];
  F.mat('face', { c: '#f0bd98', s: '#c27a62', r: .55, p: 'face' }).mat('skin', { c: '#f0bd98', s: '#c27a62', r: .55, p: 'skin' })
    .mat('hair', { c: '#e9bd62', s: '#a8682f', t: '#fff0b8', r: .42, p: 'hair' })
    .mat('steel', { c: '#8fa3bd', s: '#34466b', t: '#e8f1fa', r: .3, m: 1, p: 'metal' }).mat('navy', { c: '#3d5688', s: '#1b2550', t: '#d9a955', r: .34, m: .75, p: 'metal' })
    .mat('brass', { c: '#dda94c', s: '#7e4a22', t: '#fff0bd', r: .28, m: 1, p: 'metal' }).mat('quilt', { c: '#ece0c8', s: '#a58f86', r: .85, p: 'quilt' })
    .mat('coral', { c: '#d9513a', s: '#7f2238', t: '#f3c469', r: .8, p: 'cloth', band: [.9, .955], rep: 1 }).mat('skirt', { c: '#ece0c8', s: '#a08a84', t: '#d9513a', r: .85, p: 'cloth', band: [.8, .93], motif: 'wave', rep: 26 })
    .mat('leather', { c: '#6d4430', s: '#33202a', t: '#d9a955', r: .6, p: 'leather' }).mat('dark', { c: '#3a3440', s: '#1b1826', r: .7, p: 'leather' }).mat('blade', { c: '#d5e0ea', s: '#6a7ea2', t: '#ffffff', r: .16, m: 1, p: 'blade' }).mat('wood', { c: '#8a5b3c', s: '#46292c', r: .7, p: 'wood' });
  skirtBones(F, 0.36, 0.13, 0.2, 0.02); capeBones(F, { len: 0.86, w0: 0.15, w1: 0.27, z0: -0.13, z1: -0.24, y: 0.43 });
  head(F, { jaw: 1.04, wide: 1.02, nose: 1.1, neck: 1.18 });
  hands(F, 'leather', { bulk: 1.1 });

  // gambeson and arms
  const U = suit(F, [[-.1, .135, .108, -.005, 2.3], [-.02, .152, .118, -.008, 2.4], [.06, .135, .105, -.004, 2.4], [.14, .128, .1, 0, 2.4], [.24, .148, .112, .004, 2.4], [.33, .16, .112, .002, 2.5], [.4, .145, .09, -.008, 2.4], [.445, .1, .076, -.014, 2.2], [.475, .064, .062, -.014, 2]], [.064, .055, .046, .04, .032], { elbow: .8, k: .04, trap: .028 });
  layer(F, 'quilt', U, { keep: only(above(F, -.08), p => Math.min((p[1] - Y0) / s - .428, .09 - Math.hypot(p[0] / 1.3, p[2] + .012 * s) / s)), uv: p => { const al = U.along(p), q = [Math.abs(p[0]), p[1], p[2]], arm = U.trunk(q) > U.arm(q), A = F.b('armL'), d = V.sub(q, A); return arm ? [Math.abs(Math.atan2(d[2], (d[0] * .75 + d[1] * .66))) / Math.PI * 2.2, al * 2.6] : [Math.abs(Math.atan2(p[0], p[2])) / Math.PI * 4, (p[1] - Y0) / s * 4]; } });
  trousers(F, 'dark', { hip: [.13, .108], r: [.09, .073, .055, .05, .038], to: .16 });

  // breastplate: keel down the middle, waist taper, brass-rolled neck and arm openings
  const keel = (x, z, y, a) => { const f = Math.max(0, Math.cos(a)); return [x, z + .016 * f ** 22 * smooth(.08, .2, y) * smooth(.44, .34, y) + .012 * f ** 3 * smooth(.2, .3, y) * smooth(.42, .33, y)]; };
  const bp = [[.095, .143, .112, 0, 2.4], [.15, .137, .109, .004, 2.4], [.22, .154, .121, .007, 2.5], [.3, .176, .131, .006, 2.6], [.36, .172, .124, 0, 2.6], [.405, .15, .104, -.008, 2.4], [.44, .108, .086, -.014, 2.2]];
  const kl = (y, a) => { const f = Math.max(0, Math.cos(a)); return .016 * f ** 22 * smooth(.08, .2, y) * smooth(.44, .34, y) + .012 * f ** 3 * smooth(.2, .3, y) * smooth(.42, .33, y); };
  const bt = trunkSDF(F, [[.05, .15, .118, 0, 2.4], ...bp, [.5, .06, .06, -.014, 2]]), bst = S.u(.02 * s, bt, p => Math.max(U.base(p) - .0115 * s, Y0 + .35 * s - p[1])), bpf = p => bst([p[0], p[1], p[2] - (p[2] > 0 ? kl((p[1] - Y0) / s, Math.atan2(p[0], p[2])) * s : 0)]);
  layer(F, 'navy', U, { form: bpf, h: .0062, k: .002, keep: only(above(F, .095), p => .098 - Math.hypot(p[0] / 1.12, p[2] + .012 * s) / s, p => .017 - U.arm(p) / s), skin: ['spine', 'chest'], pow: 4 });
  F.both(ringTube(armRim(F, bpf, U, .0165), .0055 * s, 60, 6), 'brass', ['chest', 'clavL'], { pow: 4 }); { const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, x = Math.sin(a) * .098 * 1.12 * s, z = (Math.cos(a) * .098 - .012) * s; let lo = Y0 + .3 * s, hi = Y0 + .5 * s; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; bpf([x, m, z]) < 0 ? lo = m : hi = m; } pts.push([x, lo, z]); } F.add(ringTube(pts, .0062 * s, 60, 6), 'brass', 'chest'); }
  const ring = (y, x, z, dz, r, mat, bone, k = 2.4) => { const p = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, c = Math.sin(a), d = Math.cos(a), q = 2 / k; p.push([Math.sign(c) * Math.abs(c) ** q * x * s, Y0 + y * s, (Math.sign(d) * Math.abs(d) ** q * z + dz) * s]); } F.add(ringTube(p, r * s, 56, 6), mat, bone); };
  ring(.097, .146, .115, 0, .0065, 'brass', ['spine', 'chest']); 
  // two brass lines following the keel, and the tide mark: three small waves
  for (const sg of [-1, 1]) { const pts = []; for (let i = 0; i <= 14; i++) { const y = mix(.115, .41, i / 14), a = sg * mix(.1, .62, smooth(0, 1, i / 14)); pts.push(cast(bpf, [0, Y0 + y * s, 0], [Math.sin(a), 0, Math.cos(a)], .001 * s)); } F.add(tube(pts, .0036 * s, 40, 6), 'brass', ['spine', 'chest'], { pow: 4 }); }
  // gorget
  F.add(sheet((u, v) => { const a = u * TAU, r = mix(.094, .064, smooth(0, 1, v)) + .008 * smooth(.8, 1, v), f = Math.cos(a); return [Math.sin(a) * r * mix(1.32, 1.08, smooth(0, .8, v)) * s, Y0 + (mix(.41, .487, v) - .012 * f * (1 - v * .3)) * s, (f * r * .98 - .012) * s]; }, 40, 10, { wrapU: true, flip: true, thick: .005 }), 'steel', ['chest', 'neck'], { pow: 3 });
  { const p = []; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, r = .0725; p.push([Math.sin(a) * r * 1.08 * s, Y0 + (.487 - .0085 * Math.cos(a)) * s, (Math.cos(a) * r * .98 - .012) * s]); } F.add(ringTube(p, .0052 * s), 'brass', ['chest', 'neck'], { pow: 3 }); }
  // waist lames, belt
  for (let k = 0; k < 3; k++) { const y = .092 - k * .036; F.add(torso(F, 'steel', [[y, .143 + k * .007, .113 + k * .005, -.002, 2.4], [y - .024, .15 + k * .008, .119 + k * .006, -.003, 2.4], [y - .046, .157 + k * .009, .126 + k * .007, -.003, 2.4]], { nu: 56, nv: 6, thick: .005 }), k === 1 ? 'navy' : 'steel', ['hips', 'spine'], { pow: 4 }); }
  F.add(torso(F, 'leather', [[-.052, .167, .134, -.004, 2.4], [-.07, .1715, .138, -.004, 2.4], [-.09, .1705, .137, -.004, 2.4]], { nu: 56, nv: 6, thick: .01, rep: 30 }), 'leather', 'hips');
  { const c = [0, Y0 - .071 * s, .137 * s]; F.add(xf(join([lathe([[0, .012], [.018, .011], [.03, .006], [.033, 0], [.033, -.006]].reverse(), 28), xf(ringTube(Array.from({ length: 24 }, (_, i) => [Math.sin(i / 24 * TAU) * .024, .011, Math.cos(i / 24 * TAU) * .024]), .003), M.id())]), M.chain(M.tr(...c), M.rx(Math.PI / 2), M.sc(1.1))), 'brass', 'hips'); }
  // skirt and tassets
  F.add(skirt(F, 'skirt', { y1: -.06, len: .345, r0: [.16, .128], r1: [.232, .206], folds: 9, deep: .013, from: .035, to: .965, nu: 84, nv: 14, hem: a => .015 * Math.cos(a * 2) }), 'skirt', skirtSkin(F));
  F.add(skirt(F, 'dark', { y1: -.05, len: .3, r0: [.135, .105], r1: [.168, .142], folds: 7, deep: .008, nu: 60, nv: 10 }), 'dark', skirtSkin(F));
  for (const [a0, w, l] of [[.5, .3, .2], [1.18, .34, .225], [1.95, .3, .2]]) {
    const parts = [0, 1, 2].map(k => { const P = (u, v) => { const x = (u * 2 - 1), y = -.074 - k * l * .27 - v * l * .42, W = w * (1 - .1 * k) * (1 - .12 * v), a = a0 + x * W, R = .174 + (-.074 - y) * .24 + .012 * (1 - x * x) - k * .004 + .026; return [Math.sin(a) * R * s, Y0 + (y - .014 * (1 - x * x) * v) * s, Math.cos(a) * R * .83 * s]; }; return plate((u, v) => P(u, v), 14, 8, .005 * s, .0036 * s); });
    for (const [m, r] of parts) { F.both(m, 'navy', skirtSkin(F)); F.both(r, 'brass', skirtSkin(F)); }
  }
  // pauldrons: four lames over each shoulder, the left one built up
  for (const [k, sg] of [['L', 1], ['R', -1]]) {
    const c = F.b('armL'), g = k === 'L' ? 1.12 : 1; const T = m => sg > 0 ? m : mirror(m);
    for (let j = 0; j < 4; j++) {
      const P = (u, v) => { const a = (u * 2 - 1) * mix(1.75, 1.35, j / 3), b0 = 1.42 - j * .44, b1 = b0 - .62, b = mix(b0, b1, v), R = (.094 - j * .0045) * g + .004 * smooth(.6, 1, v); const x = Math.cos(b) * Math.cos(a), z = Math.cos(b) * Math.sin(a), y = Math.sin(b); return [c[0] + (x * R * 1.08 + .004 + j * .013) * s, c[1] + (y * R * .92 - .002 - j * .021) * s, c[2] + (z * R * 1.08) * s]; };
      const [m, r] = plate(P, 20, 6, .0055 * s, .0042 * s); F.add(T(m), j % 2 ? 'steel' : 'navy', { [`clav${k}`]: 1 } && (() => ({ ['clav' + k]: .72 - j * .18, ['arm' + k]: .28 + j * .18 }))); F.add(T(r), 'brass', () => ({ ['clav' + k]: .72 - j * .18, ['arm' + k]: .28 + j * .18 }));
    }
    if (k === 'L') { const P = (u, v) => { const a = (u * 2 - 1) * 1.15, r = .068 + v * .026; return [c[0] + (-.035 + Math.cos(a) * .02 + v * .012) * s, c[1] + (.06 + v * .055 - .02 * (u * 2 - 1) ** 2) * s, c[2] + Math.sin(a) * r * s]; }; const [m, r] = plate(P, 20, 6, .006 * s, .0045 * s); F.add(m, 'navy', { x: 1 } && (() => ({ clavL: .8, armL: .2 }))); F.add(r, 'brass', () => ({ clavL: .8, armL: .2 })); }
  }
  // elbows, vambraces, gauntlet cuffs
  const elb = F.b('foreL'), wr = F.b('handL');
  F.both(xf(solid(S.u(.01, S.ell([0, 0, 0], [.062, .054, .064]), S.ell([0, 0, -.045], [.02, .036, .03])), [-.08, -.07, -.1], [.08, .07, .08], .012), M.mul(aim(elb, F.arm, [0, 0, 1]), M.sc(s))), 'steel', () => ({ armL: .5, foreL: .5 }));
  const va = limb(F, ['foreL'], 'navy', t => { const r = mix(.058, .046, smooth(.1, .8, t)) + .012 * smooth(.82, 1, t); return [r, r * 1.02]; }, { from: .2, to: 1.04, nt: 18, na: 26, caps: false }); F.both(va, 'navy', 'foreL');
  for (const [t, r] of [[.2, .058], [.55, .053], [1.04, .0595]]) { const p = V.mix(elb, wr, t), m = aim(p, F.arm, [0, 0, 1]); F.both(ringTube(Array.from({ length: 24 }, (_, i) => M.pt(m, [Math.sin(i / 24 * TAU) * r * s / 1.05 * 1.03, 0, Math.cos(i / 24 * TAU) * r * s / 1.05 * 1.05])), .0042 * s, 36, 5), 'brass', 'foreL'); }
  { const h = handM(F, 'L'); F.both(xf(solid(S.int(.004, S.box([0, .052, .012], [.046, .04, .018], .012), S.plane([0, 0, -1], -.002)), [-.06, 0, -.01], [.06, .11, .04], .006), h), 'steel', 'handL'); for (let i = 0; i < 4; i++) F.both(xf(solid(S.ell([.0285 - i * .0186, .096, .008], [.0125, .014, .011]), [-.05, .07, -.01], [.05, .12, .03], .0055), h), 'brass', 'handL'); }
  // greaves, knees, boots
  boot(F, 'dark', 'leather', { top: .33, calf: .056, w: 1.12, len: 1.04, cap: 0, heel: .022 });
  const kn = F.b('shinL'), an = F.b('footL');
  F.both(sheet((u, v) => { const a = (u * 2 - 1) * 2.0, c = V.mix(an, kn, mix(.1, .9, v)), r = mix(.056, .072, smooth(0, .65, v)) + .004, k = .012 * Math.max(0, Math.cos(a)) ** 14; return [c[0] + Math.sin(a) * r * s, c[1], c[2] + (Math.cos(a) * (r + .002) + k - .004) * s]; }, 34, 18, { flip: true, thick: .006 }), 'navy', 'shinL');
  for (const t of [.1, .9]) F.both(tube(Array.from({ length: 17 }, (_, i) => { const a = (i / 16 * 2 - 1) * 2.0, c = V.mix(an, kn, t), r = mix(.056, .072, smooth(0, .65, t)) + .005, k = .012 * Math.max(0, Math.cos(a)) ** 14; return [c[0] + Math.sin(a) * r * s, c[1], c[2] + (Math.cos(a) * (r + .002) + k - .004) * s]; }), .0045 * s, 40, 7), 'brass', 'shinL');
  F.both(xf(solid(S.u(.012, S.ell([0, 0, .012], [.062, .066, .06]), S.ell([0, .002, .066], [.018, .04, .016]), S.ell([.058, 0, 0], [.014, .038, .036])), [-.09, -.08, -.06], [.09, .08, .1], .012), M.mul(M.tr(...kn), M.sc(s))), 'steel', () => ({ thighL: .5, shinL: .5 }));
  for (let j = 0; j < 3; j++) { const q = F.b('footL'); F.both(xf(sheet((u, v) => { const a = (u * 2 - 1) * 1.45, z = .02 + j * .036 + v * .045, r = .049 - j * .001 + .002; return [Math.sin(a) * r, .034 + Math.cos(a) * (r * (1.12 - j * .27) - v * .008) + .004, z]; }, 18, 5, { flip: false, thick: .004 }), M.mul(M.tr(q[0], 0, q[2]), M.sc(s))), 'steel', ['footL', 'toeL'], { pow: 4 }); }
  // cape, clasped over both shoulders
  const cp = sheet((u, v) => { const x = u * 2 - 1, t = v, w = mix(.165, .31, t ** .8), f = Math.sin(x * 9.5 + 1) * .5 + Math.sin(x * 17) * .3, y = .43 - t * .87 + .028 * (1 - x * x) * (1 - t) - .02 * Math.cos(x * 3) * t; return [x * w * s, Y0 + y * s, (-.122 - .125 * t - .034 * smooth(0, .2, t) + .035 * t * f + .05 * x * x * (1 - t) - .02 * x * x * t) * s]; }, 48, 28, { thick: .006, uv: (u, v) => [u * 24, v] }); F.add(cp, 'coral', capeSkin(F));
  F.both(xf(lathe([[.03, 0], [.03, .006], [.022, .012], [.02, .009], [.008, .014], [0, .015]], 24), M.mul(aim([.118 * s, Y0 + .425 * s, .062 * s], [.35, .55, .85], [0, 1, 0]), M.sc(s * .85))), 'brass', 'chest');

  /* hair: a thick braid pinned across the brow line, loose locks at the temples, the rest in a rope down the back */
  const H = headM(F), hs = HS(F), add = (m, o) => F.add(xf(m, H), 'hair', 'head', { id: 60, ...o });
  add(cap(F, 1.055, S.u(.02, S.plane([0, -.75, .66], -.064), S.plane([0, 0, 1], -.03))));
  for (let i = 0; i < 17; i++) { const az = (i / 16 * 2 - 1) * 2.7, q = Math.abs(az); add(combed(F, az, { from: [Math.PI, .55], el1: q < .9 ? .72 - .1 * q : mix(.6, -.12, smooth(.9, 2, q)), lift: 1.07, w: .021, th: .008, n: 6, taper: .25, tip: .5, na: 8, nt: 12 }), { id: 60 + i % 5 }); }
  const braid = (path, r, n, m2) => { const P = spline(path), out = []; for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= n * 6; i++) { const t = i / (n * 6), a = t * n * TAU + k * TAU / 3, c = P(t), T = V.norm(V.sub(P(Math.min(1, t + .01)), P(Math.max(0, t - .01)))); const N = V.norm(m2(c)), B = V.norm(V.cross(T, N)), rr = (typeof r === 'function' ? r(t) : r); pts.push(V.add(c, V.add(V.mul(B, Math.sin(a) * rr * .95), V.mul(N, Math.sin(a * 2) * rr * .5)))); } const Q = spline(pts); out.push(loft(Q, (t, a) => { const rr = (typeof r === 'function' ? r(t) : r); return [Math.cos(a) * rr * .72, Math.sin(a) * rr * .62]; }, n * 6, 6, { uv: (u, t) => [u, t * n % 1] })); } return out; };
  { const p = []; for (let i = 0; i <= 14; i++) { const a = (i / 14 * 2 - 1) * 1.9; p.push([Math.sin(a) * .088, .185 - .075 * smooth(.9, 1.9, Math.abs(a)) + .006 * Math.cos(a), -.004 + Math.cos(a) * .096 * (1 - .12)]); } braid(p, .0145, 7, c => V.sub(c, [0, .11, -.01])).forEach((m, k) => add(m, { id: 70 + k })); }
  // temple locks and fringe wisps
  const lk = (p, w, th, o) => add(lock(p, w, th, { taper: .8, ...o }), { id: 80 + Math.round(p.at(-1)[0] * 900) % 40 });
  for (const g of [1, -1]) { lk([[g * .05, .172, .074], [g * .072, .135, .078], [g * .083, .09, .066], [g * .086, .045, .054], [g * .078, .008, .05]], .0125, .008); lk([[g * .062, .165, .058], [g * .084, .125, .05], [g * .09, .08, .036], [g * .09, .04, .028], [g * .095, .0, .034]], .013, .008); }
  lk([[.012, .19, .086], [.03, .172, .1], [.05, .142, .099], [.058, .118, .088]], .011, .006); lk([[.0, .192, .086], [-.016, .172, .102], [-.034, .15, .1], [-.05, .13, .092]], .012, .006); lk([[.02, .188, .08], [.05, .165, .09], [.068, .135, .083], [.074, .11, .07]], .013, .006); lk([[-.01, .188, .082], [-.046, .165, .092], [-.064, .135, .085], [-.07, .108, .072]], .013, .006); lk([[.004, .192, .087], [.008, .17, .104], [.0, .146, .106], [-.006, .13, .102]], .009, .005);
  // the rope
  const h0 = M.pt(H, [0, .06, -.095]), rp = [h0]; for (let j = 1; j <= 4; j++) rp.push([h0[0] + .012 * j * j / 4, h0[1] - j * .105 * s, h0[2] - (.055 + .012 * j) * s * smooth(0, 1.4, j) - .01]); chain(F, 'hr', 'head', rp);
  const bs = chainSkin(F, 'hr', 4, 'head'); braid([M.pt(H, [0, .09, -.088]), ...rp], t => .03 * s * mix(1, .55, t), 8, c => [0, .1, -1]).forEach((m, k) => F.add(m, 'hair', bs, { id: 90 + k }));
  F.add(xf(lathe([[.017, -.014], [.02, -.01], [.02, .01], [.017, .014]], 18), M.mul(aim(rp[4], V.sub(rp[3], rp[4])), M.sc(1))), 'brass', 'hr_3'); F.add(lock([V.add(rp[4], [0, .01, 0]), V.add(rp[4], [0, -.03, -.006]), V.add(rp[4], [.004, -.085, -.004])], .02, .02, { tip: .1, out: [0, rp[4][1], 0] }), 'hair', 'hr_3', { id: 95 });

  /* sword */
  const HR = handM(F, 'R'), HL = handM(F, 'L'), sw = M.mul(HR, M.basis([0, 1, 0], [1, 0, 0], [0, 0, -1], [0, .068, -.027])), SW = (m, mat, o) => F.add(xf(m, sw), mat, 'handR', { group: 'sword', noAO: true, ...o });
  const bw = t => mix(.034, .027, t) * (t > .86 ? Math.sqrt(Math.max(0, 1 - ((t - .86) / .14) ** 2)) * .98 + .02 : 1);
  { const m = { p: [], n: [], uv: [], i: [] }, L = .74, N = 34; for (const sd of [1, -1]) for (const e of [1, -1]) { const st = m.p.length; for (let i = 0; i <= N; i++) { const t = i / N, y = .075 + t * L, w = bw(t), f = .38 * smooth(.72, .62, t), th = .0052 * mix(1, .6, t) * Math.min(1, w / .012); for (const [k, z] of [[0, th * (1 - .55 * f / .38)], [f * .8, th * (1 - .5 * f / .38)], [f + .06, th], [.68, th * .62], [1, 0]]) { m.p.push([e * k * w, y, sd * z]); m.uv.push([k, t]); m.n.push([0, 0, sd]); } } for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const a = st + i * 5 + k, b = a + 1, c = a + 5, d = c + 1; if (sd * e > 0) m.i.push(a, b, d, a, d, c); else m.i.push(a, d, b, a, c, d); } }
    // flat bevels: give each strip its own normal
    const o = { p: [], n: [], uv: [], i: [] }; for (let k = 0; k < m.i.length; k += 3) { const t = [m.i[k], m.i[k + 1], m.i[k + 2]], n = V.norm(V.cross(V.sub(m.p[t[1]], m.p[t[0]]), V.sub(m.p[t[2]], m.p[t[0]]))); for (const v of t) { o.i.push(o.p.length); o.p.push(m.p[v]); o.n.push(n); o.uv.push(m.uv[v]); } } SW(o, 'blade'); }
  SW(tube([[-.098, .088, 0], [-.07, .062, 0], [-.02, .058, 0], [.02, .058, 0], [.07, .062, 0], [.098, .088, 0]], t => .0105 + .004 * Math.abs(t - .5) * 2, 30, 10), 'brass'); SW(box([0, .061, 0], [.026, .014, .015], .3), 'brass'); SW(tube([[0, -.055, 0], [0, .05, 0]], t => .0135 + .0014 * Math.sin(t * 60), 40, 12, { up: [1, 0, 0] }), 'leather'); SW(xf(lathe([[0, -.03], [.014, -.027], [.022, -.012], [.022, .0], [.013, .012], [.012, .02]], 18), M.tr(0, -.066, 0)), 'brass');
  /* the gate */
  const gt = M.mul(HL, M.chain(M.basis([0, -1, 0], [1, 0, 0], [0, 0, 1], [-.03, .03, .088]), M.sc(.76))), G = (m, mat) => F.add(xf(m, gt), mat, 'handL', { group: 'shield', noAO: true });
  const SWD = .31, SHT = .52, bend = x => -.085 * (x / SWD) ** 2, shp = (u, v) => { const y = (v * 2 - 1), yy = y * SHT, w = SWD * (y > .55 ? Math.sqrt(1 - ((y - .55) / .62) ** 2) : y < -.3 ? 1 - .42 * ((-y - .3) / .7) ** 1.7 : 1), x = (u * 2 - 1) * w; return [x, yy - (y < -.3 ? .06 * (1 - ((u * 2 - 1)) ** 2) * ((-y - .3) / .7) : 0) + (y > .55 ? .03 * (1 - (u * 2 - 1) ** 2) * ((y - .55) / .45) : 0), bend(x)]; };
  { const [m] = plate(shp, 28, 36, .016); G(m, 'navy'); const pts = []; for (let i = 0; i < 20; i++) pts.push(shp(i / 20, 0)); for (let i = 0; i < 30; i++) pts.push(shp(1, i / 30)); for (let i = 0; i < 20; i++) pts.push(shp(1 - i / 20, 1)); for (let i = 0; i <= 30; i++) pts.push(shp(0, 1 - i / 30)); G(tube(pts.map(p => V.add(p, [0, 0, -.006])), .0155, 90, 8, { caps: false }), 'brass');
    // ribs of the gate
    for (const y of [-.3, -.02, .27]) { const v = (y / SHT + 1) / 2, a = shp(.0, v), b = shp(1, v), P = (t, w) => { const x = mix(a[0], b[0], t); return [x, y + w, bend(x) + .012]; }; const pr = [[-.026, -.006], [-.024, .008], [-.014, .012], [.014, .012], [.024, .008], [.026, -.006]]; G(sheet((u, k) => { const q = pr[Math.round(k * 5)], p = P(mix(.03, .97, u), q[0]); return [p[0], p[1], p[2] + q[1]]; }, 26, 5, { flip: true }), 'steel'); for (let i = 0; i < 7; i++) { const x = mix(a[0], b[0], (i + .7) / 7.4); if (Math.abs(x) < .1 && y > -.1 && y < .1) continue; G(xf(lathe([[.0095, 0], [.009, .004], [.005, .0075], [0, .0085]], 10), M.chain(M.tr(x, y, bend(x) + .022), M.rx(Math.PI / 2))), 'brass'); } }
    G(sheet((u, k) => { const pr2 = [[-.036, -.004], [-.033, .012], [-.02, .018], [.02, .018], [.033, .012], [.036, -.004]][Math.round(k * 5)]; return [-pr2[0], mix(-SHT * 1.05, SHT * 1.02, u), pr2[1] + .012]; }, 4, 5, { flip: true }), 'steel');
    // the handwheel
    const W = M.tr(0, -.02, .06); const w = [ringTube(Array.from({ length: 36 }, (_, i) => [Math.sin(i / 36 * TAU) * .108, Math.cos(i / 36 * TAU) * .108, 0]), .0125, 72, 10)]; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; w.push(tube([[Math.sin(a) * .02, Math.cos(a) * .02, .004], [Math.sin(a + .12) * .065, Math.cos(a + .12) * .065, .008], [Math.sin(a) * .106, Math.cos(a) * .106, 0]], .0085, 12, 8)); } w.push(xf(lathe([[.03, -.05], [.03, .006], [.02, .02], [.012, .022], [.011, .034], [0, .036]], 20), M.rx(Math.PI / 2))); G(xf(join(w), W), 'brass'); }
  F.meta.blade = [M.pt(sw, [0, .1, 0]), M.pt(sw, [0, .81, 0])]; F.meta.gate = M.pt(gt, [0, 0, .08]);
  return F;
}
