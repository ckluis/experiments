// Sculpting kit: signed-distance solids, lofted cloth and hair, skin weights and baked occlusion.
// Everything is in metres, Y up, the figure faces +Z, so its right hand is at -X.
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- signed distances ---------- */
export const S = {
  sphere: (c, r) => p => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r,
  ell: (c, r) => p => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k = Math.hypot(x, y, z), k1 = Math.hypot(x / r[0], y / r[1], z / r[2]); return k < 1e-6 ? -Math.min(...r) : k * (k - 1) / k1; },
  // a capsule whose radius changes from a to b
  cone: (a, b, ra, rb) => { const ab = V.sub(b, a), l2 = V.dot(ab, ab); return p => { const pa = V.sub(p, a), t = clamp(V.dot(pa, ab) / l2); return Math.hypot(pa[0] - ab[0] * t, pa[1] - ab[1] * t, pa[2] - ab[2] * t) - mix(ra, rb, t); }; },
  box: (c, h, r = 0) => p => { const x = Math.abs(p[0] - c[0]) - h[0] + r, y = Math.abs(p[1] - c[1]) - h[1] + r, z = Math.abs(p[2] - c[2]) - h[2] + r; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r; },
  plane: (n, d) => { n = V.norm(n); return p => V.dot(p, n) - d; },
  u: (k, ...f) => p => { let d = f[0](p); for (let i = 1; i < f.length; i++) { const e = f[i](p), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } return d; },
  sub: (k, a, b) => p => { const d = a(p), e = -b(p), h = Math.max(k - Math.abs(d - e), 0) / k; return Math.max(d, e) + h * h * k * 0.25; },
  int: (k, a, b) => p => { const d = a(p), e = b(p), h = Math.max(k - Math.abs(d - e), 0) / k; return Math.max(d, e) + h * h * k * 0.25; },
  off: (f, r) => p => f(p) - r,
  disp: (f, g) => p => f(p) - g(p),
  mir: f => p => f([Math.abs(p[0]), p[1], p[2]]),
  xf: (f, m) => { const i = M.inv(m), s = M.scale(m); return p => f(M.pt(i, p)) * s; },
};

/* ---------- matrices (3x4, column vectors) ---------- */
export const M = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
  pt: (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]],
  dir: (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[4] * p[0] + m[5] * p[1] + m[6] * p[2], m[8] * p[0] + m[9] * p[1] + m[10] * p[2]],
  mul: (a, b) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0)); return o; },
  basis: (x, y, z, o = [0, 0, 0]) => [x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2]],
  tr: (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z],
  sc: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0],
  rx: a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; },
  ry: a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; },
  rz: a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; },
  chain: (...m) => m.reduce((a, b) => M.mul(a, b)),
  det: m => m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]),
  scale: m => Math.cbrt(Math.abs(M.det(m))),
  inv: m => { const d = 1 / M.det(m), a = [(m[5] * m[10] - m[6] * m[9]) * d, (m[2] * m[9] - m[1] * m[10]) * d, (m[1] * m[6] - m[2] * m[5]) * d, 0, (m[6] * m[8] - m[4] * m[10]) * d, (m[0] * m[10] - m[2] * m[8]) * d, (m[2] * m[4] - m[0] * m[6]) * d, 0, (m[4] * m[9] - m[5] * m[8]) * d, (m[1] * m[8] - m[0] * m[9]) * d, (m[0] * m[5] - m[1] * m[4]) * d, 0], t = M.dir(a, [m[3], m[7], m[11]]); a[3] = -t[0]; a[7] = -t[1]; a[11] = -t[2]; return a; },
};

/* ---------- meshes: { p:[[x,y,z]], n:[[...]], uv:[[u,v]], i:[a,b,c,...] } ---------- */
const grad = (f, p, e = 0.0006) => V.norm([f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])]);
export function solid(f, lo, hi, h, ne, keep) { return thin(march(f, lo, hi, h, ne), keep ?? h * 0.028); }
function march(f, lo, hi, h, ne) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, g = new Float32Array(nx * ny * nz), at = (x, y, z) => x + nx * (y + ny * z);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) g[at(x, y, z)] = f([lo[0] + x * h, lo[1] + y * h, lo[2] + z * h]);
  const m = { p: [], n: [], uv: [], i: [] }, id = new Int32Array(nx * ny * nz).fill(-1);
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const c = []; let s = 0; for (let k = 0; k < 8; k++) { const v = g[at(x + (k & 1), y + ((k >> 1) & 1), z + (k >> 2))]; c.push(v); if (v < 0) s |= 1 << k; }
    if (s === 0 || s === 255) continue;
    let q = [0, 0, 0], cnt = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); q[0] += mix(a & 1, b & 1, t); q[1] += mix((a >> 1) & 1, (b >> 1) & 1, t); q[2] += mix(a >> 2, b >> 2, t); cnt++; }
    const mean = [lo[0] + (x + q[0] / cnt) * h, lo[1] + (y + q[1] / cnt) * h, lo[2] + (z + q[2] / cnt) * h]; q = mean; let nn = null;
    // does the surface turn sharply inside this cell? then sit exactly on the corner it makes
    const cr = []; for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]), w = [lo[0] + (x + mix(a & 1, b & 1, t)) * h, lo[1] + (y + mix((a >> 1) & 1, (b >> 1) & 1, t)) * h, lo[2] + (z + mix(a >> 2, b >> 2, t)) * h]; cr.push([w, grad(f, w, 0.0003)]); }
    let turn = 1; for (let i = 0; i < cr.length; i++) for (let j = i + 1; j < cr.length; j++) turn = Math.min(turn, V.dot(cr[i][1], cr[j][1]));
    if (turn < 0.72) { let A = [0, 0, 0, 0, 0, 0], B = [0, 0, 0]; const reg = 0.06; for (const [w, n] of cr) { const d = V.dot(V.sub(w, mean), n) - f(w); A[0] += n[0] * n[0]; A[1] += n[0] * n[1]; A[2] += n[0] * n[2]; A[3] += n[1] * n[1]; A[4] += n[1] * n[2]; A[5] += n[2] * n[2]; for (let k = 0; k < 3; k++) B[k] += n[k] * d; } A[0] += reg; A[3] += reg; A[5] += reg;
      const [a, b, cc, d, e, g2] = A, C0 = d * g2 - e * e, C1 = cc * e - b * g2, C2 = b * e - cc * d, det = a * C0 + b * C1 + cc * C2, o = [(C0 * B[0] + C1 * B[1] + C2 * B[2]) / det, (C1 * B[0] + (a * g2 - cc * cc) * B[1] + (b * cc - a * e) * B[2]) / det, (C2 * B[0] + (b * cc - a * e) * B[1] + (a * d - b * b) * B[2]) / det], l = V.len(o), lim = h * 0.95; q = V.add(mean, l > lim ? V.mul(o, lim / l) : o); nn = V.norm(cr.reduce((s, r) => V.add(s, r[1]), [0, 0, 0])); }
    else for (let k = 0; k < 2; k++) { const n = grad(f, q), d = f(q), e = h * 0.12, sl = Math.max(0.6, (f(V.add(q, V.mul(n, e))) - f(V.sub(q, V.mul(n, e)))) / (2 * e)); q = V.sub(q, V.mul(n, clamp(d / sl, -h * 0.5, h * 0.5) * 0.9)); }
    id[at(x, y, z)] = m.p.length; m.p.push(q); m.n.push(nn && V.len(nn) > 0.5 ? nn : grad(f, q, ne)); m.uv.push([q[0], q[1]]);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) m.i.push(a, c, b, a, d, c); else m.i.push(a, b, c, a, c, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const s = g[at(x, y, z)] < 0;
    if (s !== (g[at(x + 1, y, z)] < 0)) quad(id[at(x, y - 1, z - 1)], id[at(x, y, z - 1)], id[at(x, y, z)], id[at(x, y - 1, z)], !s);
    if (s !== (g[at(x, y + 1, z)] < 0)) quad(id[at(x - 1, y, z - 1)], id[at(x, y, z - 1)], id[at(x, y, z)], id[at(x - 1, y, z)], s);
    if (s !== (g[at(x, y, z + 1)] < 0)) quad(id[at(x - 1, y - 1, z)], id[at(x, y - 1, z)], id[at(x, y, z)], id[at(x - 1, y, z)], !s);
  }
  return m;
}
// drop the vertices that flat and gently curved places do not need; err is how far (in metres) the surface may move
export function thin(m, err) {
  if (!err || m.i.length < 600) return m; const n = m.p.length, P = m.p.map(p => p.slice()), N = m.n.map(p => p.slice()), T = m.uv.map(p => p.slice()), Q = new Float64Array(n * 10); let I = m.i.slice();
  for (let k = 0; k < I.length; k += 3) { const a = P[I[k]], nr = V.cross(V.sub(P[I[k + 1]], a), V.sub(P[I[k + 2]], a)), l = V.len(nr); if (l < 1e-12) continue; const [x, y, z] = V.mul(nr, 1 / l), d = -(x * a[0] + y * a[1] + z * a[2]), q = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d]; for (let c = 0; c < 3; c++) for (let j = 0; j < 10; j++) Q[I[k + c] * 10 + j] += q[j]; }
  const cost = (a, b, p) => { const q = j => Q[a * 10 + j] + Q[b * 10 + j], [x, y, z] = p; return q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9); };
  for (let pass = 0; pass < 9; pass++) {
    const at = Array.from({ length: n }, () => []); for (let k = 0; k < I.length; k += 3) for (let c = 0; c < 3; c++) at[I[k + c]].push(k);
    const lim = (err * (0.35 + 0.65 * pass / 8)) ** 2 * 6, hot = new Uint8Array(n), dead = new Uint8Array(I.length / 3); let cut = 0;
    const edges = new Map(); for (let k = 0; k < I.length; k += 3) for (let c = 0; c < 3; c++) { const a = I[k + c], b = I[k + (c + 1) % 3], e = a < b ? a * n + b : b * n + a; edges.set(e, (edges.get(e) || 0) + 1); }
    const rim = new Uint8Array(n); for (const [e, c] of edges) if (c !== 2) { rim[Math.floor(e / n)] = 1; rim[e % n] = 1; }
    for (const e of edges.keys()) { const a = Math.floor(e / n), b = e % n; if (hot[a] || hot[b] || rim[a] || rim[b]) continue; if (V.dot(N[a], N[b]) < 0.955) continue; const L2 = V.dot(V.sub(P[a], P[b]), V.sub(P[a], P[b])); if (L2 > 0.0011) continue;
      const mid = V.mix(P[a], P[b], 0.5), o = [mid, P[a], P[b]].map(p => [cost(a, b, p), p]).sort((x, y) => x[0] - y[0])[0]; if (o[0] > lim) continue; const v = o[1];
      const ra = new Set(); for (const k of at[a]) for (let c = 0; c < 3; c++) ra.add(I[k + c]); let common = 0; const seen = new Set(); for (const k of at[b]) for (let c = 0; c < 3; c++) { const w = I[k + c]; if (w !== a && w !== b && !seen.has(w)) { seen.add(w); if (ra.has(w)) common++; } } if (common !== 2) continue;
      let bad = false; for (const [w, r] of [[a, b], [b, a]]) { for (const k of at[w]) { const t = [I[k], I[k + 1], I[k + 2]]; if (t.includes(r)) continue; const o1 = t.map(j => P[j]), o2 = t.map(j => j === w ? v : P[j]), n1 = V.cross(V.sub(o1[1], o1[0]), V.sub(o1[2], o1[0])), n2 = V.cross(V.sub(o2[1], o2[0]), V.sub(o2[2], o2[0])), l1 = V.len(n1), l2 = V.len(n2); const lg = Math.max(V.len(V.sub(o2[1], o2[0])), V.len(V.sub(o2[2], o2[1])), V.len(V.sub(o2[0], o2[2]))); if (l2 < 1e-10 || V.dot(n1, n2) < 0.86 * l1 * l2 || l2 < 0.11 * lg * lg) { bad = true; break; } } if (bad) break; } if (bad) continue;
      P[a] = v; N[a] = V.norm(V.add(N[a], N[b])); T[a] = [(T[a][0] + T[b][0]) / 2, (T[a][1] + T[b][1]) / 2]; for (let j = 0; j < 10; j++) Q[a * 10 + j] += Q[b * 10 + j];
      for (const k of at[b]) { if (I[k] === a || I[k + 1] === a || I[k + 2] === a) dead[k / 3] = 1; else for (let c = 0; c < 3; c++) if (I[k + c] === b) I[k + c] = a; } for (const w of ra) hot[w] = 1; for (const w of seen) hot[w] = 1; hot[a] = hot[b] = 1; cut++; }
    const J = []; for (let k = 0; k < I.length; k += 3) if (!dead[k / 3]) J.push(I[k], I[k + 1], I[k + 2]); I = J; if (cut < n * 0.004) break;
  }
  const map = new Int32Array(n).fill(-1), o = { p: [], n: [], uv: [], i: [] }; for (const i of I) { if (map[i] < 0) { map[i] = o.p.length; o.p.push(P[i]); o.n.push(N[i]); o.uv.push(T[i]); } o.i.push(map[i]); } return o;
}
export function normals(m) {
  m.n = m.p.map(() => [0, 0, 0]);
  for (let k = 0; k < m.i.length; k += 3) { const [a, b, c] = [m.i[k], m.i[k + 1], m.i[k + 2]], n = V.cross(V.sub(m.p[b], m.p[a]), V.sub(m.p[c], m.p[a])); for (const v of [a, b, c]) m.n[v] = V.add(m.n[v], n); }
  m.n = m.n.map(V.norm); return m;
}
// a grid surface P(u,v); wrapU joins the seam. thick > 0 gives it an inside face and a closed rim
export function sheet(P, nu, nv, { wrapU = false, thick = 0, uv = (u, v) => [u, v], flip = false, rim = 0 } = {}) {
  const m = { p: [], n: [], uv: [], i: [] }, W = nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { m.p.push(P(i / nu, j / nv)); m.uv.push(uv(i / nu, j / nv)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (flip) m.i.push(a, b, d, a, d, c); else m.i.push(a, d, b, a, c, d); }
  normals(m);
  if (wrapU) for (let j = 0; j <= nv; j++) { const a = j * W, b = a + nu, n = V.norm(V.add(m.n[a], m.n[b])); m.n[a] = n; m.n[b] = n; }
  if (!thick) return m;
  const N = m.p.length, q = m.p.slice(), nn = m.n.slice(), t0 = m.i.slice(), th = typeof thick === 'function' ? thick : () => thick;
  for (let k = 0; k < N; k++) { const j = Math.floor(k / W), i = k % W; m.p.push(V.sub(q[k], V.mul(nn[k], th(i / nu, j / nv)))); m.n.push(V.mul(nn[k], -1)); m.uv.push(m.uv[k]); }
  for (let k = 0; k < t0.length; k += 3) m.i.push(t0[k] + N, t0[k + 2] + N, t0[k + 1] + N);
  const edge = (ks, out) => { for (let k = 0; k + 1 < ks.length; k++) { const [a, b] = [ks[k], ks[k + 1]], s = m.p.length, e = V.norm(V.cross(V.sub(q[b], q[a]), nn[a])), n = out ? e : V.mul(e, -1); for (const v of [a, b, a + N, b + N]) { m.p.push(m.p[v]); m.n.push(n); m.uv.push(m.uv[v]); } const t = V.dot(V.cross(V.sub(m.p[s + 1], m.p[s]), V.sub(m.p[s + 2], m.p[s])), n) > 0; if (t) m.i.push(s, s + 1, s + 2, s + 1, s + 3, s + 2); else m.i.push(s, s + 2, s + 1, s + 1, s + 2, s + 3); } };
  const row = j => Array.from({ length: W }, (_, i) => j * W + i), col = i => Array.from({ length: nv + 1 }, (_, j) => j * W + i);
  const sgn = (ks, inward) => { const a = ks[ks.length >> 1], b = ks[(ks.length >> 1) + 1] ?? ks[0], e = V.cross(V.sub(q[b], q[a]), nn[a]); return V.dot(e, V.sub(q[a], q[inward])) > 0; };
  const mid = i => Math.floor(nv / 2) * W + i;
  edge(row(0), sgn(row(0), W + (nu >> 1))); edge(row(nv), sgn(row(nv), (nv - 1) * W + (nu >> 1)));
  if (!wrapU) { edge(col(0), sgn(col(0), mid(1))); edge(col(nu), sgn(col(nu), mid(nu - 1))); }
  return m;
}
/* ---------- curves and lofts ---------- */
export function spline(pts) { // Catmull-Rom through points of any dimension, t in 0..1
  const n = pts.length - 1;
  return t => { const x = clamp(t) * n, k = Math.min(n - 1, Math.floor(x)), f = x - k, a = pts[Math.max(0, k - 1)], b = pts[k], c = pts[k + 1], d = pts[Math.min(n, k + 2)]; return b.map((_, i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * f + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * f * f + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * f * f * f)); };
}
export const prof = (...a) => { const f = spline(a.map(x => Array.isArray(x) ? x : [x])); return a.some(Array.isArray) ? f : t => f(t)[0]; };
// loft: a tube along path; sec(t, angle) returns [side, up] offsets
export function loft(path, sec, nt, na, { up = [0, 0, 1], caps = true, uv = (a, t) => [a, t], roll = 0 } = {}) {
  const P = Array.isArray(path) ? spline(path) : path, m = { p: [], n: [], uv: [], i: [] }, W = na + 1; let U = up;
  for (let j = 0; j <= nt; j++) {
    const t = j / nt, c = P(t), T = V.norm(V.sub(P(Math.min(1, t + 0.01)), P(Math.max(0, t - 0.01))));
    const X = V.norm(V.cross(U, T)); U = V.norm(V.cross(T, X));
    const r = typeof roll === 'function' ? roll(t) : roll, cr = Math.cos(r), sr = Math.sin(r), X2 = V.add(V.mul(X, cr), V.mul(U, sr)), U2 = V.add(V.mul(U, cr), V.mul(X, -sr));
    for (let i = 0; i <= na; i++) { const [a, b] = sec(t, (i % na) / na * TAU); m.p.push(V.add(c, V.add(V.mul(X2, a), V.mul(U2, b)))); m.uv.push(uv(i / na, t)); }
  }
  for (let j = 0; j < nt; j++) for (let i = 0; i < na; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; m.i.push(a, b, d, a, d, c); }
  normals(m);
  for (let j = 0; j <= nt; j++) { const a = j * W, b = a + na, n = V.norm(V.add(m.n[a], m.n[b])); m.n[a] = n; m.n[b] = n; }
  if (caps) for (const j of [0, nt]) { const c = P(j / nt), T = V.norm(V.sub(P(Math.min(1, j / nt + 0.01)), P(Math.max(0, j / nt - 0.01)))), n = j ? T : V.mul(T, -1), s = m.p.length; m.p.push(c); m.n.push(n); m.uv.push(uv(0.5, j / nt)); for (let i = 0; i <= na; i++) { m.p.push(m.p[j * W + i]); m.n.push(n); m.uv.push(m.uv[j * W + i]); } for (let i = 0; i < na; i++) j ? m.i.push(s, s + 1 + i, s + 2 + i) : m.i.push(s, s + 2 + i, s + 1 + i); }
  return m;
}
export const round = r => (t, a) => { const q = typeof r === 'function' ? r(t) : r; return [Math.cos(a) * q, Math.sin(a) * q]; };
export const oval = (rx, ry, pow = 2) => (t, a) => { const x = typeof rx === 'function' ? rx(t) : rx, y = typeof ry === 'function' ? ry(t) : ry, c = Math.cos(a), s = Math.sin(a), k = 2 / pow; return [Math.sign(c) * Math.abs(c) ** k * x, Math.sign(s) * Math.abs(s) ** k * y]; };
export const tube = (pts, r, nt = 24, na = 8, o) => loft(pts, round(r), nt, na, o);
// revolve a [radius, height] outline round Y; sharp corners stay sharp where a point is repeated
export function lathe(pts, na = 32, sm = 1) {
  const f = sm > 1 ? spline(pts) : null, q = f ? Array.from({ length: (pts.length - 1) * sm + 1 }, (_, i) => f(i / ((pts.length - 1) * sm))) : pts;
  const seg = []; let cur = [q[0]]; for (let i = 1; i < q.length; i++) { cur.push(q[i]); if (!f && i < q.length - 1) { const a = V.norm([q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1], 0]), b = V.norm([q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1], 0]); if (V.dot(a, b) < 0.8) { seg.push(cur); cur = [q[i]]; } } } seg.push(cur);
  return join(seg.filter(s => s.length > 1).map(s => { const P = (u, v) => { const k = v * (s.length - 1), i = Math.min(s.length - 2, Math.floor(k)), t = k - i, r = mix(s[i][0], s[i + 1][0], t), y = mix(s[i][1], s[i + 1][1], t), a = u * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; }; return sheet(P, na, s.length - 1, { wrapU: true, flip: true }); }));
}
// a board from a to b: w across, t thick, with its grain running along it
export function board(a, b, w, t, up = [0, 1, 0], ch = .12) { const d = V.sub(b, a), L = V.len(d), Y = V.norm(d); let X = V.cross(Math.abs(V.dot(Y, V.norm(up))) > .98 ? [1, 0, .01] : up, Y); X = V.norm(X); const Z = V.cross(X, Y), m = solidBox([0, 0, 0], [w / 2, L / 2, t / 2], Math.min(w, t) * ch); m.uv = m.p.map((p, i) => [p[1] + L / 2, (Math.abs(m.n[i][0]) > .7 ? p[2] : p[0]) + w / 2]); return xf(m, M.basis(X, Y, Z, V.mix(a, b, .5))); }
export function box(c, h, b = 0.1) { return solidBox(c, h, b * Math.min(...h)); }
function solidBox(c, h, r) { // chamfered box, few triangles
  const m = { p: [], n: [], uv: [], i: [] }, face = (pts, n) => { const s = m.p.length; for (const q of pts) { m.p.push(V.add(c, q)); m.n.push(n); m.uv.push([q[0] + q[2], q[1]]); } const f = V.dot(V.cross(V.sub(pts[1], pts[0]), V.sub(pts[2], pts[0])), n) > 0; for (let k = 1; k + 1 < pts.length; k++) f ? m.i.push(s, s + k, s + k + 1) : m.i.push(s, s + k + 1, s + k); };
  const ax = [0, 1, 2]; for (const a of ax) for (const s of [-1, 1]) { const [b, d] = ax.filter(k => k !== a), n = [0, 0, 0]; n[a] = s; const q = (x, y) => { const v = [0, 0, 0]; v[a] = s * h[a]; v[b] = x * (h[b] - r); v[d] = y * (h[d] - r); return v; }; face([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], n); }
  for (const a of ax) { const [b, d] = ax.filter(k => k !== a); for (const s of [-1, 1]) for (const t of [-1, 1]) { const n = [0, 0, 0]; n[b] = s * Math.SQRT1_2; n[d] = t * Math.SQRT1_2; const q = (e, w) => { const v = [0, 0, 0]; v[a] = e * (h[a] - r); v[b] = s * (h[b] - (w ? r : 0)); v[d] = t * (h[d] - (w ? 0 : r)); return v; }; face([q(-1, 0), q(1, 0), q(1, 1), q(-1, 1)], n); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) face([[x * h[0], y * (h[1] - r), z * (h[2] - r)], [x * (h[0] - r), y * h[1], z * (h[2] - r)], [x * (h[0] - r), y * (h[1] - r), z * h[2]]], V.norm([x, y, z]));
  return m;
}
export function join(ms) { const o = { p: [], n: [], uv: [], i: [] }; for (const m of ms) { const s = o.p.length; for (const k of m.p) o.p.push(k); for (const k of m.n) o.n.push(k); for (const k of m.uv) o.uv.push(k); for (const k of m.i) o.i.push(k + s); } return o; }
export function xf(m, t) { const inv = M.inv(t), neg = M.det(t) < 0, nt = [inv[0], inv[4], inv[8], 0, inv[1], inv[5], inv[9], 0, inv[2], inv[6], inv[10], 0]; const o = { p: m.p.map(p => M.pt(t, p)), n: m.n.map(n => V.norm(M.dir(nt, n))), uv: m.uv.slice(), i: m.i.slice() }; if (neg) for (let k = 0; k < o.i.length; k += 3) [o.i[k + 1], o.i[k + 2]] = [o.i[k + 2], o.i[k + 1]]; return o; }
export const mirror = m => xf(m, M.sc(-1, 1, 1));
export const warp = (m, f) => normals({ p: m.p.map(f), n: m.n, uv: m.uv, i: m.i });
// place a canonical thing: y axis along dir, z axis near front
export const aim = (o, y, z = [0, 0, 1]) => { y = V.norm(y); const x = V.norm(V.cross(y, z)); return M.basis(x, y, V.cross(x, y), o); };

/* ---------- figure: joints, parts, weights, occlusion, packing ---------- */
export class Figure {
  constructor(name) { this.name = name; this.bones = []; this.at = {}; this.parts = []; this.mats = []; this.matId = {}; }
  bone(name, parent, pos, end) { this.at[name] = this.bones.length; this.bones.push({ name, parent: parent ? this.at[parent] : -1, pos, end }); return this; }
  b(n) { return this.bones[this.at[n]].pos; }
  mat(name, o) { this.matId[name] = this.mats.length; this.mats.push({ name, ...o }); return this; }
  // skin: a bone name, a list of bones (blended by distance), or f(p, uv) returning {bone: weight}
  add(mesh, mat, skin, o = {}) { if (!(mat in this.matId)) throw Error('no material ' + mat); this.parts.push({ mesh, mat, skin, ...o }); return this; }
  both(mesh, mat, skin, o = {}) { this.add(mesh, mat, skin, o); const sw = s => typeof s === 'string' ? s.replace(/L$/, 'R') : Array.isArray(s) ? s.map(sw) : s.whole ? s : (p, uv) => { const r = s([-p[0], p[1], p[2]], uv), q = {}; for (const k in r) q[k.replace(/L$/, 'R')] = r[k]; return q; }; return this.add(mirror(mesh), mat, sw(skin), o); }
  weights(part, p, uv) {
    let w = {}; const s = part.skin;
    if (typeof s === 'string') w[s] = 1; else if (typeof s === 'function') w = s(p, uv);
    else for (const n of s) { const b = this.bones[this.at[n]]; if (!b) throw Error('no bone ' + n); const e = b.end || b.pos, ab = V.sub(e, b.pos), l = V.dot(ab, ab) || 1e-9, t = clamp(V.dot(V.sub(p, b.pos), ab) / l), d = V.len(V.sub(p, V.add(b.pos, V.mul(ab, t)))); w[n] = 1 / (0.0004 + d ** (part.pow || 5) * (part.pow ? 1 : 60)); }
    const r = Object.entries(w).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4), t = r.reduce((a, b) => a + b[1], 0);
    return r.map(([n, x]) => { if (!(n in this.at)) throw Error('no bone ' + n); return [this.at[n], x / t]; });
  }
  occlusion(h = 0.012, reach = 0.22, rays = 40) {
    const solid = this.parts.filter(p => !p.noAO), lo = [9, 9, 9], hi = [-9, -9, -9]; for (const q of solid) for (const p of q.mesh.p) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
    for (let k = 0; k < 3; k++) { lo[k] -= h * 2; hi[k] += h * 2; } const n = lo.map((l, k) => Math.ceil((hi[k] - l) / h)), g = new Uint8Array(n[0] * n[1] * n[2]);
    const cell = p => { const x = Math.floor((p[0] - lo[0]) / h), y = Math.floor((p[1] - lo[1]) / h), z = Math.floor((p[2] - lo[2]) / h); return x < 0 || y < 0 || z < 0 || x >= n[0] || y >= n[1] || z >= n[2] ? -1 : x + n[0] * (y + n[1] * z); };
    for (const q of solid) { const m = q.mesh; for (let k = 0; k < m.i.length; k += 3) { const a = m.p[m.i[k]], b = m.p[m.i[k + 1]], c = m.p[m.i[k + 2]], e = Math.max(V.len(V.sub(a, b)), V.len(V.sub(b, c)), V.len(V.sub(c, a))), s = Math.ceil(e / h * 1.5) + 1; for (let u = 0; u <= s; u++) for (let v = 0; u + v <= s; v++) { const x = u / s, y = v / s, z = 1 - x - y; const i = cell([a[0] * x + b[0] * y + c[0] * z, a[1] * x + b[1] * y + c[1] * z, a[2] * x + b[2] * y + c[2] * z]); if (i >= 0) g[i] = 1; } } }
    const D = []; for (let k = 0; k < rays; k++) { const y = 1 - (k + 0.5) / rays * 2, r = Math.sqrt(1 - y * y), a = k * 2.399963; D.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    for (const q of this.parts) q.ao = q.mesh.p.map((p, vi) => { const N = q.mesh.n[vi]; let hit = 0, tot = 0; for (const d of D) { const c = V.dot(d, N); if (c < 0.12) continue; tot += c; const o = V.add(p, V.mul(N, h * 1.7)); for (let s = h; s < reach; s += h * 0.9) { const i = cell(V.add(o, V.mul(d, s))); if (i >= 0 && g[i]) { hit += c * (1 - s / reach) ** 0.6; break; } } } return clamp(1 - hit / tot * 1.15 * (q.aoK ?? 1)); });
  }
  // how much the surface bulges (+) or dips (-) at each point, for worn edges and grimy creases
  curvature(reach = 0.013) {
    for (const q of this.parts) { const m = q.mesh, n = m.p.length, key = p => p.map(x => Math.round(x * 2500)).join(), id = new Int32Array(n), at = new Map(); m.p.forEach((p, i) => { const k = key(p); if (!at.has(k)) at.set(k, i); id[i] = at.get(k); }); const sum = new Float32Array(n), w = new Float32Array(n);
      for (let k = 0; k < m.i.length; k += 3) for (let c = 0; c < 3; c++) { const a = id[m.i[k + c]], b = id[m.i[k + (c + 1) % 3]]; if (a === b) continue; const d = V.sub(m.p[a], m.p[b]), l = V.len(d) || 1; for (const [x, s] of [[a, 1], [b, -1]]) { sum[x] += s * V.dot(d, m.n[x]) / l / Math.max(l, .003) * reach; w[x]++; } }
      let v = Float32Array.from(sum, (x, i) => w[i] ? x / w[i] : 0); const s2 = new Float32Array(n), w2 = new Float32Array(n); for (let k = 0; k < m.i.length; k += 3) for (let c = 0; c < 3; c++) { const a = id[m.i[k + c]], b = id[m.i[k + (c + 1) % 3]]; s2[a] += v[b]; s2[b] += v[a]; w2[a]++; w2[b]++; } const cv = Array.from({ length: n }, (_, i) => { const a = id[i]; return clamp((v[a] + (w2[a] ? s2[a] / w2[a] : 0)) * 1.6, -1, 1); }), avg = cv.reduce((a, b) => a + clamp(b, -1, 1), 0) / n; q.cv = cv.map(c => clamp(c - Math.max(0, avg) * 1.15, -1, 1)); }
  }
  // scenery: every piece is sculpted alone at the origin and shaded with the ground under it
  piece(name, fn, { h = .09, reach = 2.6, rays = 48, ground = true } = {}) { const keep = this.parts; this.parts = []; fn(this); const own = this.parts; if (ground) { const e = 9, g = { p: [], n: [], uv: [], i: [] }; let r = 0; for (const q of own) for (const p of q.mesh.p) r = Math.max(r, Math.abs(p[0]), Math.abs(p[2])); r += .4; g.p.push([-r, 0, -r], [r, 0, -r], [r, 0, r], [-r, 0, r]); g.i.push(0, 2, 1, 0, 3, 2); this.parts = [...own, { mesh: { ...g, n: g.p.map(() => [0, 1, 0]) }, ghost: 1 }]; } this.occlusion(h, reach, rays); for (const q of own) q.group = name; this.parts = [...keep, ...own]; this.isSet = true; return this; }
  pack() {
    if (!this.isSet) { this.occlusion(); this.curvature(); } else { const used = new Set(this.parts.map(q => q.mat)); this.mats = this.mats.filter(m => used.has(m.name)); this.matId = Object.fromEntries(this.mats.map((m, i) => [m.name, i])); }
    if (this.mats.length > 32) throw Error('too many materials: ' + this.mats.length);
    let nv = 0, ni = 0; for (const q of this.parts) { nv += q.mesh.p.length; ni += q.mesh.i.length; }
    const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const q of this.parts) for (const p of q.mesh.p) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
    for (let k = 0; k < 3; k++) if (!isFinite(lo[k]) || !isFinite(hi[k])) throw Error('not a number in ' + this.parts.filter(q => q.mesh.p.some(p => p.some(x => !isFinite(x)))).map(q => q.group + ':' + q.mat));
    const P = new Uint16Array(nv * 3), N = new Int8Array(nv * 3), T = new Int16Array(nv * 2), A = new Uint8Array(nv * 3), CV = new Int8Array(nv), J = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = []; let v = 0; const groups = {};
    const order = [...this.parts].map((q, k) => [q, k]).sort((a, b) => (a[0].group || '').localeCompare(b[0].group || ''));
    for (const [q, k] of order) {
      const m = q.mesh, s = v, g = q.group || 'body'; (groups[g] ||= [I.length, 0]);
      m.p.forEach((p, e) => { for (let c = 0; c < 3; c++) { P[v * 3 + c] = Math.round((p[c] - lo[c]) / (hi[c] - lo[c]) * 65535); N[v * 3 + c] = Math.round(clamp(m.n[e][c], -1, 1) * 127); } T[v * 2] = clamp(m.uv[e][0] * 4096, -32767, 32767); T[v * 2 + 1] = clamp(m.uv[e][1] * 4096, -32767, 32767); A[v * 3] = Math.round(q.ao[e] * 255); A[v * 3 + 1] = this.matId[q.mat]; A[v * 3 + 2] = (q.id ?? k * 37 + 11) % 251; if (q.cv) CV[v] = Math.round(q.cv[e] * 127); if (!this.isSet) { let left = 255; const w = this.weights(q, p, m.uv[e]); w.forEach(([j, x], c) => { J[v * 4 + c] = j; if (c) { W[v * 4 + c] = Math.round(x * 255); left -= W[v * 4 + c]; } }); W[v * 4] = left; } /* the bytes must add up to exactly 255, or the point slides towards the floor */ v++; });
      for (const i of m.i) I.push(i + s); groups[g][1] = I.length - groups[g][0];
    }
    const Ix = nv > 65535 ? new Uint32Array(I) : new Uint16Array(I), b = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
    return { name: this.name, nv, ni: I.length, lo, hi, bones: this.bones.map(x => [x.name, x.parent, ...x.pos.map(y => +y.toFixed(4))]), mats: this.mats, groups, meta: this.meta || {}, P: b(P), N: b(N), T: b(T), A: b(A), ...(this.isSet ? {} : { J: b(J), W: b(W), C: b(CV) }), I: b(Ix), wide: nv > 65535 };
  }
}
