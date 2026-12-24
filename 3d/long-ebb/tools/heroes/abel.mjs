import { person, head, hands, limb, torso, trunk, boots, armBones, legBones, skirtBones, skirtSkin, skirt, capeBones, capeSkin, chain, chainSkin, lock, combed, cap, plate, headM, handM, HS, ringTube, V, M, S, solid, sheet, loft, tube, oval, round, lathe, join, xf, mirror, spline, prof, clamp, mix, smooth, TAU, box, aim, rng } from '../body.mjs';
import { suit, layer, mantle, trousers, boot, band, ringOn, cast, only, above, below, armTo, armhole, any } from '../tailor.mjs';
// ABEL QUILL, lamplighter. He kept the harbour lamps lit for forty years; the flame came with him.
export default function () {
  const F = person('abel', { h: 1.05, sh: .165, hip: .086, head: 1.1, hand: 1.05, wide: .98 }), s = F.o.h, Y0 = F.b('hips')[1];
  F.mat('face', { c: '#eebf9d', s: '#b67462', r: .6, p: 'face' }).mat('skin', { c: '#eebf9d', s: '#b67462', r: .6, p: 'skin' })
    .mat('hair', { c: '#dcdde6', s: '#8086a3', t: '#ffffff', r: .45, p: 'hair' })
    .mat('cream', { c: '#f3ead6', s: '#ab9a93', t: '#d9a441', r: .85, p: 'cloth', band: [.93, .985], motif: 'leaf', rep: 30 }).mat('linen', { c: '#e6dac1', s: '#97857f', r: .9, p: 'cloth' })
    .mat('sage', { c: '#5f9a83', s: '#2a4f58', t: '#edc261', r: .75, p: 'cloth', band: [.9, .965], motif: 'leaf', rep: 12 }).mat('sageL', { c: '#5f9a83', s: '#2a4f58', t: '#edc261', r: .75, p: 'cloth' })
    .mat('saffron', { c: '#eda63a', s: '#a4502c', t: '#fff0c4', r: .75, p: 'cloth', band: [.86, .95], motif: 'diamond', rep: 4 }).mat('gold', { c: '#ecc468', s: '#8a5528', t: '#fff4c6', r: .26, m: 1, p: 'metal' })
    .mat('leather', { c: '#7a5238', s: '#3a2530', t: '#d9a955', r: .6, p: 'leather' }).mat('wood', { c: '#8d6446', s: '#452c30', r: .65, p: 'wood' }).mat('flame', { c: '#ffd67a', s: '#ff9a3c', r: 1, p: 'glow', ink: .4 }).mat('glass', { c: '#ffe9b0', s: '#d98b3a', t: '#ffffff', r: .08, p: 'glass' }).mat('iron', { c: '#5a5a6c', s: '#26233a', t: '#cfd4e6', r: .4, m: 1, p: 'metal' });
  skirtBones(F, .8, .13, .27, .0); head(F, { jaw: 1.0, wide: .97, nose: 1.3, age: 1, brow: 1, chin: .002, neck: 1.02 }); hands(F, 'skin', { bulk: 1, empty: 'L' });
  const T = [[-.1, .13, .105, -.008, 2.3], [-.02, .142, .115, -.01, 2.3], [.06, .134, .11, -.004, 2.3], [.14, .133, .108, 0, 2.3], [.24, .147, .115, .004, 2.4], [.32, .158, .116, .002, 2.4], [.385, .146, .096, -.006, 2.4], [.435, .1, .076, -.013, 2.2], [.475, .064, .062, -.012, 2]];
  const U = suit(F, T, [.055, .046, .04, .042, .034], { waist: .4 }); layer(F, 'linen', U, { keep: above(F, .03) });
  // no legs above the boot: the robe reaches the ankle, and a bent knee would only push through it
  boot(F, 'leather', 'leather', { top: .3, w: 1.02, cuff: .04 });
  // robe: under-robe to the ankle, over-robe split at the sides, then stole and mantle
  F.add(skirt(F, 'cream', { y1: .03, len: .845, r0: [.136, .11], r1: [.242, .226], folds: 10, deep: .015, nu: 130, nv: 24, hem: a => .012 * Math.cos(a * 3) }), 'cream', skirtSkin(F));
  for (const [a, w] of [[0, .115], [.5, .185]]) F.add(skirt(F, 'sage', { y1: .045, len: a ? .8 : .74, r0: [.15, .125], r1: [.285, .275], folds: 7, deep: .017, from: a - w, to: a + w, nu: 64, nv: 22, seed: 1, rep: 1 }), 'sage', skirtSkin(F));
  layer(F, 'sageL', U, { off: .0095, keep: only(above(F, .04), below(F, .44), armhole(U, F, -.004)) });
  // sash and knot
  F.add(torso(F, 'saffron', [[.0, .152, .127, -.006, 2.3], [.03, .157, .131, -.005, 2.3], [.075, .152, .128, -.004, 2.3], [.1, .146, .122, -.003, 2.3]], { nu: 48, nv: 10, thick: .006 }), 'saffron', ['hips', 'spine'], { pow: 4 });
  F.add(xf(solid(S.u(.02, S.ell([0, 0, 0], [.03, .026, .02]), S.ell([.02, -.012, .004], [.022, .02, .014])), [-.05, -.05, -.04], [.06, .05, .04], .008), M.mul(M.tr(.075 * s, Y0 + .05 * s, .122 * s), M.sc(s))), 'saffron', 'hips');
  for (const [a, l] of [[.55, .3], [.75, .24]]) F.add(sheet((u, v) => { const R = [.158 + .055 * v, .136 + .062 * v], q = a + (u * 2 - 1) * (.13 + .05 * v) + .04 * Math.sin(v * 5); return [Math.sin(q) * R[0] * s, Y0 + (.045 - l * v) * s, Math.cos(q) * R[1] * s]; }, 10, 14, { thick: .006, uv: (u, v) => [u, v] }), 'saffron', skirtSkin(F));
  // stole down the front
  const ft = spline(T), front = (y, x, o) => { let lo = 0, hi = 1; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; ft(m)[0] < y ? lo = m : hi = m; } const r = ft(lo), c = clamp(Math.abs(x) / (r[1] + o), 0, .99); return (1 - c ** r[4]) ** (1 / r[4]) * (r[2] + o) + r[3]; };
  F.both(sheet((u, v) => { const x = .07 - .012 * v + (u - .5) * .062, y = mix(.29, .06, v); return [x * s, Y0 + y * s, (front(y, x, .014) + .002) * s]; }, 8, 20, { thick: .006, uv: (u, v) => [u, v * .6] }), 'saffron', ['spine', 'chest'], { pow: 4 });
  F.both(sheet((u, v) => { const a = .33 + (u - .5) * .3, R = [.166 + .13 * v, .142 + .138 * v]; return [Math.sin(a) * R[0] * s, Y0 + (.05 - .5 * v) * s, Math.cos(a) * R[1] * s]; }, 8, 16, { thick: .006, uv: (u, v) => [u, v] }), 'saffron', skirtSkin(F));
  // mantle with a stiff collar
  const MT = mantle(F, 'cream', U, { len: .215, side: .02, front: .03, off: .02, flare: .055, deep: .01, pleat: 5, rep: 26, hole: .06 });
  F.add(sheet((u, v) => { const a = mix(.5, TAU - .5, u), r = .068 + v * .022, y = .462 + v * .062 - .012 * Math.cos(a) * -1 * v; return [Math.sin(a) * r * s, Y0 + y * s, (Math.cos(a) * r - .013) * s]; }, 40, 6, { flip: true, thick: .006 }), 'sageL', 'chest');
  { const on = (x, y, o) => cast(MT.form, [x * s, Y0 + y * s, 0], [0, 0, 1], o * s), pin = on(.048, .385, .001), e = .004, nx = V.norm([MT.form(V.add(pin, [e, 0, 0])) - MT.form(pin), MT.form(V.add(pin, [0, e, 0])) - MT.form(pin), e]); F.both(xf(lathe([[.017, 0], [.017, .004], [.011, .008], [0, .006]], 18), M.mul(aim(pin, nx, [0, 1, 0]), M.sc(s))), 'gold', 'chest'); F.add(tube([on(.048, .385, .006), on(.028, .368, .007), on(0, .361, .008), on(-.028, .368, .007), on(-.048, .385, .006)], .0032, 20, 5), 'gold', 'chest'); }
  // wide sleeves
  const elb = F.b('foreL'), ax = F.arm, bell = (r0, r1, len, th, st) => sheet((u, v) => { const a = u * TAU, m = aim(elb, ax, [0, 0, 1]), r = mix(r0, r1, v ** 1.25) + Math.sin(a * 6) * .006 * v * v; return M.pt(m, [Math.sin(a) * r * s, mix(st, len, v) * s, Math.cos(a) * r * s * 1.1]); }, 40, 16, { wrapU: true, thick: th, uv: (u, v) => [u * 14, v] });
  F.both(bell(.047, .112, .225, .005, -.12), 'cream', ['armL', 'foreL'], { pow: 4 }); F.both(bell(.046, .098, .21, .003, -.06), 'sageL', ['armL', 'foreL'], { pow: 4 });
  // hair swept back, beard, brows
  const H = headM(F), R = rng(9), add = (m, o = {}) => F.add(xf(m, H), 'hair', 'head', { id: 60, ...o });
  add(cap(F, 1.05, S.u(.02, S.plane([0, -.72, .69], -.07), S.plane([0, 0, 1], -.022))));
  for (let i = 0; i < 26; i++) { const row = i % 2, u = i / 25 * 2 - 1, az = u * 1.5, q = Math.abs(u), x0 = Math.sin(az) * .074, z0 = -.008 + Math.cos(az) * .082, y0 = .177 - q * q * .06, out = 1 + row * .1; const e = [x0 * 1.18 * out + (R() - .5) * .012, .035 - R() * .03, -.108 - R() * .012]; add(lock([[x0 * .8, y0 - .03, z0 * .84 + .004], [x0 * 1.0, y0 + .002, z0 + .012], [x0 * 1.02, y0 + .034, z0 * .62 + .012], [x0 * 1.1 * out, y0 + .032 - q * .03, -.045], [x0 * 1.2 * out, .125, -.1 - row * .01], e, [e[0] * 1.02, e[1] - .055 - R() * .03, e[2] + .006 - R() * .02]], .02, .011, { taper: .45, nt: 20, na: 8, root: .8 }), { id: 60 + i % 13 }); }
  
  const bd = (p, w, t, id) => add(lock(p, w, t, { taper: .7, nt: 12, na: 8, out: [0, .05, -.02] }), { id });
  for (const g of [1, -1]) { bd([[g * .079, .085, .006], [g * .078, .05, .024], [g * .064, .012, .05], [g * .04, -.018, .066]], .014, .009, 40); bd([[g * .07, .052, .036], [g * .058, .016, .058], [g * .036, -.012, .078], [g * .018, -.045, .08]], .0155, .01, 41); bd([[g * .004, .0335, .0925], [g * .018, .0345, .0935], [g * .033, .025, .085], [g * .042, .008, .074]], .0062, .006, 44); bd([[g * .02, .004, .083], [g * .016, -.012, .088], [g * .008, -.045, .09], [g * .004, -.08, .083]], .014, .01, 42); }
  bd([[0, .0065, .088], [0, -.012, .094], [0, -.05, .096], [.003, -.098, .086]], .013, .011, 43);
  // crook and lantern
  const st = M.mul(handM(F, 'R'), M.basis([0, 1, 0], [1, 0, 0], [0, 0, -1], [0, .068, -.027])), W = (m, mat, o) => F.add(xf(m, st), mat, 'handR', { group: 'staff', noAO: true, ...o });
  W(tube([[0, -.92, 0], [.004, -.5, .003], [-.003, 0, 0], [.002, .5, 0], [0, .72, 0], [.02, .86, 0], [.085, .93, 0], [.15, .885, 0], [.158, .815, 0]], t => mix(.0145, .0095, t) + .0018 * Math.sin(t * 52), 70, 9, { up: [0, 0, 1] }), 'wood');
  for (const y of [-.9, .16, -.12, .7]) W(lathe([[.0145, y - .012], [.018, y - .008], [.018, y + .008], [.0145, y + .012]], 16), 'gold');
  // the lantern swings on its own bone
  const lp = M.pt(st, [.158, .805, 0]), ld = V.norm(V.sub(M.pt(st, [.158, .6, 0]), lp)), le = V.add(lp, V.mul(ld, .2)); F.bone('lamp_0', 'handR', lp, le); (F.meta.chains ||= []).push({ id: 'lamp', l: 1, tip: le, hang: 1 });
  const LM = aim(lp, V.mul(ld, -1), M.dir(st, [0, 0, 1])), l = (m, mat, o) => F.add(xf(m, LM), mat, 'lamp_0', { group: 'staff', noAO: true, ...o });
  l(ringTube(Array.from({ length: 14 }, (_, i) => [Math.sin(i / 14 * TAU) * .016, -.012 + Math.cos(i / 14 * TAU) * .016, 0]), .0034, 20, 5), 'gold'); l(lathe([[0, -.022], [.012, -.026], [.016, -.036], [.05, -.056], [.056, -.064], [.052, -.068], [.04, -.068]].reverse(), 6), 'gold'); l(lathe([[0, -.205], [.012, -.2], [.05, -.188], [.056, -.18], [.052, -.172], [.04, -.172]], 6), 'gold');
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, r = .047; l(tube([[Math.sin(a) * r, -.066, Math.cos(a) * r], [Math.sin(a) * r * 1.06, -.12, Math.cos(a) * r * 1.06], [Math.sin(a) * r, -.174, Math.cos(a) * r]], .0036, 6, 5), 'gold'); }
  l(solid(S.u(.03, S.sphere([0, -.135, 0], .024), S.cone([0, -.125, 0], [.004, -.082, 0], .016, .002)), [-.04, -.18, -.04], [.04, -.06, .04], .008), 'flame');
  F.meta.lamp = [lp, V.add(lp, V.mul(ld, .125))]; return F;
}
