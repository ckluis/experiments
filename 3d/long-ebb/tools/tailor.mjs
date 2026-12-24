// Tailoring: the body is one continuous form, and clothes are cut from layers over it, so a sleeve grows out
// of a shoulder, a jacket has an edge you can see the thickness of, and cloth creases where a body bends.
import { V, M, S, solid, sheet, loft, xf, mirror, spline, clamp, mix, smooth, TAU, aim, ringTube } from './body.mjs';

/* value noise, for cloth that is never quite even */
const hh = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const vn = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), q = (u, v, w) => hh(i + u, j + v, k + w); return mix(mix(mix(q(0, 0, 0), q(1, 0, 0), a), mix(q(0, 1, 0), q(1, 1, 0), a), b), mix(mix(q(0, 0, 1), q(1, 0, 1), a), mix(q(0, 1, 1), q(1, 1, 1), a), b), c); };
const g2 = (x, s) => Math.exp(-x * x / (s * s));
// a fold: round on top, tight in the valley
const fold = a => { const c = .5 + .5 * Math.sin(a); return Math.pow(c, .62) - .6; };

/* the torso as a distance: rows are [height, half width, half depth, z shift, squareness] */
export function trunkSDF(F, rows) {
  const s = F.o.h, y0 = F.b('hips')[1], f = spline(rows), N = 160, T = [], a = rows[0][0], b = rows.at(-1)[0];
  { let k = 1; for (let i = 0; i <= N; i++) { const y = mix(a, b, i / N); while (k < 2000 && f(k / 2000)[0] < y) k++; const A = f((k - 1) / 2000), B = f(k / 2000), g = clamp((y - A[0]) / (B[0] - A[0] || 1)); T.push(A.map((v, c) => mix(v, B[c], g))); } }
  const D = T.map((_, i) => { const u = Math.min(N, i + 5), l = Math.max(0, i - 5), h = (u - l) / N * (b - a); return [(T[u][1] - T[l][1]) / h, (T[u][2] - T[l][2]) / h]; });
  return p => { const y = (p[1] - y0) / s, t = clamp((y - a) / (b - a)) * N, i = Math.min(N - 1, Math.floor(t)), g = t - i, A = T[i], B = T[i + 1], rx = mix(A[1], B[1], g), rz = mix(A[2], B[2], g), k = mix(A[4], B[4], g), x = Math.abs(p[0]) / s, z = Math.abs(p[2] / s - mix(A[3], B[3], g)), q = ((x / rx) ** k + (z / rz) ** k) ** (1 / k), l = Math.hypot(x, z), sl = (mix(D[i][0], D[i + 1][0], g) * x + mix(D[i][1], D[i + 1][1], g) * z) / (l + 1e-6), nm = 1 / Math.sqrt(1 + sl * sl), d = q < 1e-4 ? -Math.min(rx, rz) : (l - l / q) * .95 * nm; return Math.max(d, a - y, y - b) * s; };
}
/* one arm, shoulder cap to wrist: radii at t = 0 (shoulder), .25, .5 (elbow), .62, 1 (wrist) */
export function armSDF(F, r, o = {}) {
  const s = F.o.h, a = F.b('armL'), e = F.b('foreL'), w = F.b('handL'), up = V.add(a, [-.012 * s, .002 * s, 0]), m = V.mix(a, e, .48), f = V.mix(e, w, .3), n = F.b('neck'), k = .03 * s;
  const bi = V.add(m, [0, 0, .006 * s]), end = V.mix(e, w, o.to ?? 1);
  const g = S.u(k, S.ell(up, [r[0] * 1.04 * s, r[0] * 1.02 * s, r[0] * 1.0 * s]), S.cone(up, bi, r[0] * .9 * s, r[1] * s), S.cone(bi, e, r[1] * s, r[2] * s), S.cone(e, f, r[2] * s, r[3] * s), S.cone(f, end, r[3] * s, r[4] * s));
  const tr = o.trap === 0 ? null : S.cone([.026 * s, n[1] - .004 * s, -.018 * s], V.add(a, [-.02 * s, .014 * s, -.006 * s]), (o.trap || .03) * s, .034 * s);
  const h = tr ? S.u(.05 * s, g, tr) : g; return p => h([Math.abs(p[0]), p[1], p[2]]);
}
/* where cloth creases: inside the elbow, out of the armpit, round the waist, and a slow unevenness everywhere */
export function creases(F, o = {}) {
  o = { elbow: 1, pit: 1, waist: 1, all: 1, wy: .06, seed: 0, ...o }; const s = F.o.h, a = F.b('armL'), e = F.b('foreL'), w = F.b('handL'), A = F.arm, y0 = F.b('hips')[1], P = V.add(a, [-.055 * s, -.07 * s, 0]);
  return p0 => { const sg = p0[0] < 0 ? 7.3 : 0, p = [Math.abs(p0[0]), p0[1], p0[2]], q = V.mul(p, 1 / s), n = vn(q[0] * 9 + sg + o.seed, q[1] * 9, q[2] * 9 + 3), n2 = vn(q[0] * 23 + sg, q[1] * 23 + o.seed, q[2] * 23); let h = (n - .5) * .0055 * o.all + (n2 - .5) * .0016 * o.all;
    const al = V.dot(V.sub(p, e), A) / s, R = V.sub(V.sub(p, e), V.mul(A, al * s)), arm = V.dot(V.sub(p, a), A) / s; 
    if (o.elbow && arm > .02) { const th = Math.atan2(R[2], R[0] + R[1]), in1 = .55 + .45 * Math.cos(th - .9); h += o.elbow * g2(al, .085) * in1 * .0062 * fold(al * 150 + 2.4 * Math.sin(th + sg) + n * 7); h += o.elbow * g2(al - .16, .1) * .0032 * fold(al * 118 + 1.7 * Math.sin(th * 1 + 1 + sg) + n * 5); h += o.elbow * g2(al + .17, .07) * .0028 * fold(al * 95 + 2 * Math.sin(th + 2) + n * 6); }
    if (o.pit) { const d = V.sub(p, P), l = V.len(d) / s, an = Math.atan2(d[1], d[0]); h += o.pit * smooth(.02, .05, l) * g2(l, .125) * .0062 * fold(an * 8.5 + n * 5 + (p[2] > 0 ? 0 : 2) + l * 9); }
    if (o.waist) { const y = (p[1] - y0) / s - o.wy, az = Math.atan2(p0[0], p[2]); h += o.waist * g2(y, .075) * .0052 * fold(az * 13 + 3.2 * n * 2 + sg) + o.waist * g2(y + .0, .05) * .003 * fold(y * 170 + 2 * Math.sin(az * 2.0) + n * 5); }
    return h * s; };
}
/* weights that follow the form: which limb a point belongs to is decided by which shape it lies on */
export function suitSkin(F, trunk, arm) {
  const s = F.o.h, a = F.b('armL'), e = F.b('foreL'), w = F.b('handL'), A = F.arm, y = n => F.b(n)[1], ys = y('spine'), yc = y('chest'), yn = y('neck');
  const f = p => { const k = p[0] < 0 ? 'R' : 'L', q = [Math.abs(p[0]), p[1], p[2]], al = V.dot(V.sub(q, a), A) / s, on = smooth(-.035, .035, (trunk(q) - arm(q)) / s) * smooth(-.075, .05, al), W = {}, body = 1 - on, put = (n, v) => { if (v > .002) W[n] = (W[n] || 0) + v; };
    const c1 = smooth(ys - .05 * s, ys + .05 * s, p[1]), c2 = smooth(yc - .07 * s, yc + .06 * s, p[1]), cn = smooth(yn - .0 * s, yn + .05 * s, p[1]) * (1 - smooth(.05, .1, q[0] / s)), cl = smooth(.05, .13, q[0] / s) * smooth(yc + .08 * s, yc + .17 * s, p[1]) * .6;
    put('hips', body * (1 - c1)); put('spine', body * c1 * (1 - c2)); put('chest', body * c1 * c2 * (1 - cn) * (1 - cl)); put('clav' + k, body * c1 * c2 * (1 - cn) * cl); put('neck', body * c2 * cn);
    const ea = V.dot(V.sub(q, e), A) / s, fo = smooth(-.038, .038, ea), cap = 1 - smooth(-.01, .07, al); put('clav' + k, on * (1 - fo) * cap * .45); put('arm' + k, on * (1 - fo) * (1 - cap * .45)); put('fore' + k, on * fo); return W; };
  f.whole = true; return f;
}
/* a full suit: returns the plain form, the creased form and their weights */
export function suit(F, rows, r, o = {}) {
  const s = F.o.h, t0 = trunkSDF(F, rows), tr = o.trunk ? o.trunk(t0) : t0, ar = armSDF(F, r, o), base = S.u((o.k || .055) * s, tr, ar), cr = creases(F, o), form = p => base(p) - cr(p), w = F.b('handL'), y0 = F.b('hips')[1];
  const X = Math.max(w[0], .3 * s) + .09 * s;
  return { trunk: tr, arm: ar, base, form, skin: suitSkin(F, tr, ar), box: [[-X, y0 - .14 * s, -.24 * s], [X, y0 + .56 * s, .26 * s]], at: (y, a, o = 0) => cast(tr, [0, y0 + y * s, 0], [Math.sin(a), 0, Math.cos(a)], o * s), along: p => V.dot(V.sub([Math.abs(p[0]), p[1], p[2]], F.b('armL')), F.arm) / V.len(V.sub(w, F.b('armL'))), y: p => (p[1] - y0) / s };
}
// cut a layer: f lifted by `off`, kept where `keep` is negative
export function layer(F, mat, U, { off = 0, keep, form = U.form, h = .0068, k = .003, box = U.box, uv, skin = U.skin, ...o } = {}) {
  const s = F.o.h, L = typeof off === 'function' ? off : () => off; let f = p => form(p) - L(p) * s; if (keep) f = S.int(k * s, f, p => keep(p) * s); const m = solid(f, ...box, h * s, .0011); if (uv) m.uv = m.p.map(uv); F.add(m, mat, skin, o); return m;
}
export const only = (...f) => p => Math.max(...f.map(g => g(p)));
export const any = (...f) => p => Math.min(...f.map(g => g(p)));
export const below = (F, y) => p => (p[1] - F.b('hips')[1]) / F.o.h - (typeof y === 'function' ? y(p) : y);  // keep what is under y
export const above = (F, y) => p => -below(F, y)(p);
export const armhole = (U, F, t = .0) => p => { const q = [Math.abs(p[0]), p[1], p[2]]; return Math.max((U.trunk(q) - U.arm(q)) / F.o.h - t, -9) * .7; };  // stops a waistcoat at the shoulder seam
export const armTo = (U, t) => p => (U.along(p) - t) * .5 * smooth(-.03, .03, 1) ;
// distance over the shoulders from the collar, for capelets and mantles
export function mantle(F, mat, U, { off = .016, flare = .05, len = .2, hem = () => 0, top = .455, pleat = 9, deep = .006, side = 0, front = 0, hole = .062, h = .0062, uv, ...o }) {
  const s = F.o.h, c = [0, F.b('hips')[1] + (top + .0) * s, -.01 * s], az = p => Math.atan2(p[0], p[2] - c[2]);
  const R = p => { const d = V.mul(V.sub(p, c), 1 / s); return Math.hypot(d[0] * .86, d[1] * 1.02, d[2] * 1.0); }, L = p => { const a = az(p); return len + side * Math.sin(a) ** 2 + front * Math.max(0, Math.cos(a)) + hem(a); }, t = p => clamp(R(p) / L(p));
  const g = p => U.base(p) - (off + flare * t(p) ** 2 * .5 + deep * t(p) * fold(az(p) * pleat * 2 + 2.2 * Math.sin(az(p) * 3))) * s, keep = p => Math.max(R(p) - L(p), hole - R(p)), shell = p => { const d = g(p); return Math.max(d, -(d + (.0105 + .06 * smooth(.62, .4, t(p))) * s)); };
  const m = solid(S.int(.004 * s, shell, p => keep(p) * s), [U.box[0][0], c[1] - (len + .16) * s, -.36 * s], [U.box[1][0], c[1] + .1 * s, .34 * s], h * s, .0011); m.uv = m.p.map(p => [az(p) / TAU * (o.rep || 22), clamp(R(p) / L(p))]); F.add(m, mat, U.skin, o); m.form = g; return m;
}
// the edge where a plate has been cut away round the arm
export function armRim(F, plate, U, off, n = 30) { const s = F.o.h, a = F.b('armL'), A = F.arm, X = V.norm(V.cross(A, [0, 0, 1])), Z = V.norm(V.cross(X, A)), g = p => U.arm(p) - off * s, out = []; for (let i = 0; i < n; i++) { const th = i / n * TAU, d = V.add(V.mul(X, Math.cos(th)), V.mul(Z, Math.sin(th))); const at = t => cast(g, V.add(a, V.mul(A, t * s)), d); let lo = -.09, hi = .1; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; plate(at(m)) < 0 ? lo = m : hi = m; } out.push(at(lo)); } return out; }
/* trousers: pelvis and both legs as one form, with creases at the hip, behind the knee and where they meet the boot */
export function trousers(F, mat, { hip = [.128, .108], r = [.088, .07, .054, .056, .038], fold: fo = 1, to = .06, bag = 0, h = .0075, k = .03, o = {} } = {}) {
  const s = F.o.h, th = F.b('thighL'), kn = F.b('shinL'), an = F.b('footL'), y0 = F.b('hips')[1], P = (a, b, t, dz = 0, dx = 0) => V.add(V.mix(a, b, t), [dx * s, 0, dz * s]);
  const leg = S.u(k * s, S.cone(P(th, kn, -.02, -.008), P(th, kn, .42, .008), r[0] * s, r[1] * s), S.cone(P(th, kn, .42, .008), P(kn, an, 0, .003), r[1] * s, r[2] * s), S.cone(P(kn, an, 0, .003), P(kn, an, .3, -.013), r[2] * s, r[3] * s), S.cone(P(kn, an, .3, -.013), P(kn, an, .92, -.002), r[3] * s, r[4] * s));
  const seat = S.u(.05 * s, S.ell([0, y0 - .03 * s, -.004 * s], [hip[0] * s, .095 * s, hip[1] * s]), S.ell([.052 * s, y0 - .06 * s, -.05 * s], [.062 * s, .07 * s, .062 * s])), all = S.u(.035 * s, seat, leg);
  const f = p0 => { const p = [Math.abs(p0[0]), p0[1], p0[2]], sg = p0[0] < 0 ? 4.7 : 0, q = V.mul(p, 1 / s), n = vn(q[0] * 11 + sg, q[1] * 9, q[2] * 11), an2 = Math.atan2(p[2] - kn[2], p[0] - kn[0]), dk = (p[1] - kn[1]) / s, dh = (p[1] - th[1]) / s, da = (p[1] - an[1]) / s; let g = (n - .5) * .006; g += g2(dk, .07) * (.35 + .65 * Math.max(0, -Math.sin(an2))) * .005 * fold(dk * 150 + 2.1 * Math.sin(an2 + sg) + n * 6); g += g2(dh + .02, .06) * .0055 * fold(dh * 95 + (p[0] / s) * 60 + n * 5); g += smooth(.36, .16, da) * (.004 + bag) * fold(da * 88 + 2 * Math.sin(an2 + sg) + n * 6); return all(p) - (g * fo + bag * smooth(.42, .3, da)) * s; };
  const m = solid(S.int(.004, f, S.plane([0, -1, 0], -(an[1] + to * s))), [-.24 * s, an[1], -.19 * s], [.24 * s, y0 + .075 * s, .17 * s], h * s, .0012), W = p => { const k2 = p[0] < 0 ? 'R' : 'L', x = Math.abs(p[0]) / s, up = smooth(th[1] - .07 * s, th[1] + .06 * s, p[1] + .25 * (.06 - x) * s), sh = smooth(kn[1] + .045 * s, kn[1] - .045 * s, p[1]); const w = {}, o2 = k2 === 'L' ? 'R' : 'L', mid = .5 * smooth(.02, 0, x); w.hips = up; w['thigh' + k2] = (1 - up) * (1 - sh) * (1 - mid); w['thigh' + o2] = (1 - up) * (1 - sh) * mid; w['shin' + k2] = (1 - up) * sh; return w; }; W.whole = true;
  F.add(m, mat, W, o); return { form: f, skin: W };
}
/* a boot on a proper last: heel, arch, ball and toe, a welted sole with a heel block, and a shaft that slumps at the ankle */
export function boot(F, mat, sole, o = {}) {
  o = { w: 1, len: 1, top: .3, calf: .058, cuff: 0, slump: 1, heel: .02, toe: 1, tongue: 0, ...o }; const s = F.o.h, a = F.b('footL'), K = F.b('shinL'), W = o.w, L = o.len, x0 = a[0] / s, B = M.mul(M.tr(a[0], 0, a[2]), M.sc(s)), ay = a[1] / s, lo = .012 + o.heel * .5;
  const kx = (K[0] - a[0]) / s, kz = (K[2] - a[2]) / s, ky = K[1] / s, ax = y => { const t = clamp((y - ay) / (ky - ay)); return [kx * t, kz * t - .01 * smooth(0, .4, t) * smooth(1, .5, t)]; };
  const foot = S.u(.034, S.ell([0, .045, -.024], [.034 * W, .042, .038]), S.cone([0, .062, -.004], [.003, .036, .062 * L], .037 * W, .031 * W), S.ell([.004, .031, .072 * L], [.0415 * W, .026, .042 * L]), S.ell([.002, .028, .108 * L], [.033 * W * o.toe, .0215 * o.toe, .034 * L]));
  const top = o.top, [tx, tz] = ax(top), [mx, mz] = ax(mix(ay, top, .55)), shaft = S.u(.03, S.cone([0, .05, -.012], [0, .125, -.008], .038 * W, .041 * W), S.cone([0, .125, -.008], [mx, mix(ay, top, .55), mz], .041 * W, o.calf * .97 * W), S.cone([mx, mix(ay, top, .55), mz], [tx, top + .03, tz], o.calf * .97 * W, o.calf * W));
  const last = p => foot(p[1] < .037 ? [p[0], .037 + (p[1] - .037) * .12, p[2]] : p), rise = z => o.heel * smooth(.045 * L, -.005, z) + .006 * smooth(.09 * L, .15 * L, z), all = S.int(.006, S.u(.03, last, shaft), p => rise(p[2]) + .013 - p[1]), sk = ['shinL', 'footL', 'toeL'], wt = p => { const y = p[1] / s, z = (p[2] - a[2]) / s, f = smooth(ay + .055, ay - .012, y), t = f * smooth(.045 * L, .085 * L, z); return { shinL: 1 - f, footL: f - t, toeL: t }; };
  const crease = p => { const n = vn(p[0] * 30 + 2, p[1] * 24, p[2] * 30), th = Math.atan2(p[2], p[0]), dy = p[1] - .115; return o.slump * (.0055 * g2(dy, .048) * fold(p[1] * 165 + 1.9 * Math.sin(th) + n * 5) + .0028 * smooth(.14, .24, p[1]) * smooth(top + .01, top - .06, p[1]) * fold(p[1] * 80 + 2.2 * Math.sin(th + 1) + n * 6) + .003 * g2(p[2] - .052 * L, .016) * smooth(.03, .06, p[1]) * fold(p[2] * 330 + n * 3)) + (n - .5) * .0025; };
  const f = p => all(p) - crease(p), cut = S.int(.003, S.int(.004, f, p => -1), S.plane([0, 1, 0], top)); F.both(xf(solid(cut, [-.1, 0, -.11], [.1, top + .02, .16 * L], .0072, .0014), B), mat, wt);
  if (o.cuff) { const g = S.int(.005, S.int(.005, S.off(f, .009), S.plane([0, 1, 0], top + .008)), S.plane([0, -1, 0], -(top - o.cuff))); F.both(xf(solid(g, [-.11, top - o.cuff - .02, -.11], [.11, top + .03, .12], .0068, .0014), B), o.cuffMat || mat, 'shinL'); }
  // toe cap and heel counter: a second layer of leather with a stitched edge
  if (o.cap !== 0) { const g = S.int(.003, S.int(.003, S.off(f, .0032), S.plane([0, -.25, -1], -(.098 * L))), S.plane([0, -1, 0], -(lo + .003))); F.both(xf(solid(g, [-.08, 0, .05], [.08, .09, .17 * L], .0062, .0014), B), o.capMat || sole, 'toeL'); const c = S.int(.003, S.int(.003, S.off(f, .003), p => p[2] + .03 - .35 * (p[1] - .05)), S.int(.004, S.plane([0, 1, 0], .098), S.plane([0, -1, 0], -(lo + .003)))); F.both(xf(solid(c, [-.07, 0, -.1], [.07, .12, .02], .0062, .0014), B), o.capMat || sole, 'footL'); }
  // the sole: an outline of the foot, lifted at the arch, on a heel block
  const plan = p => foot([p[0], .037, p[2]]) - .0062, arch = p => .0 + o.heel * smooth(.045 * L, -.005, p[2]) + .006 * smooth(.09 * L, .15 * L, p[2]);
  const so = S.int(.0025, p => plan(p), p => Math.abs(p[1] - arch(p) - .0075) - .0082); F.both(xf(solid(so, [-.075, -.004, -.09], [.075, .06, .17 * L], .0056, .0014), B), sole, p => { const z = (p[2] - a[2]) / s, t = smooth(.045 * L, .085 * L, z); return { footL: 1 - t, toeL: t }; });
  if (o.heel > .008) { const hb = S.int(.0025, S.int(.003, S.off(plan, -.003), p => p[2] + .012), p => Math.abs(p[1] - o.heel * .5) - o.heel * .5 - .002); F.both(xf(solid(hb, [-.06, -.006, -.09], [.06, .05, .01], .0056, .0014), B), sole, 'footL'); }
  return { at: (y, off = 0, n = 28) => { const [cx, cz] = ax(y), out = []; for (let i = 0; i < n; i++) { const th = i / n * TAU, d = [Math.sin(th), 0, Math.cos(th)]; let r = .02; for (let k = 0; k < 40; k++) { const v = f([cx + d[0] * r, y, cz + d[2] * r]); if (v > -.0002) break; r -= v * .9; } out.push(M.pt(B, [cx + d[0] * (r + off), y, cz + d[2] * (r + off)])); } return out; }, form: f, B };
}
// find the skin of a form along a ray, to lay straps, buttons and trim on it
export const cast = (f, from, dir, off = 0) => { dir = V.norm(dir); let t = 0; for (let k = 0; k < 90; k++) { const v = f(V.add(from, V.mul(dir, t))); if (v > -.0002) break; t -= v * .85; } return V.add(from, V.mul(dir, t + off)); };
export const ringOn = (F, f, y, off = 0, n = 40, z = 0) => { const Y = F.b('hips')[1] + (typeof y === 'function' ? 0 : y) * F.o.h; return Array.from({ length: n }, (_, i) => { const a = i / n * TAU, yy = typeof y === 'function' ? F.b('hips')[1] + y(a) * F.o.h : Y; return cast(f, [0, yy, z], [Math.sin(a), 0, Math.cos(a)], off * F.o.h); }); };
// a strap laid on a form: way(u) gives [height, angle]
export function band(F, mat, f, way, w, skin, { th = .006, off = .001, n = 44, wrap = false, uvn = 20, ...o } = {}) { const s = F.o.h, y0 = F.b('hips')[1]; const P = (u, v) => { const [y, a] = way(u), e = .001, [ya, aa] = way(Math.min(1, u + e)), dy = ya - y, da = (aa - a) * .14, l = Math.hypot(dy, da) || 1, k = (v - .5) * w, yy = y + k * da / l, an = a - k * dy / l / .14; return cast(f, [0, y0 + yy * s, 0], [Math.sin(an), 0, Math.cos(an)], (off + th + .0015 * Math.sin(v * Math.PI)) * s); }; const m = sheet(P, n, 4, { wrapU: wrap, flip: true, thick: th * s, uv: (u, v) => [u * uvn, v] }); F.add(m, mat, skin, o); return m; }
