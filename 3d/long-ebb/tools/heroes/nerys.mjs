import { person, head, hands, limb, torso, trunk, boots, armBones, legBones, skirtBones, skirtSkin, skirt, capeBones, capeSkin, chain, chainSkin, lock, combed, cap, plate, headM, handM, HS, ringTube, V, M, S, solid, sheet, loft, tube, oval, round, lathe, join, xf, mirror, spline, prof, clamp, mix, smooth, TAU, box, aim, rng } from '../body.mjs';
import { suit, layer, mantle, trousers, boot, band, ringOn, cast, only, above, below, armTo, armhole, any } from '../tailor.mjs';
// NERYS VALE, tidecaller. The sea left; it still answers when she asks.
export default function () {
  const F = person('nerys', { h: 1.0, sh: .14, hip: .083, head: 1.2, hand: .92, wide: .97 }), s = F.o.h, Y0 = F.b('hips')[1];
  F.mat('face', { c: '#e6b08e', s: '#a9636a', r: .5, p: 'face' }).mat('skin', { c: '#e6b08e', s: '#a9636a', r: .5, p: 'skin' })
    .mat('hair', { c: '#3a2a63', s: '#170f30', t: '#5fd6dc', r: .35, p: 'hair', tip: .85 }).mat('fringe', { c: '#3a2a63', s: '#170f30', t: '#a58ff0', r: .35, p: 'hair', tip: .12 })
    .mat('plum', { c: '#5b3590', s: '#251345', t: '#e9c46f', r: .72, p: 'cloth', band: [.9, .97], motif: 'star', rep: 30 }).mat('plain', { c: '#5b3590', s: '#251345', r: .72, p: 'cloth' })
    .mat('lining', { c: '#3cb8b8', s: '#175a78', t: '#d9fbf4', r: .6, p: 'cloth', band: [.93, .985] }).mat('pearl', { c: '#efeaf7', s: '#9a8fbb', t: '#c9b3ea', r: .8, p: 'cloth', band: [.95, 1] })
    .mat('corset', { c: '#2f2352', s: '#120b26', t: '#e9c46f', r: .45, p: 'leather' }).mat('gold', { c: '#ecc468', s: '#8a5528', t: '#fff4c6', r: .24, m: 1, p: 'metal' })
    .mat('boot', { c: '#33264f', s: '#140c26', t: '#e9c46f', r: .45, p: 'leather', band: [.93, .99] }).mat('tights', { c: '#3d3358', s: '#1a1230', r: .7, p: 'cloth' }).mat('glass', { c: '#58d8e6', s: '#1b6f96', t: '#e6ffff', r: .08, p: 'glass' }).mat('wood', { c: '#cfc3b0', s: '#6d5a68', r: .7, p: 'wood' }).mat('hat', { c: '#4b2b7c', s: '#1d0f3a', t: '#e9c46f', r: .75, p: 'cloth', band: [.955, 1.01] });
  skirtBones(F, .5, .11, .25, .0); head(F, { jaw: .86, wide: .97, nose: .82, chin: .0, neck: .86 }); hands(F, 'skin', { bulk: .88, empty: 'L' });
  // body: high collar, corset, layered skirt that opens at the front
  const T = [[-.1, .118, .098, -.008, 2.2], [-.03, .132, .108, -.012, 2.2], [.05, .108, .09, -.006, 2.2], [.12, .094, .08, 0, 2.2], [.19, .107, .092, .004, 2.2], [.27, .126, .108, .008, 2.3], [.32, .129, .106, .004, 2.3], [.38, .124, .088, -.006, 2.3], [.43, .085, .068, -.013, 2.1], [.47, .052, .052, -.012, 2], [.505, .049, .05, -.008, 2]];
  const U = suit(F, T, [.0485, .0415, .0355, .037, .029], { waist: 0, trap: .03, elbow: .8, trunk: f => S.u(.05 * s, f, S.mir(S.ell([.043 * s, Y0 + .285 * s, .066 * s], [.047 * s, .044 * s, .04 * s]))) });
  layer(F, 'plain', U, { keep: above(F, -.08) });
  layer(F, 'corset', U, { off: .007, form: U.base, keep: only(above(F, -.03), below(F, p => .265 + .02 * Math.exp(-(((Math.abs(p[0]) / s - .045) / .035) ** 2)) * (p[2] > 0 ? 1 : 0)), armhole(U, F, -.004)) });
  { const at = U.at;
    for (let i = 0; i < 5; i++) for (const g of [1, -1]) F.add(tube([at(.03 + i * .042, -g * .16, .009), at(.05 + i * .042, 0, .013), at(.07 + i * .042, g * .16, .009)], .0028, 8, 5), 'gold', trunk, { pow: 3.5 });
    for (const g of [1, -1]) F.add(tube(Array.from({ length: 10 }, (_, i) => at(.01 + i * .0265, g * .19, .008)), .0036, 20, 5), 'gold', trunk, { pow: 3.5 });
    for (const [y, o] of [[.258, .0075], [-.03, .0085]]) F.add(ringTube(Array.from({ length: 36 }, (_, i) => at(y, i / 36 * TAU, o)), .0042, 60, 5), 'gold', y > .1 ? ['spine', 'chest'] : 'hips');
    F.add(ringTube(Array.from({ length: 24 }, (_, i) => at(.5, i / 24 * TAU, .003)), .0045, 40, 5), 'gold', ['chest', 'neck'], { pow: 3 });
    // a drop of sea glass at the collar
    const g = at(.435, 0, .012); F.add(xf(solid(S.u(.01, S.sphere([0, -.006, 0], .013), S.cone([0, 0, 0], [0, .022, 0], .008, .001)), [-.03, -.03, -.03], [.03, .04, .03], .004), M.mul(M.tr(...g), M.sc(s))), 'glass', 'chest'); F.add(ringTube(Array.from({ length: 16 }, (_, i) => V.add(g, [Math.sin(i / 16 * TAU) * .0165, Math.cos(i / 16 * TAU) * .0165 - .005, 0])), .003, 24, 5), 'gold', 'chest'); }
  // capelet
  mantle(F, 'plum', U, { len: .17, side: .02, front: .015, off: .016, flare: .05, deep: .008, pleat: 6, rep: 30, hole: .05, top: .445 });
  // sleeves: narrow to the elbow, then a bell
  const elb = F.b('foreL'), wr = F.b('handL'), ax = F.arm, bell = (r0, r1, len, th) => sheet((u, v) => { const a = u * TAU, m = aim(elb, ax, [0, 0, 1]), r = mix(r0, r1, v ** 1.6) + Math.sin(a * 7) * .006 * v * v, y = mix(.03, len, v) + .055 * v * v * Math.max(0, -Math.cos(a - 1.57 + Math.PI)) ; return M.pt(m, [Math.sin(a) * r * s, y * s, Math.cos(a) * r * s * 1.1]); }, 44, 16, { wrapU: true, thick: th, flip: false, uv: (u, v) => [u * 18, v] });
  F.both(bell(.037, .105, .235, .0045), 'plum', ['foreL']); F.both(bell(.034, .094, .215, .003), 'lining', ['foreL']); F.both(ringTube(Array.from({ length: 20 }, (_, i) => M.pt(aim(V.add(elb, V.mul(ax, .03 * s)), ax, [0, 0, 1]), [Math.sin(i / 20 * TAU) * .04 * s, 0, Math.cos(i / 20 * TAU) * .043 * s])), .0045), 'gold', 'foreL');
  // skirts
  const hl = a => -.2 * Math.max(0, Math.cos(a)) ** 1.4 + .1 * Math.max(0, -Math.cos(a));
  F.add(skirt(F, 'plum', { y1: -.0, len: .52, r0: [.128, .106], r1: [.29, .28], folds: 9, deep: .022, from: .075, to: .925, hem: hl, nu: 110, nv: 20, curve: .85, rep: 34 }), 'plum', skirtSkin(F));
  F.add(skirt(F, 'lining', { y1: -.004, len: .508, r0: [.121, .099], r1: [.28, .27], folds: 9, deep: .022, from: .078, to: .922, hem: hl, nu: 110, nv: 14, curve: .85, thick: .002 }), 'lining', skirtSkin(F));
  F.add(skirt(F, 'pearl', { y1: -.01, len: .33, r0: [.114, .09], r1: [.2, .158], folds: 13, deep: .015, hem: a => .05 * Math.max(0, -Math.cos(a)), nu: 130, nv: 14, curve: .9 }), 'pearl', skirtSkin(F));
  F.add(skirt(F, 'pearl', { y1: -.12, len: .27, r0: [.136, .106], r1: [.212, .166], folds: 15, deep: .013, seed: 2, hem: a => .04 * Math.max(0, -Math.cos(a)), nu: 130, nv: 10 }), 'pearl', skirtSkin(F));
  // belt of coins
  for (let i = 0; i < 9; i++) { const a = mix(.45, TAU - .45, i / 8), r = [.139, .116]; F.add(xf(lathe([[.0135, 0], [.0135, .003], [.009, .0045], [0, .003]], 14), M.mul(aim([Math.sin(a) * r[0] * s, Y0 - (.035 + .012 * Math.sin(i / 8 * Math.PI)) * s, (Math.cos(a) * r[1] - .008) * s], [Math.sin(a), .05, Math.cos(a)], [0, 1, 0]), M.sc(s))), 'gold', 'hips'); }
  trousers(F, 'tights', { hip: [.112, .096], r: [.074, .058, .045, .048, .031], fold: .45, to: .3 });
  boot(F, 'boot', 'corset', { top: .44, calf: .05, w: .86, len: .96, heel: .042, cuff: .035, slump: .8 });

  /* hair and hat */
  const H = headM(F), add = (m, o = {}, mat = 'hair', sk = 'head') => F.add(xf(m, H), mat, sk, { id: 60, ...o }), R = rng(5), hp = p => M.pt(H, p);
  add(cap(F, 1.05, S.u(.02, S.plane([0, -.75, .66], -.0385), S.plane([0, 0, 1], -.03))), {}, 'fringe');
  const L = (p, w, t, id, o, mat = 'fringe') => add(lock(p, w, t, { taper: .8, ...o }), { id: 80 + id }, mat);
  // full parted bangs
  [[-.066, -.074, .1, .07], [-.05, -.061, .098, .083], [-.032, -.041, .102, .094], [-.012, -.02, .1, .1], [.008, .005, .108, .102], [.026, .03, .1, .098], [.046, .055, .098, .088], [.063, .073, .1, .072]].forEach(([x0, x1, y1, z1], i) => L([[x0 * .35 + .012, .206, .055], [x0 * .8 + .004, .185, z1 - .004], [(x0 + x1) / 2, .145, z1 + .012], [x1, y1, z1 + .004]], .0175, .0085, i, { tip: .05 }));
  for (const g of [1, -1]) { L([[g * .055, .175, .06], [g * .08, .13, .068], [g * .088, .07, .058], [g * .087, .01, .056], [g * .078, -.05, .066]], .0165, .01, 12 + g); L([[g * .07, .17, .035], [g * .092, .115, .044], [g * .098, .05, .036], [g * .1, -.02, .038], [g * .09, -.075, .052]], .0175, .011, 16 + g, {}, 'hair'); }
  // long hair in three swinging sheets
  const LEN = .62; for (const [id, x] of [['h0', 0], ['h1', .06], ['h2', -.06]]) { const b = hp([x, .06, -.095 + Math.abs(x) * .4]), pts = [b]; for (let j = 1; j <= 4; j++) pts.push([b[0] + x * .9 * j / 4, b[1] - LEN * j / 4, b[2] - .05 * Math.sin(j / 4 * 2.4) - .025 * j / 4]); chain(F, id, 'head', pts); }
  const hs = p => { const w = clamp((p[0] / .06 + 1) / 2 * 2, 0, 2), out = {}; const put = (id, k) => { if (k <= 0) return; const r = chainSkin(F, id, 4, 'head')(p); for (const n in r) out[n] = (out[n] || 0) + r[n] * k; }; put('h2', clamp(1 - w)); put('h0', 1 - Math.abs(w - 1)); put('h1', clamp(w - 1)); return out; };
  for (let k = 0; k < 26; k++) { const row = k % 2, u = (k / 25) * 2 - 1, az = Math.PI + u * 1.75 * (row ? 1 : .92), sx = Math.sin(az), cz = Math.cos(az), len = mix(.66, .5, Math.abs(u)) * (row ? 1 : .9) + R() * .05, wob = R() * 6; const p = [[sx * .05, .2, -.01 + cz * .05], [sx * .088, .15, -.008 + cz * .1], [sx * .098, .07, -.008 + cz * .108]]; for (let j = 1; j <= 6; j++) { const t = j / 6; p.push([sx * (.1 + .045 * t) + .016 * Math.sin(t * 7 + wob) * t, .07 - len * t, -.008 + cz * (.108 + .025 * t) - .03 * Math.sin(t * 2.4) + .012 * Math.cos(t * 7 + wob) * t]); }
    F.add(xf(lock(p, .0245 - row * .003, .0125, { nt: 26, na: 8, taper: .45, tip: .04, root: .5, out: [0, .09, 0] }), H), 'hair', hs, { id: 100 + k }); }
  // hat, worn back so the face stays clear
  const HT = M.chain(H, M.tr(0, .168, -.012), M.rx(-.2)), h = (m, mat = 'hat') => F.add(xf(m, HT), mat, 'head', { id: mat === 'hat' ? 130 : 131 });
  h(sheet((u, v) => { const a = u * TAU, r = mix(.086, .268, v), y = .004 + .034 * v * v * Math.cos(a * 2 + .5) - .024 * v * v + .012 * Math.sin(a * 5) * v * v + .022 * Math.max(0, Math.cos(a)) * v; return [Math.sin(a) * r, y, Math.cos(a) * r * 1.02]; }, 72, 14, { wrapU: true, flip: true, thick: .007, uv: (u, v) => [u * 20, v] }));
  chain(F, 'tip', 'head', [M.pt(HT, [0, .17, -.045]), M.pt(HT, [.02, .235, -.11]), M.pt(HT, [.055, .24, -.2])]);
  const cone = loft([[0, -.008, 0], [0, .05, -.004], [0, .11, -.02], [.004, .17, -.05], [.022, .228, -.11], [.058, .232, -.2]], (t, a) => { const r = mix(.0925, .006, t ** .82) * (1 + .05 * Math.sin(t * 26 + Math.sin(a) * 2) * smooth(.15, .5, t)); return [Math.cos(a) * r, Math.sin(a) * r]; }, 34, 30, { up: [0, 0, 1], uv: (u, t) => [u, t * .9] }); F.add(xf(cone, HT), 'hat', chainSkin(F, 'tip', 2, 'head'), { id: 130 });
  h(sheet((u, v) => { const a = u * TAU, y = .012 + v * .03, r = .0935 - v * .012; return [Math.sin(a) * r, y, Math.cos(a) * r - .002 - v * .006]; }, 44, 3, { wrapU: true, flip: true, thick: .003 }), 'lining');
  for (const [y, r] of [[.012, .0945], [.042, .083]]) h(ringTube(Array.from({ length: 30 }, (_, i) => [Math.sin(i / 30 * TAU) * r, y, Math.cos(i / 30 * TAU) * r - .002 - (y - .012) * .2]), .0032, 44, 5), 'gold');
  // a scallop shell pinned to the band
  h(xf(sheet((u, v) => { const a = (u * 2 - 1) * 1.15, r = v * .043 * (1 + .05 * Math.cos(a * 14)), z = .011 * Math.sin(v * 2.6) + .0022 * Math.cos(a * 14) * v; return [Math.sin(a) * r, Math.cos(a) * r, z]; }, 40, 8, { flip: true, thick: .003 }), M.chain(M.tr(.052, .012, .083), M.ry(.55), M.rx(-.12), M.rz(-.35))), 'gold');
  h(xf(solid(S.u(.01, S.sphere([0, -.006, 0], .012), S.cone([0, 0, 0], [0, .02, 0], .008, .001)), [-.03, -.03, -.03], [.03, .04, .03], .004), M.tr(.062, .235, -.205)), 'glass');

  /* staff: pale driftwood, a crescent of sea glass, and a bead of water that never falls */
  const st = M.mul(handM(F, 'R'), M.basis([0, 1, 0], [1, 0, 0], [0, 0, -1], [0, .068, -.027])), W = (m, mat) => F.add(xf(m, st), mat, 'handR', { group: 'staff', noAO: true });
  W(tube([[0, -.78, 0], [.006, -.4, .004], [-.004, 0, 0], [.004, .35, -.004], [0, .62, 0]], t => .0115 + .0025 * Math.sin(t * 40) * Math.sin(t * 7), 44, 9, { up: [1, 0, 0] }), 'wood');
  W(loft(Array.from({ length: 21 }, (_, i) => { const a = mix(-2.55, 2.2, i / 20) + Math.PI; return [Math.sin(a) * .105, .765 + Math.cos(a) * .105, 0]; }), (t, a) => { const r = .021 * Math.sin(Math.PI * clamp(t * .94 + .03)) ** .7 + .001; return [Math.cos(a) * r * .55, Math.sin(a) * r]; }, 40, 10, { up: [0, 0, 1] }), 'gold');
  W(xf(solid(S.sphere([0, 0, 0], .046), [-.06, -.06, -.06], [.06, .06, .06], .012), M.tr(0, .775, 0)), 'glass'); W(lathe([[.012, .57], [.02, .585], [.013, .6], [.021, .62], [.014, .64], [.004, .665]], 16), 'gold'); W(lathe([[0, -.83], [.012, -.8], [.016, -.77], [.013, -.75]], 12), 'gold');
  for (const g of [1, -1]) W(tube([[g * .012, .6, 0], [g * .05, .62, .0], [g * .07, .59, 0]], t => .004 * (1 - t * .7), 10, 5), 'gold');
  F.meta.orb = M.pt(st, [0, .775, 0]); return F;
}
