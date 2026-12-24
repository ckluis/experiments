// The shared anatomy: one skeleton, one way to build a head, hands, limbs, boots, skirts, capes and hair.
import { V, M, S, Figure, solid, sheet, loft, tube, oval, round, lathe, join, xf, mirror, spline, prof, warp, normals, clamp, mix, smooth, TAU, rng, aim } from './kit.mjs';

export function person(name, o) {
  o = { h: 1, sh: 0.158, hip: 0.086, arm: 1.02, leg: 1.07, head: 1.2, bulk: 1, ...o };
  const F = new Figure(name), s = o.h, y = v => v * s; F.o = o;
  const L = o.leg, hipY = 0.90 * L;
  const c = (x, v, z = 0) => [x * s, v * s, z * s], top = hipY + 0.02;
  F.bone('root', null, [0, 0, 0]).bone('hips', 'root', c(0, top), c(0, top + 0.09)).bone('spine', 'hips', c(0, top + 0.10), c(0, top + 0.24)).bone('chest', 'spine', c(0, top + 0.25), c(0, top + 0.42));
  F.bone('neck', 'chest', c(0, top + 0.462, -0.012), c(0, top + 0.53, 0)).bone('head', 'neck', c(0, top + 0.535, 0.002), c(0, top + 0.72, 0));
  const A = V.norm([0.66, -0.75, 0]), sh = [o.sh, top + 0.415, -0.012], ua = 0.255 * o.arm, fa = 0.235 * o.arm;
  const e = V.add(sh, V.mul(A, ua)), w = V.add(e, V.mul(A, fa)); F.arm = A;
  for (const [k, sg] of [['L', 1], ['R', -1]]) {
    const q = v => [v[0] * s * sg, v[1] * s, v[2] * s];
    F.bone('clav' + k, 'chest', q([0.02, top + 0.42, 0]), q(sh)).bone('arm' + k, 'clav' + k, q(sh), q(e)).bone('fore' + k, 'arm' + k, q(e), q(w)).bone('hand' + k, 'fore' + k, q(w), q(V.add(w, V.mul(A, 0.1))));
    F.bone('thigh' + k, 'hips', q([o.hip, top - 0.03, 0]), q([o.hip + 0.004, 0.485 * L, 0.004])).bone('shin' + k, 'thigh' + k, q([o.hip + 0.004, 0.485 * L, 0.004]), q([o.hip + 0.008, 0.09, -0.012])).bone('foot' + k, 'shin' + k, q([o.hip + 0.008, 0.09, -0.012]), q([o.hip + 0.012, 0.03, 0.09])).bone('toe' + k, 'foot' + k, q([o.hip + 0.012, 0.03, 0.09]), q([o.hip + 0.013, 0.025, 0.16]));
  }
  F.meta = { h: s, top: top * s, armL: ua * s, foreL: fa * s, thighL: (top - 0.03 - 0.485 * L) * s, shinL: (0.485 * L - 0.09) * s, hs: o.head * s };
  return F;
}
export const HS = F => F.o.head * F.o.h;
export const headM = F => M.mul(M.tr(...F.b('head')), M.sc(HS(F)));       // head space: chin near y=-0.015, crown 0.215, face at +z
export const handM = (F, k) => { const g = 1.04 * F.o.h * (F.o.hand || 1), m = M.mul(aim(F.b('handL'), F.arm, [1, 0, 0]), M.sc(g)); return k === 'R' ? M.mul(M.sc(-1, 1, 1), m) : m; }; // y to the fingertips, x to the thumb, palm at -z

export function head(F, o = {}) {
  o = { jaw: 1, chin: 0, wide: 1, nose: 1, ears: 1, brow: 0, ...o };
  const W = o.wide, J = o.jaw, cy = -0.002 - o.chin;
  const N = o.nose, by = o.bridge || 0, lipF = o.lips || 1;
  let f = S.u(0.055, S.ell([0, 0.118, -0.008], [0.083 * W, 0.099, 0.1]), S.ell([0, 0.072, 0.018], [0.0675 * W * mix(1, J, 0.5), 0.074, 0.066]));
  f = S.u(0.04, f, S.mir(S.cone([0.0585 * J * W, 0.047, 0.002], [0.008 * J, cy + 0.004, 0.0635], 0.0195, 0.0135)));          // jaw line
  f = S.u(0.02, f, S.ell([0, cy + 0.0045, 0.0665], [0.0165 * J, 0.012, 0.0125]));                                                 // chin
  f = S.u(0.03, f, S.mir(S.ell([0.0375 * W, 0.0545, 0.047], [0.0265, 0.0215, 0.0315])));                                          // cheekbone
  f = S.u(0.022, f, S.mir(S.cone([0.012, 0.0985 , 0.0855], [0.052 * W, 0.099, 0.0625], 0.0085 + o.brow * 0.004, 0.006 + o.brow * 0.002)));     // brow
  f = S.sub(0.03, f, S.mir(S.ell([0.036 * W, 0.0775, 0.1165], [0.0285, 0.0205, 0.0225])));                                          // socket
  f = S.u(0.02, f, S.mir(S.ell([0.0355 * W, 0.0755, 0.0665], [0.0205, 0.0165, 0.0155])));                                         // the eye itself
  f = S.u(0.017, f, S.cone([0, 0.089, 0.0845], [0, 0.0475, 0.0975 + 0.005 * N + by], 0.0048 * N, 0.0056 * N));                    // nose: bridge
  f = S.u(0.008, f, S.ell([0, 0.0463, 0.0982 + 0.005 * N + by], [0.0066 * N, 0.0056 * N, 0.0062 * N]), S.mir(S.ell([0.0074 * N, 0.0442, 0.0915 + 0.004 * N], [0.0046 * N, 0.0044 * N, 0.0064 * N])));
  f = S.sub(0.004, f, S.mir(S.ell([0.0046 * N, 0.0402, 0.0965 + 0.004 * N], [0.0026 * N, 0.0018, 0.0036 * N])));
  f = S.sub(0.008, f, S.cone([0, 0.0372, 0.0985], [0, 0.0295, 0.0965], 0.0022, 0.0026));                                          // philtrum
  f = S.u(0.013, f, S.ell([0, 0.0215, 0.079], [0.0215, 0.0125, 0.0085]));                                                           // muzzle
  f = S.u(0.004, f, S.mir(S.cone([0.0025, 0.0252, 0.0872], [0.0125, 0.0226, 0.0825], 0.0027 * lipF, 0.0009)), S.cone([-0.007, 0.0163, 0.0855], [0.007, 0.0163, 0.0855], 0.0031 * lipF, 0.0031 * lipF));
  { const g = f; f = S.sub(0.0035, g, S.u(0.002, S.cone([-0.0125, 0.0212, 0.0855], [0, 0.0204, 0.0906], 0.0004, 0.0006), S.cone([0, 0.0204, 0.0906], [0.0125, 0.0212, 0.0855], 0.0006, 0.0004))); }
  if (o.age) { const g = f; f = S.sub(0.007, g, S.mir(S.cone([0.0165, 0.0455, 0.0905], [0.0275, 0.0255, 0.0795], 0.0011, 0.0015)));  }
  const m = solid(f, [-0.1, -0.035, -0.115], [0.1, 0.225, 0.118], 0.0052, 0.0009), q = headM(F);
  m.uv = m.p.map(p => [p[0] / 0.2 + 0.5, (p[1] + 0.03) / 0.2]);
  // face light: lean the normals towards a sphere so shade falls in clean shapes
  m.n = m.n.map((n, i) => { const p = m.p[i], near = (x, y, z, r) => smooth(r, r * 0.45, Math.hypot(Math.abs(p[0]) - x, p[1] - y, p[2] - z)), keep = Math.max(near(0, 0.05, 0.1, 0.03), near(0, 0.0205, 0.088, 0.019)), k = 0.42 * smooth(0.0, 0.05, p[2]) * smooth(0.125, 0.085, p[1]) * smooth(-0.012, 0.006, p[1]) * (1 - keep); return V.norm(V.mix(n, V.norm(V.sub(p, [0, 0.055, -0.045])), k)); });
  F.add(xf(m, q), 'face', 'head', { aoK: 0.7 });
  if (o.ears) { let e = S.u(0.008, S.ell([0.0845 * W, 0.0665, -0.009], [0.0105, 0.0265 * o.ears, 0.0175]), S.ell([0.0835 * W, 0.043, -0.0035], [0.0075, 0.0095, 0.0085])); e = S.sub(0.005, e, S.ell([0.0965 * W, 0.068, -0.007], [0.0085, 0.0185, 0.0115])); e = S.u(0.004, e, S.cone([0.0885 * W, 0.0785, -0.0125], [0.0885 * W, 0.0555, -0.0075], 0.0032, 0.0028), S.ell([0.087 * W, 0.0605, 0.0035], [0.0045, 0.006, 0.0035])); if (o.ears > 1.2) e = S.u(0.015, e, S.cone([0.086 * W, 0.075, -0.012], [0.105 * W, 0.108, -0.045], 0.011, 0.002)); F.both(xf(solid(e, [0.06, 0.02, -0.06], [0.12, 0.125, 0.02], 0.0032, 0.0008), q), 'skin', 'headL'.slice(0, 4)); }
  const nk = F.b('neck'), hd = F.b('head'), s = F.o.h, r = (o.neck || 1) * 0.048 * s;
  F.add(loft([V.add(nk, [0, -0.05 * s, -0.004]), nk, V.add(hd, [0, 0.0, -0.004 * s]), V.add(hd, [0, 0.05 * s, 0.002])], oval(t => r * (1.32 - 0.36 * Math.sin(Math.min(1, t * 1.5) * Math.PI / 2)), t => r * (1.25 - 0.28 * Math.sin(Math.min(1, t * 1.5) * Math.PI / 2))), 10, 20), 'skin', ['chest', 'neck', 'head'], { pow: 3 });
}

/* hands: a fist that can hold things, an open hand, a pointing hand. The runtime shows one of each. */
export function hands(F, mat, { bulk = 1, finger = mat, sides = 'LR', empty = '' } = {}) {
  const xs = [0.0285, 0.0098, -0.0092, -0.0272], ln = [0.95, 1.05, 1, 0.82], B = bulk;
  const palm = S.u(0.02, S.box([0, 0.048, 0.002], [0.039 * B, 0.043, 0.0155 * B], 0.014), S.cone([0, 0, 0], [0, 0.03, 0], 0.026 * B, 0.027 * B));
  const chain = (a, r0, r1, k = 0.008) => S.u(k, ...a.slice(1).map((p, i) => S.cone(a[i], p, mix(r0, r1, i / (a.length - 1)), mix(r0, r1, (i + 1) / (a.length - 1)))));
  const make = (kind, shut) => {
    const f = [palm];
    xs.forEach((x, i) => { const l = ln[i], curl = [[x, 0.086, 0.004], [x * 1.02, 0.086 + 0.026 * l, -0.014], [x * 0.96, 0.076 + 0.014 * l, -0.045], [x * 0.92, 0.05, -0.043]], tight = [[x, 0.086, 0.004], [x * 1.0, 0.086 + 0.024 * l, -0.016], [x * 0.96, 0.078 + 0.01 * l, -0.04], [x * 0.94, 0.056, -0.028]], open = [[x, 0.086, 0.003], [x * 1.16, 0.086 + 0.036 * l, -0.002], [x * 1.24, 0.086 + 0.062 * l, -0.012], [x * 1.26, 0.086 + 0.084 * l, -0.026]];
      f.push(chain(kind === 'fist' || (kind === 'point' && i > 0) ? (shut ? tight : curl) : kind === 'point' ? [[x, 0.086, 0.003], [x, 0.122, 0], [x, 0.168, -0.004]] : open, 0.0104 * B, 0.0084 * B, 0.004)); f.push(S.ell([x, 0.087, 0.0085], [0.0088 * B, 0.0105, 0.0085 * B])); });
    f.push(kind === 'open' ? chain([[0.03, 0.022, -0.004], [0.057, 0.052, -0.014], [0.066, 0.082, -0.024]], 0.0145 * B, 0.0095 * B) : chain([[0.03, 0.022, -0.006], [0.05, 0.05, -0.026], [0.034, 0.074, shut ? -0.05 : -0.056], [0.014, 0.08, shut ? -0.054 : -0.064]], 0.0145 * B, 0.0095 * B));
    const web = S.u(0.0045, ...f); return solid(web, [-0.055, -0.04, -0.09], [0.09, 0.2, 0.03], 0.0052, 0.0009);
  };
  for (const kind of ['fist', 'open', 'point']) { for (const k of sides) F.add(xf(make(kind, empty.includes(k)), handM(F, k)), mat, 'hand' + k, { group: kind + k, noAO: kind !== 'fist', id: k === 'L' ? 201 : 202 }); }
}
export function limb(F, bones, mat, rad, o = {}) { // a loft down one limb; rad(t) gives [side, front] with t from top to bottom
  const { nt = 22, na = 18, from = 0, to = 1, group, uvk = 1, pow } = o, pts = []; const J = bones.map(b => F.b(b)); J.push(F.bones[F.at[bones.at(-1)]].end);
  const sp = t => { const x = t * (J.length - 1), k = clamp(Math.floor(x), 0, J.length - 2); return V.mix(J[k], J[k + 1], x - k); };
  for (let i = 0; i <= 12; i++) pts.push(sp(mix(from, to, i / 12)));
  const dirs = V.norm(V.sub(J.at(-1), J[0]));
  const sec = (t, a) => { const [x, z] = rad(mix(from, to, t), a); return [Math.cos(a) * x, Math.sin(a) * z]; };
  return loft(pts, sec, nt, na, { up: Math.abs(dirs[1]) > 0.5 ? [0, 0, 1] : [0, 1, 0], uv: (u, t) => [u * uvk, t], caps: o.caps ?? true });
}
export const armBones = ['armL', 'foreL'], legBones = ['thighL', 'shinL'];
export function torso(F, mat, rows, o = {}) { // rows: [y above hips joint, half width, half depth, z shift, squareness]
  const s = F.o.h, y0 = F.b('hips')[1], f = spline(rows), P = (u, v) => { const r = f(v), a = u * TAU, c = Math.sin(a), d = Math.cos(a), k = 2 / (r[4] || 2.3); let x = Math.sign(c) * Math.abs(c) ** k * r[1], z = Math.sign(d) * Math.abs(d) ** k * r[2] + r[3]; if (o.shape) [x, z] = o.shape(x, z, r[0], a); return [x * s, y0 + r[0] * s, z * s]; };
  return sheet(P, o.nu || 44, o.nv || 30, { wrapU: true, flip: rows.at(-1)[0] > rows[0][0], thick: o.thick || 0, uv: (u, v) => [u * (o.rep || 1), v] });
}
export const trunk = ['hips', 'spine', 'chest'];

export function boots(F, mat, sole, o = {}) {
  o = { w: 1, len: 1, top: 0.2, flare: 1, heel: 0.018, ...o }; const s = F.o.h, a = F.b('footL'), q = [a[0], 0, a[2]];
  const f0 = S.u(0.05, S.cone([0, 0.05, -0.022], [0.004, 0.036, 0.1 * o.len], 0.04 * o.w, 0.037 * o.w), S.cone([0, 0.05, -0.018], [0, 0.17, 0.0], 0.042 * o.w, 0.047 * o.w));
  const f = S.int(0.012, f0, S.plane([0, -1, 0], -0.012)), m = solid(S.int(0.006, f, S.plane([0, 1, 0], 0.15)), [-0.075, 0, -0.09], [0.075, 0.175, 0.16 * o.len], 0.0115, 0.002);
  F.both(xf(m, M.mul(M.tr(...q), M.sc(s))), mat, ['shinL', 'footL', 'toeL'], { pow: 4 });
  const out = (u, k) => { const t = u * TAU, z = Math.cos(t), x = Math.sin(t); return [x * (0.036 + 0.009 * smooth(-0.6, 0.6, z)) * o.w * k + 0.004, (z * 0.106 * k + 0.038) * (z > 0 ? o.len : 1)]; };
  const sl = sheet((u, v) => { const k = [0.96, 1.05, 1.07, 1.03][Math.round(v * 3)], [x, z] = out(u, k); return [x, [0, 0.004, 0.018, 0.026][Math.round(v * 3)] + (z < -0.01 ? 0 : 0), z]; }, 30, 3, { wrapU: true, flip: true });
  const cap = sheet((u, v) => { const [x, z] = out(u, 0.96 * (1 - v) + 0.001); return [x, 0, z]; }, 30, 1, { wrapU: true });
  F.both(xf(join([sl, cap]), M.mul(M.tr(...q), M.sc(s))), sole, ['footL', 'toeL'], { pow: 4 });
  // shaft: from the ankle to where the boot ends
  if (o.top > 0.2) { const y1 = o.top, r = t => [mix(0.05, o.calf || 0.064, smooth(0, 0.55, t)) * o.w + (o.flare - 1) * 0.05 * smooth(0.75, 1, t), mix(0.053, (o.calf || 0.064) + 0.002, smooth(0, 0.5, t)) * o.w + (o.flare - 1) * 0.05 * smooth(0.75, 1, t)];
    const K = F.b('shinL'), P = (u, v) => { const h = mix(0.115, y1, v), t = clamp((h * s - a[1]) / (K[1] - a[1])), c = V.mix(a, K, t), [x, z] = r(v), an = u * TAU, wr = 0.0022 * Math.sin(v * 24 + Math.sin(an * 2) * 1.4) * (1 - v); return [c[0] + Math.sin(an) * (x + wr) * s, h * s + (o.dip || 0) * Math.cos(an) * smooth(0.8, 1, v) * s, c[2] + (Math.cos(an) * (z + wr) - 0.008 * smooth(0.2, 0.7, v)) * s]; };
    F.both(sheet(P, 26, 22, { wrapU: true, flip: true, thick: 0.006, uv: (u, v) => [u, v] }), o.shaft || mat, ['shinL', 'footL'], { pow: 4 }); }
}

/* cloth that swings: a ring of chains under the hips, and a fan of chains down the back */
export const SK = 8, SKL = 3;
export function skirtBones(F, len, r0 = 0.12, r1 = 0.2, drop = 0.03) {
  const s = F.o.h, y0 = F.b('hips')[1] - drop * s; F.meta.skirt = { n: SK, l: SKL, len: len * s };
  for (let i = 0; i < SK; i++) { const a = i / SK * TAU, p = k => { const r = mix(r0, r1, k / SKL) * s; return [Math.sin(a) * r, y0 - len * s * k / SKL, Math.cos(a) * r * 0.85]; }; for (let j = 0; j < SKL; j++) F.bone(`sk${i}_${j}`, j ? `sk${i}_${j - 1}` : 'hips', p(j), p(j + 1)); F.meta.skirt.tips = (F.meta.skirt.tips || []).concat([p(SKL)]); }
  F.skirt = { y0, len: len * s };
}
export const skirtSkin = F => Object.assign(skirtW(F), { whole: true });
const skirtW = F => p => { const { y0, len } = F.skirt, t = (y0 - p[1]) / len, a = (Math.atan2(p[0], p[2] / 0.85) / TAU + 1) % 1 * SK, i = Math.floor(a), f = smooth(0, 1, a - i), w = {}; if (t <= -0.12) return { hips: 1 }; const x = clamp(t * SKL - 0.35, -1, SKL - 1), j = Math.floor(x), g = x - j;
  const put = (n, v) => { w[n] = (w[n] || 0) + v; }; for (const [k, v] of [[i % SK, 1 - f], [(i + 1) % SK, f]]) { put(j < 0 ? 'hips' : `sk${k}_${j}`, v * (1 - g)); put(`sk${k}_${Math.min(SKL - 1, j + 1)}`, v * g); } return w; };
export function skirt(F, mat, { y1 = 0.02, len, r0 = [0.128, 0.105], r1 = [0.21, 0.19], from = 0, to = 1, folds = 9, deep = 0.02, hem = () => 0, thick = 0.006, nu = 96, nv = 22, sharp = 0, curve = 1, rep = 1, z = 0, off = 0, seed = 0, uvv }) {
  const s = F.o.h, Y = F.b('hips')[1] + y1 * s, full = to - from >= 0.999;
  const P = (u, v) => { const a = mix(from, to, u) * TAU, t = v ** curve, w = Math.sin(a * folds + seed) + 0.45 * Math.sin(a * (folds * 1.73 | 0) + 1.3 + seed), k = deep * v ** 1.2 * (sharp ? Math.sign(w) * Math.abs(w) ** (1 - sharp * 0.5) : w), x = mix(r0[0], r1[0], t) + k + off, d = mix(r0[1], r1[1], t) + k + off; return [Math.sin(a) * x * s, Y - (len + hem(a, u)) * v * s, (Math.cos(a) * d + z) * s]; };
  return sheet(P, nu, nv, { wrapU: full, thick: thick * s, flip: false, uv: (u, v) => [u * rep, uvv ? uvv(v) : v] });
}
export const CP = 4, CPL = 4;
export function capeBones(F, { y = 0.41, len = 0.8, w0 = 0.13, w1 = 0.24, z0 = -0.12, z1 = -0.2, x = 0 }) {
  const s = F.o.h, Y = F.b('hips')[1]; F.cape = { y: Y + y * s, len: len * s, w0: w0 * s, w1: w1 * s, x: x * s }; F.meta.cape = { n: CP, l: CPL };
  for (let i = 0; i < CP; i++) { const u = i / (CP - 1) * 2 - 1, p = k => { const t = k / CPL; return [x * s + u * mix(w0, w1, t) * s, Y + (y - len * t) * s, mix(z0, z1, t) * s * (1 - 0.25 * u * u)]; }; for (let j = 0; j < CPL; j++) F.bone(`cp${i}_${j}`, j ? `cp${i}_${j - 1}` : 'chest', p(j), p(j + 1)); F.meta.cape.tips = (F.meta.cape.tips || []).concat([p(CPL)]); }
}
export const capeSkin = F => p => { const c = F.cape, t = (c.y - p[1]) / c.len, W = mix(c.w0, c.w1, clamp(t)), a = clamp(((p[0] - c.x) / W + 1) / 2) * (CP - 1), i = Math.min(CP - 2, Math.floor(a)), f = a - i, w = {}; if (t < 0.02) return { chest: 1 }; const x = clamp(t * CPL - 0.5, -1, CPL - 1), j = Math.floor(x), g = x - j, put = (n, v) => { w[n] = (w[n] || 0) + v; }; for (const [k, v] of [[i, 1 - f], [i + 1, f]]) { put(j < 0 ? 'chest' : `cp${k}_${j}`, v * (1 - g)); put(`cp${k}_${Math.min(CPL - 1, j + 1)}`, v * g); } return w; };
export function chain(F, id, parent, pts) { pts.slice(0, -1).forEach((p, j) => F.bone(`${id}_${j}`, j ? `${id}_${j - 1}` : parent, p, pts[j + 1])); (F.meta.chains ||= []).push({ id, l: pts.length - 1, tip: pts.at(-1) }); }
export const chainSkin = (F, id, n, parent) => p => { let w = {}, best = 9, bj = 0, bt = 0; for (let j = 0; j < n; j++) { const b = F.bones[F.at[`${id}_${j}`]], ab = V.sub(b.end, b.pos), t = clamp(V.dot(V.sub(p, b.pos), ab) / V.dot(ab, ab)), d = V.len(V.sub(p, V.add(b.pos, V.mul(ab, t)))); if (d < best) { best = d; bj = j; bt = t; } } const x = bj + bt - 0.5, j = Math.floor(x), g = clamp(x - j), nm = k => k < 0 ? parent : `${id}_${Math.min(n - 1, k)}`; w[nm(j)] = 1 - g; w[nm(j + 1)] = (w[nm(j + 1)] || 0) + g; return w; };

/* hair: every lock is a tapered loft with a creased cross-section, laid over the skull and then let go */
export const skull = (F, k = 1) => (az, el) => { const r = [0.083 * (F.o.wide || 1) * k + 0.004, 0.099 * k + 0.004, 0.1 * k + 0.004], c = Math.cos(el); return [Math.sin(az) * c * r[0], 0.118 + Math.sin(el) * r[1], -0.008 + Math.cos(az) * c * r[2]]; };
export function lock(pts, w, th, { nt = 16, na = 10, out, taper = 0.75, crease = 0.35, tip = 0.02, root = 0.6, twist = 0 } = {}) {
  const sp = spline(pts), prf = t => mix(root, 1, smooth(0, 0.25, t)) * (t < 1 - taper ? 1 : Math.max(tip, Math.cos((t - 1 + taper) / taper * Math.PI / 2) ** 0.8));
  const O = out || [0, 0.09, -0.01], path = t => sp(t), up0 = V.norm(V.sub(pts[0], O));
  // keep the flat side facing away from the skull
  const P = [], m = { p: [], n: [], uv: [], i: [] }, W = na + 1;
  for (let j = 0; j <= nt; j++) { const t = j / nt, c = path(t), T = V.norm(V.sub(path(Math.min(1, t + 0.02)), path(Math.max(0, t - 0.02)))); let U = V.norm(V.sub(c, [O[0] * 0.5 + c[0] * 0.0, Math.min(c[1], O[1]), O[2]])); let X = V.norm(V.cross(U, T)); U = V.norm(V.cross(T, X)); const r = twist * t, cr = Math.cos(r), sr = Math.sin(r), X2 = V.add(V.mul(X, cr), V.mul(U, sr)); U = V.add(V.mul(U, cr), V.mul(X, -sr)); X = X2;
    const k = prf(t); for (let i = 0; i <= na; i++) { const a = (i % na) / na * TAU, ca = Math.cos(a), sa = Math.sin(a), x = Math.sign(ca) * Math.abs(ca) ** 0.9 * w * k, y = (sa > 0 ? sa ** (1 + crease) : sa * 0.45) * th * k; m.p.push(V.add(c, V.add(V.mul(X, x), V.mul(U, y)))); m.uv.push([i / na, t]); } }
  for (let j = 0; j < nt; j++) for (let i = 0; i < na; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; m.i.push(a, b, d, a, d, c); }
  normals(m); for (let j = 0; j <= nt; j++) { const a = j * W, b = a + na, n = V.norm(V.add(m.n[a], m.n[b])); m.n[a] = n; m.n[b] = n; }
  return m;
}
// a lock that starts at the crown, follows the skull to elevation el1 at azimuth az, then carries on through `tail` offsets
export function combed(F, az, { from = [Math.PI, 1.15], el1 = 0.2, lift = 1.06, tail = [], w = 0.03, th = 0.016, n = 5, sweep = 0, ...o }) {
  const sk = skull(F, lift), a = sk(...from), b = sk(az, el1), pts = [];
  for (let k = 0; k <= n; k++) { const t = k / n, d = V.sub(V.mix(a, b, t), [0, 0.118, -0.008]), dir = V.norm(d); const q = sk(Math.atan2(dir[0] / 0.083, dir[2] / 0.1), Math.asin(clamp(V.norm([dir[0] / 0.083, dir[1] / 0.099, dir[2] / 0.1])[1], -1, 1))); pts.push(q); }
  let last = pts.at(-1); for (const d of tail) { last = V.add(last, d); pts.push(last); }
  return lock(pts, w, th, o);
}
export function cap(F, lift, keep) { const f = S.ell([0, 0.118, -0.008], [0.083 * lift, 0.099 * lift, 0.1 * lift]); return solid(S.int(0.006, f, keep), [-0.11, -0.02, -0.13], [0.11, 0.24, 0.12], 0.0075, 0.002); }

/* metalwork */
export function plate(P, nu, nv, thick, rim, rimMat) { // a bent plate and the rolled edge round it
  const m = sheet(P, nu, nv, { thick, flip: true, uv: (u, v) => [u, v] }); if (!rim) return [m];
  const pts = [], n = 14; for (let i = 0; i < n; i++) pts.push(P(i / n, 0)); for (let i = 0; i < n; i++) pts.push(P(1, i / n)); for (let i = 0; i < n; i++) pts.push(P(1 - i / n, 1)); for (let i = 0; i <= n; i++) pts.push(P(0, 1 - i / n));
  return [m, tube(pts, rim, 56, 5, { caps: false })];
}
export const ringTube = (pts, r, nt = 40, na = 6) => tube([...pts, pts[0]], r, nt, na, { caps: false });
export { V, M, S, solid, sheet, loft, tube, oval, round, lathe, join, xf, mirror, spline, prof, warp, normals, clamp, mix, smooth, TAU, rng, aim };
export { box } from './kit.mjs';
