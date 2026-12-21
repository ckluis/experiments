// grillModel.js — omegaClass "Zoned Asado + Smoke Station" parametric 3D model.
//
// One wide stainless cabinet, 240 (W) × 68 (D) × 205 (H) cm on leveling feet, that
// opens into an outdoor fire station in three zones under two lift-up roofs:
//
//   A  PREP      x −120…−60   butcher-block counter, sink, board, drawers, tools
//   B  PARRILLA  x  −60…30    firebrick hearth: a brasero burns logs to embers,
//                             which are raked under a V-channel grate on a crank
//   C  SMOKER    x   30…120   insulated chamber, dual doors, three racks, a
//                             firebox below and a flue on top
//
// Four independent controls, each 0…1, clamped and eased:
//   setRoof   both lids closed → raised ~100° into roofs, task lights on
//   setDoors  smoker doors shut → swung out
//   setFire   cold → logs burning, embers bright, flue smoking
//   setGrate  grate low (sear) → high (gentle), ~15 cm of crank travel
// update(seconds) animates flames, embers, sparks and smoke.
//
// How the roofs work: each lid is the upper front of its half of the cabinet,
// 111 cm tall, hinged along the top edge. Lifted ~100° on two gas struts it is a
// roof over the cook with its front edge at about 230 cm.
//
// Frame: +X right, +Y up, +Z toward the cook. 1 unit = 1 cm, ground at y = 0.
// Classic script: THREE is a global (vendor/three.min.js, r128). Defines one
// global, createOmegaGrill(). Reflections come from scene.environment, supplied
// by patio.js. No external assets: every texture is drawn here.
(function () {
'use strict';

const DEG = THREE.MathUtils.degToRad;
const lerp = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const PI = Math.PI;
function smoothstep(a, b, x) { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }

const HW = 120, HD = 34, TOP = 205, COUNTER = 92, PLINTH = 12;
const DIV1 = -60, DIV2 = 30;                 // zone dividers
const FRONT = 31;                            // body front; door and lid slabs sit 31…34
const HEARTH = 85;                           // firebrick floor
const GRATE_LOW = 100, GRATE_HIGH = 115;
const LID_H = 111, LID_Y = 203.6, LID_OPEN = DEG(-104);
const DOOR_OPEN = DEG(100);

const POSTURES = [
  { id: 'closed', label: 'Closed', roof: 0, doors: 0, fire: 0, caption: 'One sealed stainless cabinet on leveling feet — weatherproof and locked. 240×68×205 cm.' },
  { id: 'station', label: 'Open Station', roof: 1, doors: 0, fire: 0, caption: 'Both roofs up — brasero, wide parrilla, sink and counter, and the sealed smoker, all revealed and sheltered.' },
  { id: 'asado', label: 'Asado', roof: 1, doors: 0, fire: 1, caption: 'Brasero lit, coals raked under the parrilla, flames up — and the smoker running sealed, smoke curling from its flue.' },
  { id: 'smoker', label: 'Load the Smoker', roof: 1, doors: 1, fire: 1, caption: 'Cookbox doors open on three racks, firebox glowing below — a vertical smoker, smoke rising through the food.' },
];

// ===========================================================================
// Geometry. UVs are in centimetres unless noted.
// ===========================================================================
function geoFrom(P, N, U, I) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

// Rounded-rectangle outline in XZ, walked front-centre → right → back → left.
function outline(w, d, r, seg) {
  const pts = [], hx = w / 2 - r, hz = d / 2 - r;
  const add = (cx, cz, a) => pts.push({ cx, cz, nx: Math.sin(a), nz: Math.cos(a) });
  const corners = [[hx, hz, 0], [hx, -hz, PI / 2], [-hx, -hz, PI], [-hx, hz, 1.5 * PI]];
  pts.push({ cx: 0, cz: hz, nx: 0, nz: 1 });
  for (const [cx, cz, a0] of corners) for (let i = 0; i <= seg; i++) add(cx, cz, a0 + (PI / 2) * i / seg);
  pts.push({ cx: 0, cz: hz, nx: 0, nz: 1 });
  let s = 0;
  pts.forEach((p, i) => {
    p.x = p.cx + p.nx * r; p.z = p.cz + p.nz * r;
    if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
    p.s = s;
  });
  return pts;
}

// Solid slab: plan w×d with corner radius rc, height h from y=0, bottom and top
// edges rounded by rb / rt.
function slab(w, d, h, rc, rt, rb, opt) {
  opt = opt || {};
  rt = rt || 0; rb = rb || 0;
  rc = Math.max(rc, rt, rb, 0.02);
  const pts = outline(w, d, rc, opt.seg || (rc > 1 ? 10 : 5)), n = pts.length;
  const rings = [], es = opt.edge || 5;
  if (rb > 0) for (let i = 0; i <= es; i++) { const a = PI / 2 * i / es; rings.push([rb * (1 - Math.sin(a)), rb * (1 - Math.cos(a)), Math.sin(a), -Math.cos(a)]); }
  else rings.push([0, 0, 1, 0]);
  if (rt > 0) for (let i = 0; i <= es; i++) { const a = PI / 2 * i / es; rings.push([rt * (1 - Math.cos(a)), h - rt + rt * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  else rings.push([0, h, 1, 0]);
  const P = [], N = [], U = [], I = [];
  for (const [inset, y, nr, ny] of rings) for (const p of pts) {
    P.push(p.x - p.nx * inset, y, p.z - p.nz * inset); N.push(p.nx * nr, ny, p.nz * nr); U.push(p.s, y);
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n - 1; i++) {
    const a = r * n + i, b = a + 1, c = a + n, e = c + 1;
    I.push(a, b, e, a, e, c);
  }
  const cap = (ring, up) => {
    const [inset, y] = rings[ring], base = P.length / 3;
    P.push(0, y, 0); N.push(0, up, 0); U.push(0, 0);
    for (const p of pts) { const x = p.x - p.nx * inset, z = p.z - p.nz * inset; P.push(x, y, z); N.push(0, up, 0); U.push(x, -z); }
    for (let i = 1; i < n; i++) up > 0 ? I.push(base, base + i, base + i + 1) : I.push(base, base + i + 1, base + i);
  };
  if (!opt.noTop) cap(rings.length - 1, 1);
  if (!opt.noBottom) cap(0, -1);
  return geoFrom(P, N, U, I);
}

// A slab stood up so its plan faces ±Z (w × h, depth d centred on z = 0).
function plate(w, h, d, rc, re, opt) {
  const g = slab(w, h, d, rc, re, re, opt);
  g.rotateX(PI / 2); g.translate(0, 0, -d / 2);
  return g;
}

// Wall of thickness th following part of the outline. `keep(p)` picks the run.
function wall(pts, y0, y1, th, off) {
  off = off || 0;
  const P = [], N = [], U = [], I = [], n = pts.length;
  const strip = (fa, fb, nf) => {
    const b = P.length / 3;
    pts.forEach((p) => {
      const A = fa(p), B = fb(p), m = nf(p);
      P.push(...A, ...B); N.push(...m, ...m); U.push(p.s, A[1], p.s, B[1] + (A[1] === B[1] ? th : 0));
    });
    for (let i = 0; i < n - 1; i++) { const a = b + i * 2; I.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  };
  const at = (p, o, y) => [p.x + p.nx * o, y, p.z + p.nz * o];
  strip((p) => at(p, off, y0), (p) => at(p, off, y1), (p) => [p.nx, 0, p.nz]);
  strip((p) => at(p, off - th, y1), (p) => at(p, off - th, y0), (p) => [-p.nx, 0, -p.nz]);
  strip((p) => at(p, off, y1), (p) => at(p, off - th, y1), () => [0, 1, 0]);
  strip((p) => at(p, off - th, y0), (p) => at(p, off, y0), () => [0, -1, 0]);
  for (const [p, q, s] of [[pts[0], pts[1], -1], [pts[n - 1], pts[n - 2], 1]]) { // ends
    const b = P.length / 3; let tx = p.x - q.x, tz = p.z - q.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    P.push(...at(p, off, y0), ...at(p, off, y1), ...at(p, off - th, y1), ...at(p, off - th, y0));
    for (let i = 0; i < 4; i++) { N.push(tx, 0, tz); U.push(0, 0); }
    s > 0 ? I.push(b, b + 3, b + 2, b, b + 2, b + 1) : I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  return geoFrom(P, N, U, I);
}

// Slab between two corners, standing up, facing +Z.
const cylX = (r, l, seg) => { const g = new THREE.CylinderGeometry(r, r, l, seg || 20); g.rotateZ(PI / 2); return g; };
const cylZ = (r, l, seg) => { const g = new THREE.CylinderGeometry(r, r, l, seg || 20); g.rotateX(PI / 2); return g; };

// Tube along a curve whose radius varies: r(u), u ∈ [0,1]. Closed at both ends.
function tubeR(curve, n, m, r) {
  const f = curve.computeFrenetFrames(n, false), P = [], N = [], U = [], I = [], p = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    curve.getPointAt(i / n, p); const R = r(i / n);
    for (let j = 0; j <= m; j++) { const a = 2 * PI * j / m, c = Math.cos(a), s = Math.sin(a), nx = f.normals[i], b = f.binormals[i];
      const x = c * nx.x + s * b.x, y = c * nx.y + s * b.y, z = c * nx.z + s * b.z; P.push(p.x + x * R, p.y + y * R, p.z + z * R); N.push(x, y, z); U.push(i / n, j / m); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  return geoFrom(P, N, U, I);
}

// Organic lump: plan ~w×d, height h, edges and surface broken up by noise.
// UVs run 0…1 across the plan.
function lump(w, d, h, seed, o) {
  o = Object.assign({ rough: 0.12, sq: 2.6, puff: 0.35, bump: null }, o);
  const n = 48, prof = [], P = [], U = [], I = [], r = rng(seed), ph = [r() * 6, r() * 6, r() * 6, r() * 6];
  for (let j = 0; j <= 5; j++) { const a = PI / 2 * j / 5; prof.push([lerp(1 - o.puff * 0.7, 1, Math.sin(a)), 0.45 * (1 - Math.cos(a))]); }
  for (let j = 1; j <= 7; j++) { const a = PI / 2 * j / 7; prof.push([lerp(1 - o.puff, 1, Math.cos(a)), 0.45 + 0.55 * Math.sin(a)]); }
  for (let j = 1; j <= 7; j++) prof.push([(1 - o.puff) * (1 - j / 7), 1]);
  prof.forEach(([k, y]) => { for (let i = 0; i <= n; i++) {
    const a = 2 * PI * i / n, c = Math.cos(a), s = Math.sin(a), R = Math.pow(Math.pow(Math.abs(c), o.sq) + Math.pow(Math.abs(s), o.sq), -1 / o.sq);
    const wob = 1 + o.rough * (Math.sin(2 * a + ph[0]) * 0.6 + Math.sin(3 * a + ph[1]) * 0.35 + Math.sin(5 * a + ph[2]) * 0.06);
    const x = c * R * wob * k * w / 2, z = s * R * wob * k * d / 2;
    let yy = y * h + (y > 0.6 ? (Math.sin(x * 0.45 + ph[3]) * Math.sin(z * 0.55 + ph[1]) * 0.05 + Math.sin(x * 1.3) * Math.sin(z * 1.2 + ph[2]) * 0.012) * h : 0);
    if (o.bump && y > 0.5) yy += o.bump(x, z) * h;
    P.push(x, yy, z); U.push(x / w + 0.5, z / d + 0.5);
  } });
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}

// ===========================================================================
// Textures.
// ===========================================================================
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(src, o) {
  const t = src instanceof HTMLCanvasElement ? new THREE.CanvasTexture(src) : src;
  o = o || {};
  if (o.srgb) t.encoding = THREE.sRGBEncoding;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
  t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
// Tangent-space normal map from a wrapping height function h(x, y).
function normalMap(w, h, height, strength) {
  const d = new Uint8Array(w * h * 4), H = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) H[y * w + x] = height(x, y);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H[y * w + (x + 1) % w] - H[y * w + (x + w - 1) % w]) * strength;
    const dy = (H[((y + 1) % h) * w + x] - H[((y + h - 1) % h) * w + x]) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = 127.5 - 127.5 * dx / l; d[i + 1] = 127.5 - 127.5 * dy / l; d[i + 2] = 127.5 + 127.5 / l; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  return t;
}
function noiseField(w, h, seed) { const r = rng(seed), a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = r(); return (x, y) => a[y * w + x]; }

// Value noise and fbm on the CPU, for painting.
function noise2(seed) {
  const r = rng(seed), T = new Float32Array(65536); for (let i = 0; i < 65536; i++) T[i] = r();
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (i, j) => T[((i & 255) << 8) | (j & 255)];
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v; };
}
function paint(w, h, f) {            // f(u, v) → [r, g, b] 0…255
  const c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = f(x / w, y / h), i = (y * w + x) * 4; im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const GLSL_NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;

// ===========================================================================
function createOmegaGrill() {
  const textures = [], track = (t) => { textures.push(t); return t; };
  const clockU = { value: 0 }, fireU = { value: 0 }, smokeU = { value: 0 };
  const V2 = (x, y) => new THREE.Vector2(x, y === undefined ? x : y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---- materials (hex colours are sRGB; r128 shades in linear light) ---------
  const linear = (m) => { m.color.convertSRGBToLinear(); if (m.emissive) m.emissive.convertSRGBToLinear(); return m; };
  const M = (o) => linear(new THREE.MeshStandardMaterial(o));
  const MP = (o) => linear(new THREE.MeshPhysicalMaterial(o));

  // Brushed sheet: fine streaks along one axis over the slow waviness real sheet has.
  const streak = (() => { const r = rng(11), a = new Float32Array(512); for (let i = 0; i < 512; i++) a[i] = r(); return a; })();
  const wave = (x, y) => Math.sin(x / 512 * 2 * PI) * Math.sin(y / 64 * 2 * PI);
  const brushV = track(tex(normalMap(512, 64, (x, y) => streak[x] * 0.11 + wave(x, y) * 0.9, 1), { repeat: [1 / 70, 1 / 160] }));
  const brushH = track(tex(normalMap(64, 512, (x, y) => streak[y] * 0.11 + wave(y, x) * 0.9, 1), { repeat: [1 / 160, 1 / 70] }));
  const steelV = M({ color: 0xc3c6c9, metalness: 1, roughness: 0.30, normalMap: brushV, normalScale: V2(0.55) });
  const steelH = M({ color: 0xc0c3c6, metalness: 1, roughness: 0.32, normalMap: brushH, normalScale: V2(0.55) });
  const inner  = M({ color: 0xa2a5a8, metalness: 1, roughness: 0.42, normalMap: brushH, normalScale: V2(0.5), envMapIntensity: 0.7 });
  const bright = M({ color: 0xdcdee0, metalness: 1, roughness: 0.14 });
  const dark   = M({ color: 0x4a4d51, metalness: 0.95, roughness: 0.42 });
  const shadow = M({ color: 0x0b0b0c, metalness: 0.2, roughness: 0.9 });
  const soot   = M({ color: 0x2b2826, metalness: 0.35, roughness: 0.78 });
  const iron   = M({ color: 0x35332f, metalness: 0.75, roughness: 0.55 });
  const rubber = M({ color: 0x1c1d1f, roughness: 0.9 });
  const china  = M({ color: 0xece7dc, roughness: 0.25 });
  const glassD = MP({ color: 0x07080a, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.42 });
  const glassC = MP({ color: 0xc9d8cc, roughness: 0.05, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.28 });
  const led    = M({ color: 0x3a3630, emissive: 0xffe2b8, emissiveIntensity: 0, roughness: 0.6 });

  const nA = noise2(4), nB = noise2(9);
  const teakT = track(tex(paint(512, 512, (u, v) => {
    const st = Math.floor(v * 6), o = st * 17.3, g = nA(u * 9 + o, v * 90 + o), f = nB(u * 40 + o, v * 420), k = nA(st * 7.7, 2.2), gap = (v * 6 % 1) < 0.022 ? 0.35 : 1;
    return mix3([112, 80, 52], [182, 140, 96], clamp(g * 0.75 + f * 0.35 - 0.1, 0, 1)).map((c) => c * (0.82 + k * 0.32) * gap);
  }), { srgb: true, repeat: [1 / 70, 1 / 44] }));
  const teak = M({ color: 0xffffff, map: teakT, roughness: 0.5 });
  const brickC = paint(512, 512, (u, v) => {
    const row = Math.floor(v * 8), x = u * 4 + (row % 2) * 0.5, bx = Math.floor(x), fx = x - bx, fy = v * 8 - row, id = nA((bx % 4) * 5.3 + 1.7, row * 3.1), m = fx < 0.025 || fx > 0.975 || fy < 0.05 || fy > 0.95;
    const g = nB(u * 60, v * 60), s = nA(u * 5 + 3, v * 5);
    return m ? [96, 90, 82] : mix3([170, 146, 118], [206, 184, 152], id).map((c) => c * (0.72 + g * 0.26 + s * 0.16));
  });
  const brickT = track(tex(brickC, { srgb: true, repeat: [1 / 92, 1 / 60] }));
  const brick = M({ color: 0xffffff, map: brickT, bumpMap: brickT, bumpScale: 0.5, roughness: 0.93 });
  const barkT = track(tex(paint(256, 256, (u, v) => { const g = nA(u * 26, v * 5), f = nB(u * 70, v * 30); return mix3([44, 32, 24], [122, 96, 72], clamp(g * 1.2 - 0.25 + f * 0.25, 0, 1)); }), { srgb: true, repeat: [1, 1] }));
  const ringT = track(tex(paint(256, 256, (u, v) => { const r = Math.hypot(u - 0.5, v - 0.5) * 2, w = nA(u * 5, v * 5) * 0.25; const k = 0.5 + 0.5 * Math.sin((r + w) * 46); return r > 0.93 ? [66, 48, 34] : mix3([172, 122, 74], [222, 180, 126], k * 0.6 + nB(u * 50, v * 50) * 0.4); }), { srgb: true }));
  const splitT = track(tex(paint(256, 256, (u, v) => mix3([150, 98, 56], [214, 168, 112], clamp(nA(u * 34, v * 3) * 0.8 + nB(u * 90, v * 8) * 0.35, 0, 1))), { srgb: true, repeat: [0.12, 0.05] }));
  const bark = M({ color: 0xffffff, map: barkT, bumpMap: barkT, bumpScale: 0.35, roughness: 0.95 });
  const ring = M({ color: 0xffffff, map: ringT, roughness: 0.9 });
  const split = M({ color: 0xffffff, map: splitT, roughness: 0.9 });

  // Burning wood and embers: black crust with bright cracks, each lump at its own heat.
  const crackT = track(tex(paint(256, 256, (u, v) => { const a = Math.abs(nA(u * 7, v * 7) - 0.5) * 2, b = Math.abs(nB(u * 15, v * 15) - 0.5) * 2, k = clamp(1 - a * 3.4, 0, 1) + clamp(1 - b * 4.5, 0, 1) * 0.6 + nA(u * 3 + 8, v * 3) * 0.35; return [255 * clamp(k, 0, 1), 120 * clamp(k * k, 0, 1), 34 * clamp(k * k * k, 0, 1)]; }), { srgb: true, repeat: [1, 1] }));
  const perHeat = (m) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance *= vColor * vColor * 2.2;\n diffuseColor.rgb = vec3(0.035);\n#endif'); }; return m; };
  const coalMat = perHeat(M({ color: 0xffffff, emissive: 0xffffff, emissiveMap: crackT, emissiveIntensity: 0, roughness: 0.95 }));
  const charMat = M({ color: 0x1b1614, emissive: 0xffffff, emissiveMap: crackT, emissiveIntensity: 0, roughness: 0.96, map: barkT });
  const bedMat = M({ color: 0x15100d, emissive: 0xffffff, emissiveMap: crackT, emissiveIntensity: 0, roughness: 1 });

  // ---- mesh helpers -----------------------------------------------------------
  const mesh = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; };
  const group = (name, x, y, z, parent) => { const g = new THREE.Group(); g.name = name; g.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(g); return g; };
  // Upright sheet from (x0,y0) to (x1,y1), depth d, front face at z.
  const face = (x0, x1, y0, y1, z, d, mat, parent, rc, re) => mesh(plate(x1 - x0, y1 - y0, d, rc === undefined ? 0.5 : rc, re === undefined ? 0.22 : re), mat, (x0 + x1) / 2, (y0 + y1) / 2, z - d / 2, parent);
  const sideWall = (x, th, y0, y1, z0, z1, mat, parent) => { const g = plate(z1 - z0, y1 - y0, th, 0.5, 0.2); g.rotateY(PI / 2); return mesh(g, mat, x, (y0 + y1) / 2, (z0 + z1) / 2, parent); };
  const deck = (x0, x1, z0, z1, y, h, mat, parent, rc, re) => mesh(slab(x1 - x0, z1 - z0, h, rc || 0.4, re === undefined ? 0.2 : re), mat, (x0 + x1) / 2, y - h, (z0 + z1) / 2, parent);
  const pull = (x, y, z, len, horiz, parent, mat) => { const g = group('pull', x, y, z, parent);
    mesh(horiz ? cylX(0.75, len) : new THREE.CylinderGeometry(0.75, 0.75, len, 20), mat || bright, 0, 0, 3.4, g);
    for (const s of [-1, 1]) mesh(cylZ(0.5, 3.4, 14), bright, horiz ? s * (len / 2 - 2.5) : 0, horiz ? 0 : s * (len / 2 - 2.5), 1.7, g); return g; };
  const Y = V3(0, 1, 0), v1 = V3(0, 0, 0);
  const rod = (r, mat, parent) => mesh(new THREE.CylinderGeometry(r, r, 1, 18), mat, 0, 0, 0, parent);
  const stretch = (m, a, b) => { v1.subVectors(b, a); const l = v1.length(); m.scale.set(1, l, 1); m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, v1.normalize()); };

  const root = group('omegaGrill'), cabinet = group('cabinet', 0, 0, 0, root), roof = group('roof', 0, 0, 0, root);

  // ==========================================================================
  // CARCASS
  // ==========================================================================
  const carcass = group('carcass', 0, 0, 0, cabinet);
  sideWall(-HW + 1.5, 3, PLINTH, TOP, -HD, FRONT, steelV, carcass);
  sideWall(HW - 1.5, 3, PLINTH, TOP, -HD, FRONT, steelV, carcass);
  face(-HW + 1, HW - 1, PLINTH, TOP - 0.5, -HD + 2, 2, steelV, carcass);
  deck(-HW, HW, -HD, HD, TOP + 0.4, 2.6, steelH, carcass, 1.2, 0.8);
  deck(-HW + 1, HW - 1, -HD + 1, FRONT, PLINTH + 2, 2, inner, carcass);
  face(-HW + 4, HW - 4, 3, PLINTH, HD - 8, 1.5, shadow, carcass);              // recessed plinth
  sideWall(DIV2, 2.4, PLINTH, TOP - 2, -HD + 2, FRONT, inner, carcass);
  sideWall(DIV1, 2.4, PLINTH, COUNTER, -HD + 2, FRONT, inner, carcass);
  sideWall(DIV1, 1.6, COUNTER, 132, -HD + 2, 24, steelV, carcass);               // heat shield between prep and fire
  const feet = group('feet', 0, 0, 0, cabinet);
  for (const x of [-108, -36, 36, 108]) for (const z of [-24, 22]) { mesh(new THREE.CylinderGeometry(1.5, 1.5, PLINTH, 18), bright, x, PLINTH / 2, z, feet); mesh(new THREE.CylinderGeometry(3.4, 3.8, 1.6, 28), dark, x, 0.8, z, feet); }
  const backWall = group('backWall', 0, 0, 0, cabinet);
  face(-HW + 3, DIV2 - 1, COUNTER, TOP - 3, -HD + 3.2, 1, inner, backWall);
  for (const x of [-HW + 6, DIV2 - 4]) for (const y of [102, 150, 196]) mesh(cylZ(0.45, 0.3, 12), bright, x, y, -HD + 3.4, backWall);

  // ==========================================================================
  // LOWER FRONT — flush doors and drawers, always in view
  // ==========================================================================
  const lowerDoors = group('lowerDoors', 0, 0, 0, cabinet), drawers = group('drawers', 0, 0, 0, lowerDoors);
  const Y0 = PLINTH + 0.5, Y1 = 90.6;
  face(-HW + 0.4, -90.4, Y0, Y1, HD, 2.6, steelV, lowerDoors); pull(-94.6, 62, HD, 40, false, lowerDoors);
  for (let i = 0; i < 3; i++) { const h = (Y1 - Y0 - 1) / 3, y = Y0 + i * (h + 0.5); face(-89.9, DIV1 - 0.4, y, y + h, HD, 2.6, steelV, drawers); pull(-75, y + h - 6, HD, 20, true, drawers); }
  face(-19.6, 4.9, Y0, Y1, HD, 2.6, steelV, lowerDoors); face(5.4, DIV2 - 0.2, Y0, Y1, HD, 2.6, steelV, lowerDoors);
  pull(1.4, 62, HD, 40, false, lowerDoors); pull(8.9, 62, HD, 40, false, lowerDoors);
  face(DIV2 + 0.3, HW - 0.4, 61, Y1, HD, 2.6, steelV, lowerDoors); pull(75, 83, HD, 62, true, lowerDoors);

  // wood store, open to the front
  const woodStore = group('woodStore', 0, 0, 0, cabinet);
  const WS = [-59.6, -20.1];
  for (const [a, b, c, d] of [[WS[0], WS[1], Y1 - 3, Y1], [WS[0], WS[1], Y0, Y0 + 3], [WS[0], WS[0] + 3, Y0, Y1], [WS[1] - 3, WS[1], Y0, Y1]]) face(a, b, c, d, HD, 2.6, steelH, woodStore, 0.3);
  face(WS[0], WS[1], Y0, Y1, -6, 1, shadow, woodStore);
  sideWall(WS[1] - 1, 1, Y0, Y1, -6, FRONT, soot, woodStore); sideWall(WS[0] + 1.4, 1, Y0, Y1, -6, FRONT, soot, woodStore);
  deck(WS[0], WS[1], -6, FRONT, Y0 + 3, 1, soot, woodStore);
  const logs = group('logs', 0, 0, 0, cabinet), rl = rng(77);
  const wedge = (r, len) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, r, 0.1, 1.75); s.lineTo(0, 0); const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 1, curveSegments: 8 }); g.translate(-r * 0.36, -r * 0.42, -len / 2); return g; };
  const endUV = (g) => { const p = g.attributes.position, u = g.attributes.uv; g.computeBoundingBox(); const b = g.boundingBox; for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i)) > (b.max.z - b.min.z) / 2 - 0.4) u.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y)); return g; };
  for (let r = 0, y = Y0 + 6.7; y < Y1 - 7; r++, y += 6.55) for (let i = 0; i < 5 - (r % 2); i++) {
    const x = WS[0] + 7.4 + i * 6.65 + (r % 2) * 3.3 + (rl() - 0.5) * 0.8, z = 11 + (rl() - 0.5) * 3, R = 3.15 + rl() * 0.4;
    if (rl() < 0.45) { const m = mesh(new THREE.CylinderGeometry(R, R * 1.04, 32, 18), [bark, ring, ring], x, y, z, logs); m.rotation.set(PI / 2, rl() * 6, 0); }
    else { const m = mesh(endUV(wedge(R * 1.75, 32)), [ring, split], x, y, z, logs); m.rotation.z = (rl() * 4 | 0) * PI / 2 + (rl() - 0.5) * 0.3; }
  }

  // ==========================================================================
  // ZONE A — PREP
  // ==========================================================================
  const counter = group('counter', 0, 0, 0, cabinet);
  const SX = -101, SZ = 1, rect = (s, cx, cy, w, h, r) => { s.moveTo(cx - w / 2 + r, cy - h / 2); s.lineTo(cx + w / 2 - r, cy - h / 2); s.absarc(cx + w / 2 - r, cy - h / 2 + r, r, -PI / 2, 0); s.lineTo(cx + w / 2, cy + h / 2 - r); s.absarc(cx + w / 2 - r, cy + h / 2 - r, r, 0, PI / 2); s.lineTo(cx - w / 2 + r, cy + h / 2); s.absarc(cx - w / 2 + r, cy + h / 2 - r, r, PI / 2, PI); s.lineTo(cx - w / 2, cy - h / 2 + r); s.absarc(cx - w / 2 + r, cy - h / 2 + r, r, PI, 1.5 * PI); };
  const top = new THREE.Shape(); rect(top, -89.3, 0.2, 56.4, 60.8, 0.6); const hole = new THREE.Path(); rect(hole, SX, -SZ, 27, 33, 3); top.holes.push(hole);
  const topG = new THREE.ExtrudeGeometry(top, { depth: 3.4, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.3, bevelOffset: -0.3, bevelSegments: 3, curveSegments: 8 }); topG.rotateX(-PI / 2);
  mesh(topG, teak, 0, COUNTER - 3.7, 0, counter);
  const sink = group('sink', SX, COUNTER - 1.2, SZ, cabinet);
  const bowl = outline(27.6, 33.6, 3.2, 8); mesh(wall(bowl, -17, 0.4, 0.5), inner, 0, 0, 0, sink);
  mesh(slab(27, 33, 0.5, 3), inner, 0, -17, 0, sink); mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.3, 28), bright, 0, -16.4, -4, sink); mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.34, 24), shadow, 0, -16.4, -4, sink);
  const faucet = group('faucet', SX, COUNTER, -21, cabinet);
  mesh(new THREE.CylinderGeometry(2.5, 2.7, 1.2, 30), bright, 0, 0.6, 0, faucet);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0, 14, 0], [0, 27, 0.5], [0, 33.5, 5], [0, 34, 12], [0, 29, 16.5], [0, 23, 17]].map((p) => V3(...p))), 70, 1.05, 16), bright, 0, 0, 0, faucet);
  mesh(new THREE.CylinderGeometry(1.35, 1.35, 4.5, 20), bright, 0, 22, 17, faucet);
  const lever = mesh(cylX(0.45, 7), bright, 4, 5, 0, faucet); lever.rotation.z = 0.25; mesh(cylX(1.1, 3), bright, 1.6, 4.4, 0, faucet);
  const cuttingBoard = group('cuttingBoard', -74, COUNTER, 6, cabinet); cuttingBoard.rotation.y = 0.05;
  mesh(slab(23, 36, 2.8, 1.6, 0.4, 0.4), teak, 0, 0, 0, cuttingBoard);
  // what is being prepped
  const lemon = M({ color: 0xe6b422, roughness: 0.5 }), tomato = MP({ color: 0xb3261a, roughness: 0.25, clearcoat: 0.6 }), leaf = M({ color: 0x3f6b2a, roughness: 0.75, side: THREE.DoubleSide }), leafD = M({ color: 0x2c4c22, roughness: 0.8, side: THREE.DoubleSide });
  for (const [x, z, r] of [[-6, -11, 0.4], [-1.4, -12.5, 1.6]]) { const m = mesh(new THREE.SphereGeometry(2.5, 24, 16), lemon, x, 5.1, z, cuttingBoard); m.scale.set(1.28, 1, 1); m.rotation.y = r; }
  for (const [x, z] of [[4.6, -11], [7.4, -6.6]]) { const m = mesh(new THREE.SphereGeometry(2.9, 28, 18), tomato, x, 5.2, z, cuttingBoard); m.scale.y = 0.84; for (let i = 0; i < 5; i++) { const l = mesh(new THREE.ConeGeometry(0.4, 1.8, 5), leafD, x + Math.cos(i * 1.26) * 0.8, 7.55, z + Math.sin(i * 1.26) * 0.8, cuttingBoard); l.rotation.set(Math.sin(i * 1.26) * 1.3, 0, -Math.cos(i * 1.26) * 1.3); } }
  const herbs = (parent, x, y, z, n, spread, len, seed) => { const r = rng(seed), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.35, 0.02, 0.5, 0, 0.12, 1, -0.35, 0.02, 0.5], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
    const im = new THREE.InstancedMesh(g, leaf, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { o.position.set((r() - 0.5) * spread, r() * spread * 0.3, (r() - 0.5) * len); o.rotation.set((r() - 0.5) * 2.2, r() * 6.3, (r() - 0.5) * 2); o.scale.setScalar(1.1 + r() * 1.3); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.position.set(x, y, z); im.castShadow = im.receiveShadow = true; parent.add(im); return im; };
  herbs(cuttingBoard, -5.5, 3, 4, 120, 5, 12, 5);
  const knife = group('knife', 3.2, 3.0, 5, cuttingBoard); knife.rotation.y = 0.35;
  { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 17); s.quadraticCurveTo(2.6, 14, 3.4, 8); s.lineTo(3.4, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); g.rotateX(-PI / 2); mesh(g, bright, -1.6, 0, 0, knife); mesh(slab(2, 11, 1.5, 0.8, 0.5, 0.5), teak, 0, 0, 5.5, knife); }
  // rail with tools, and a shelf
  const toolHooks = group('toolHooks', 0, 0, 0, cabinet);
  mesh(cylX(0.6, 46), bright, -88, 152, -25, toolHooks); for (const x of [-108, -68]) mesh(cylZ(0.45, 6), bright, x, 152, -28, toolHooks);
  const hang = (x, len, make) => { const g = group('tool', x, 151, -25, toolHooks); mesh(new THREE.TorusGeometry(0.9, 0.16, 8, 20), dark, 0, 0.2, 0, g).rotation.y = PI / 2; mesh(new THREE.CylinderGeometry(0.4, 0.4, len, 12), bright, 0, -len / 2 - 0.6, 0, g); mesh(new THREE.CylinderGeometry(0.85, 0.7, 11, 16), teak, 0, -6.5, 0, g); make(g, -len - 0.6); };
  hang(-104, 32, (g, y) => mesh(plate(7.6, 9, 0.3, 1, 0.1), bright, 0, y - 3, 0, g));
  hang(-94, 34, (g, y) => { for (const s of [-0.9, 0.9]) mesh(new THREE.CylinderGeometry(0.24, 0.08, 9, 10), bright, s, y - 3.4, 0, g); mesh(cylX(0.24, 2.2, 10), bright, 0, y + 1, 0, g); });
  hang(-84, 30, (g, y) => { const m = mesh(new THREE.SphereGeometry(3.6, 26, 14, 0, PI * 2, PI / 2, PI / 2), bright, 0, y, 1.6, g); m.material.side = THREE.DoubleSide; });
  hang(-74, 31, (g, y) => { mesh(slab(5.2, 1.8, 2.2, 0.6, 0.2, 0.2), teak, 0, y - 1.2, 0, g); const b = mesh(new THREE.ConeGeometry(2.2, 5.5, 18, 1, true), M({ color: 0xb79a68, roughness: 1 }), 0, y - 3.2, 0, g); b.scale.z = 0.5; });
  deck(-112, -64, -31, -19, 172, 1.6, teak, toolHooks);
  for (const x of [-108, -68]) mesh(plate(1.2, 7, 11, 0.3, 0.1), dark, x, 167, -25, toolHooks);
  const spice = [0x8c3a1a, 0xc98a2b, 0x4a5a2a, 0x2a2420];
  spice.forEach((c, i) => { const x = -106 + i * 7.6; mesh(new THREE.CylinderGeometry(2.6, 2.6, 6.4, 28), M({ color: c, roughness: 0.9 }), x, 175.4, -25, toolHooks); mesh(new THREE.CylinderGeometry(2.9, 2.9, 8, 28), glassC, x, 176, -25, toolHooks).castShadow = false; mesh(new THREE.CylinderGeometry(3, 3, 1.4, 28), teak, x, 180.7, -25, toolHooks); });
  mesh(new THREE.LatheGeometry([[0, 0], [3.4, 0], [3.5, .6], [3.5, 13], [1.4, 17.5], [1.2, 22], [1.45, 22.2], [1.45, 23.4], [0, 23.4]].map((p) => V2(...p)), 32), MP({ color: 0x2c3a16, roughness: 0.08, clearcoat: 1 }), -71.5, 172, -25, toolHooks);

  // ==========================================================================
  // ZONE B — BRASERO + PARRILLA on one firebrick hearth
  // ==========================================================================
  const HX0 = DIV1 + 1.4, HX1 = DIV2 - 1.4;
  const hearth = group('hearth', 0, 0, 0, cabinet);
  deck(HX0, HX1, -30, 24, HEARTH, 3, brick, hearth);
  face(HX0, HX1, HEARTH - 1, 138, -28.4, 2.2, brick, hearth, 0.3);
  mesh((() => { const g = plate(52, 40, 1.8, 0.3, 0.1); g.rotateY(PI / 2); return g; })(), brick, HX1 - 1.2, HEARTH + 20, -2, hearth);
  mesh((() => { const g = plate(52, 40, 1.8, 0.3, 0.1); g.rotateY(PI / 2); return g; })(), brick, HX0 + 1.2, HEARTH + 20, -2, hearth);
  face(HX0, HX1, 138, 140, -27.6, 3.6, bright, hearth);
  const greaseChannel = group('greaseChannel', 0, 0, 0, cabinet);
  face(HX0, HX1, HEARTH - 3, COUNTER + 1, 24.6, 1.2, steelH, greaseChannel);
  const landingLedge = group('landingLedge', 0, 0, 0, cabinet);
  deck(HX0, HX1, 24.8, FRONT + 0.4, COUNTER, 3.4, teak, landingLedge, 0.5, 0.35);

  // coals: brasero heap, a raked trail, and the bed under the grate
  const lumpG = (() => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = V3(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.82 + 0.3 * nA(v.x * 2.1 + 5, v.y * 2.1 + v.z * 1.7 + 9); p.setXYZ(i, v.x * k, v.y * k * 0.8, v.z * k); } g.computeVertexNormals(); return g; })();
  const coalSet = (name, n, seed, place, parent) => {
    const im = new THREE.InstancedMesh(lumpG, coalMat, n), o = new THREE.Object3D(), r = rng(seed), c = new THREE.Color(); im.name = name;
    for (let i = 0; i < n; i++) { const q = place(r, i); o.position.set(q[0], q[1], q[2]); o.rotation.set(r() * 6, r() * 6, r() * 6); o.scale.setScalar(q[3] * (0.75 + r() * 0.7)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); const h = clamp(q[4] * (0.45 + r() * 0.85), 0.05, 1.15); c.setRGB(h, h * 0.96, h * 0.9); im.setColorAt(i, c); }
    im.receiveShadow = true; im.castShadow = true; parent.add(im); return im;
  };
  const emberBed = group('emberBed', 0, HEARTH, 0, cabinet);
  const coals = coalSet('coals', 330, 31, (r) => { const x = -16 + r() * 42, z = -23 + r() * 43, e = Math.min(1, Math.min(x + 18, 28 - x, z + 25, 22 - z) / 9); return [x, 0.9 + r() * 2.2 * e, z, 1.45, 0.35 + 0.75 * e]; }, emberBed);
  const bed = mesh(new THREE.PlaneGeometry(42, 43), bedMat, 5, 0.25, -1.5, emberBed); bed.rotation.x = -PI / 2; bed.castShadow = false;
  coalSet('rake', 60, 8, (r) => [-26 + r() * 12, 0.8 + r() * 0.8, -14 + r() * 28, 1.2, 0.6], emberBed);

  const brasero = group('brasero', -40, HEARTH, -4, cabinet);
  coalSet('braseroCoals', 200, 5, (r) => { const a = r() * 6.3, q = Math.sqrt(r()) * 14; return [Math.cos(a) * q, 1 + (1 - q / 15) * 5 * r() + r(), Math.sin(a) * q, 1.5, 1.15 - q / 26]; }, brasero);
  const basket = group('braseroBody', 0, 0, 0, brasero);
  for (const s of [-1, 1]) { for (const y of [12, 34]) mesh(cylX(0.8, 34), iron, 0, y, s * 17, basket); for (const x of [-1, 1]) { mesh(new THREE.CylinderGeometry(1.1, 1.1, 36, 14), iron, x * 16.4, 18, s * 17, basket); if (s > 0) for (const y of [12, 34]) mesh(cylZ(0.8, 34), iron, x * 16.4, y, 0, basket); } }
  for (let i = -5; i <= 5; i++) { mesh(cylZ(0.62, 34, 12), iron, i * 3, 12, 0, basket); mesh(new THREE.CylinderGeometry(0.5, 0.5, 22, 10), iron, i * 3, 23, -17, basket); }
  const braseroLogs = group('braseroLogs', 0, 0, 0, brasero);
  for (const [x, y, z, ry, rx, R] of [[-6, 16, 0, 0.12, 0, 3.6], [5, 16, 1, -0.16, 0, 3.8], [0, 22, -1, 1.35, 0.08, 3.4], [-2, 27, 2, 0.5, 0.2, 3.1]]) { const m = mesh(new THREE.CylinderGeometry(R, R * 1.05, 30, 18), charMat, x, y, z, braseroLogs); m.rotation.set(PI / 2 + rx, 0, ry, 'YXZ'); m.rotation.y = ry; }

  // grate: V-channels on a frame, hung from a shaft and raised by the crank
  const parrilla = group('parrilla', 0, 0, 0, cabinet), grate = group('grate', 4.6, GRATE_LOW, -1.5, parrilla);
  const GW = 44, GD = 46;
  for (const s of [-1, 1]) { mesh(cylX(0.95, GW, 14), iron, 0, 0, s * GD / 2, grate); mesh(cylZ(0.95, GD, 14), iron, s * GW / 2, 0, 0, grate); }
  { const s = new THREE.Shape(); s.moveTo(-1.15, 0.9); s.lineTo(0, -0.35); s.lineTo(1.15, 0.9); s.lineTo(1.15, 0.6); s.lineTo(0, -0.7); s.lineTo(-1.15, 0.6); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: GD - 1, bevelEnabled: false }); g.translate(0, 0, -(GD - 1) / 2);
    const vm = M({ color: 0x8d8f91, metalness: 1, roughness: 0.38 }), im = new THREE.InstancedMesh(g, vm, 15), o = new THREE.Object3D(); for (let i = 0; i < 15; i++) { o.position.set(-GW / 2 + 2.2 + i * 2.83, 0.2, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.castShadow = im.receiveShadow = true; grate.add(im); }
  mesh(slab(GW, 2.4, 1.4, 0.3, 0.1), bright, 0, -2.2, GD / 2 + 0.6, grate);
  const SHAFT = 170;
  mesh(cylX(0.9, HX1 + 20), bright, (HX1 - 20) / 2, SHAFT, -1.5, parrilla);
  for (const x of [-15, 24]) mesh(cylX(2.2, 3), dark, x, SHAFT, -1.5, parrilla);
  const cables = []; for (const x of [-1, 1]) for (const z of [-1, 1]) cables.push([rod(0.2, bright, parrilla), x, z]);
  const post = group('crankPost', -20.2, COUNTER, 20, parrilla);
  mesh(new THREE.CylinderGeometry(1.2, 1.2, SHAFT - COUNTER + 3, 18), bright, 0, (SHAFT - COUNTER + 3) / 2, 0, post); mesh(cylZ(0.9, 21.5), bright, 0, SHAFT - COUNTER, -10.7, post); mesh(new THREE.CylinderGeometry(2.6, 2.6, 1, 24), bright, 0, 0.5, 0, post);
  const crank = group('crank', -20.2, 128, 24.4, parrilla);
  mesh(new THREE.TorusGeometry(9, 0.75, 14, 60), bright, 0, 0, 0, crank); mesh(cylZ(1.7, 4), dark, 0, 0, -1, crank);
  for (let i = 0; i < 3; i++) mesh(cylX(0.5, 18, 12), bright, 0, 0, 0, crank).rotation.z = i * PI / 3;
  mesh(cylZ(1.15, 5), teak, 0, 9, 3, crank);

  // ---- food --------------------------------------------------------------------
  const meatT = (a, b, seed, bars) => { const n = noise2(seed), m = noise2(seed + 1); return track(tex(paint(256, 256, (u, v) => { let k = clamp(n(u * 7, v * 7) * 0.7 + m(u * 30, v * 30) * 0.5 - 0.1, 0, 1), c = mix3(a, b, k); if (bars) { const q = Math.abs(((u * 7 + v * 1.2) % 1) - 0.5); c = mix3(c, [24, 12, 8], clamp(1 - Math.abs(q - 0.0) * 7, 0, 1) * 0.85); } return c; }), { srgb: true })); };
  const F = (map, o) => MP(Object.assign({ color: 0xffffff, map, bumpMap: map, bumpScale: 0.12, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 }, o));
  const steakM = F(meatT([74, 34, 20], [150, 84, 48], 21, true)), barkM = F(meatT([22, 12, 9], [84, 40, 24], 25, false), { bumpScale: 0.3, clearcoat: 0.25 }), ribM = F(meatT([66, 30, 19], [140, 74, 42], 29, false), { clearcoat: 0.7 }), birdM = F(meatT([140, 84, 42], [206, 148, 84], 33, false), { clearcoat: 0.6 }), sausM = F(meatT([88, 48, 32], [150, 94, 62], 37, false), { clearcoat: 0.6 });
  const fatM = M({ color: 0xd9b98c, roughness: 0.5 });
  const steak = (x, z, w, d, ry, seed) => { const g = group('steak', x, 1.0, z, grate); g.rotation.y = ry; mesh(lump(w, d, 3.2, seed, { sq: 2.2, puff: 0.18, rough: 0.16 }), steakM, 0, 0, 0, g); mesh(lump(w * 1.03, d * 1.05, 2.1, seed, { sq: 2.2, puff: 0.1, rough: 0.16 }), fatM, 0, 0.25, -0.35, g); };
  steak(-13, -10, 16, 12, 0.3, 3); steak(4, -12, 17, 12.5, -0.2, 14); steak(-12.5, 6, 15, 12, -0.4, 6);
  const sausage = (parent, pts, r, mat) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))); return mesh(tubeR(c, 30, 14, (u) => r * Math.pow(Math.max(0.0001, Math.sin(PI * clamp(u, 0.012, 0.988))), 0.3)), mat || sausM, 0, 0, 0, parent); };
  for (let i = 0; i < 4; i++) sausage(grate, [[0 + i * 4.6, 2.7, 1], [1 + i * 4.6, 2.7, 6], [0.8 + i * 4.6, 2.7, 11], [-0.4 + i * 4.6, 2.7, 16]], 1.65);
  const pepper = MP({ color: 0xa3281a, roughness: 0.3, clearcoat: 0.7 }), pepperY = MP({ color: 0xd08a1c, roughness: 0.3, clearcoat: 0.7 });
  for (const [x, z, m, s] of [[17, -14, pepper, 1], [16.5, -5.5, pepperY, 0.9]]) { const g = new THREE.SphereGeometry(4, 36, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i) / 4, k = 1 + 0.09 * Math.cos(a * 4) - 0.25 * Math.max(0, y - 0.75); p.setXYZ(i, p.getX(i) * k, p.getY(i) * 1.12 - Math.exp(-(p.getX(i) ** 2 + p.getZ(i) ** 2) / 1.6) * 1.2 * Math.sign(y), p.getZ(i) * k); } g.computeVertexNormals(); const q = mesh(g, m, x, 4.6 * s, z, grate); q.scale.setScalar(s); q.rotation.z = 0.3; mesh(new THREE.CylinderGeometry(0.45, 0.6, 2.4, 10), leafD, x - 1.4 * s, 8.4 * s, z, grate).rotation.z = 0.4; }
  const hangRack = group('hangRack', 0, 0, 0, cabinet);
  mesh(cylX(0.9, HX1 - HX0), bright, (HX0 + HX1) / 2, 186, -16, hangRack);
  const hooks = group('hooks', 0, 0, 0, cabinet);
  const hook = (x) => { mesh(new THREE.TorusGeometry(1.25, 0.2, 8, 20, PI * 1.4), dark, x, 186.1, -16, hooks).rotation.y = PI / 2; mesh(new THREE.CylinderGeometry(0.2, 0.2, 5, 8), dark, x, 182.5, -16, hooks); };
  for (const x of [-10, 0, 10, 20]) hook(x);
  for (const [x, n] of [[-10, 3], [0, 2]]) for (let i = 0; i < n; i++) { const y = 179.5 - i * 11; sausage(hooks, [[x, y, -16], [x + 1.6, y - 3.4, -15.5], [x + 1.4, y - 7.6, -16.3], [x, y - 10.8, -16]], 1.7); }
  { const b = herbs(hooks, 10, 176, -16, 160, 6, 6, 12); b.scale.set(0.8, 3.2, 0.8); b.position.y = 171; }
  const pan = group('pan', 20, 167, -16, hooks); mesh(new THREE.CylinderGeometry(6.6, 5.6, 2.8, 40), iron, 0, 0, 0, pan).rotation.x = PI / 2 ; mesh(plate(2, 13, 0.8, 0.9, 0.3), iron, 0, 10, -0.6, pan);

  // ==========================================================================
  // ZONE C — SMOKER
  // ==========================================================================
  const CX = 75, CX0 = DIV2 + 1.4, CX1 = HW - 3.2, CH0 = COUNTER + 1, CH1 = 199;
  const cookboxBody = group('cookboxBody', 0, 0, 0, cabinet);
  face(CX0, CX1, CH0, CH1, -29.6, 1.4, soot, cookboxBody); sideWall(CX0 + 1.4, 2.8, CH0, CH1, -30, 22, soot, cookboxBody); sideWall(CX1 - 1.4, 2.8, CH0, CH1, -30, 22, soot, cookboxBody);
  deck(CX0, CX1, -30, 22, CH1 + 2, 2, soot, cookboxBody);
  for (const s of [-1, 1]) deck(CX0, CX1, s < 0 ? -30 : 12, s < 0 ? -20 : 22, CH0 + 1, 2, soot, cookboxBody); // slot for the heat
  for (const [a, b, c, d] of [[CX0, CX1, CH1 - 3, CH1 + 2], [CX0, CX1, CH0 - 1, CH0 + 3], [CX0, CX0 + 3, CH0, CH1], [CX1 - 3, CX1, CH0, CH1]]) face(a, b, c, d, 24, 2, steelH, cookboxBody, 0.3); // door frame
  const baffle = group('baffle', CX, CH0 + 7, -4, cabinet); mesh(slab(70, 38, 0.8, 1, 0.2), iron, 0, 0, 0, baffle).rotation.x = DEG(-5);
  const racks = group('racks', 0, 0, 0, cabinet);
  const rackY = [118, 145, 172];
  const barG = cylZ(0.28, 46, 8);
  for (const y of rackY) {
    for (const s of [-1, 1]) { mesh(cylX(0.5, 77, 10), bright, CX, y, -4 + s * 23, racks); mesh(cylZ(0.5, 46, 10), bright, CX + s * 38.4, y, -4, racks); mesh(slab(1.6, 46, 1, 0.2), dark, CX + s * 39.4, y - 1.8, -4, racks); }
    const im = new THREE.InstancedMesh(barG, bright, 27), o = new THREE.Object3D(); for (let i = 0; i < 27; i++) { o.position.set(CX - 37 + i * 2.85, y, -4); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.castShadow = true; racks.add(im);
  }
  const ribs = (x, z, ry) => { const m = mesh(lump(34, 13, 3.4, x | 0, { sq: 3.4, puff: 0.2, rough: 0.05, bump: (a) => 0.13 * Math.cos(a * 2.5) }), ribM, x, rackY[1] + 0.4, z, racks); m.rotation.y = ry; };
  mesh(lump(42, 24, 9, 41, { sq: 2.8, puff: 0.3, rough: 0.1 }), barkM, 66, rackY[0] + 0.4, -3, racks); mesh(lump(17, 16, 12, 43, { sq: 2.2, puff: 0.5, rough: 0.14 }), barkM, 101, rackY[0] + 0.4, -4, racks);
  ribs(57, -12, 0.04); ribs(56, 5, -0.05); ribs(95, -11, -0.04); ribs(96, 5, 0.06);
  for (const [x, z, r] of [[52, -4, 0.3], [77, -5, -0.2], [100, -3, 0.15]]) { // chickens
    const g = group('bird', x, rackY[2] + 0.4, z, racks); g.rotation.y = r;
    mesh(lump(15, 19, 11, 51 + x, { sq: 2, puff: 0.6, rough: 0.05 }), birdM, 0, 0, 0, g);
    for (const s of [-1, 1]) { const d = mesh(lump(6.5, 12, 7, 60 + s, { sq: 2, puff: 0.55, rough: 0.05 }), birdM, s * 6.6, 0.4, 6.4, g); d.rotation.y = -s * 0.35; mesh(new THREE.CylinderGeometry(0.75, 0.95, 5, 12), fatM, s * 4.6, 4.2, 13.4, g).rotation.x = 1.3; const w = mesh(lump(4, 9, 4.5, 70 + s, { sq: 2, puff: 0.5, rough: 0.05 }), birdM, s * 8, 2.6, -3, g); w.rotation.y = s * 0.3; }
  }
  const cookTaskLight = group('cookTaskLight', CX, CH1 - 1, 14, cabinet); mesh(slab(60, 3, 1.2, 0.5, 0.2), dark, 0, -0.6, 0, cookTaskLight); mesh(slab(57, 1.8, 0.4, 0.5), led, 0, -0.9, 0, cookTaskLight).castShadow = false;
  // doors
  const door = (name, s) => {
    const w = (CX1 - CX0) / 2 - 0.4, y = (CH0 + CH1) / 2, h = CH1 - CH0 + 1, g = group(name, s < 0 ? CX0 + 0.2 : CX1 - 0.2, y, 24.4, cabinet), cx = -s * w / 2;
    const sh = new THREE.Shape(); rect(sh, 0, 0, w, h, 0.6); const win = new THREE.Path(); rect(win, 0, 6, w - 17, h - 36, 2.5); sh.holes.push(win);
    const eg = new THREE.ExtrudeGeometry(sh, { depth: 2.4, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelOffset: -0.25, bevelSegments: 3, curveSegments: 10 }); eg.translate(0, 0, 0.25);
    mesh(eg, steelV, cx, 0, 0, g);
    const wg = mesh(plate(w - 15.5, h - 34.5, 0.6, 3, 0.1), glassD, cx, 6, 1.5, g); wg.castShadow = false;
    const fr = new THREE.Shape(); rect(fr, 0, 0, w - 14.6, h - 33.6, 3.4); const fi = new THREE.Path(); rect(fi, 0, 0, w - 17.4, h - 36.4, 2.4); fr.holes.push(fi);
    mesh(new THREE.ExtrudeGeometry(fr, { depth: 0.5, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 10 }), dark, cx, 6, 2.75, g);
    pull(-s * (w - 3.2), 0, 2.9, h - 46, false, g, teak);
    for (const q of [-1, 1]) mesh(new THREE.CylinderGeometry(0.8, 0.8, 7, 16), bright, 0, q * (h / 2 - 14), 2.6, g);
    return [g, wg];
  };
  const [cookboxDoorL, windowL] = door('cookboxDoorL', -1), [cookboxDoorR, windowR] = door('cookboxDoorR', 1);
  { // dial thermometer on the right door
    const c = canvas(256, 256), k = c.getContext('2d'); k.fillStyle = '#f2ece0'; k.beginPath(); k.arc(128, 128, 126, 0, 7); k.fill(); k.strokeStyle = '#222'; k.fillStyle = '#222'; k.textAlign = 'center'; k.font = '600 24px Georgia';
    for (let i = 0; i <= 10; i++) { const a = PI * 0.75 + i * PI * 0.15; k.lineWidth = 5; k.beginPath(); k.moveTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); k.lineTo(128 + Math.cos(a) * 94, 128 + Math.sin(a) * 94); k.stroke(); if (i % 2 === 0) k.fillText(50 + i * 25, 128 + Math.cos(a) * 72, 136 + Math.sin(a) * 72); }
    k.font = '22px Georgia'; k.fillText('°C', 128, 200);
    const d = group('dial', -21, -38.5, 2.9, cookboxDoorR); mesh(cylZ(4.2, 1.2, 40), bright, 0, 0, 0.6, d); const f = mesh(new THREE.CircleGeometry(3.7, 40), M({ color: 0xffffff, map: track(tex(c, { srgb: true })), roughness: 0.4 }), 0, 0, 1.23, d); f.castShadow = false;
    const nd = group('needle', 0, 0, 1.35, d); mesh(plate(0.28, 3.4, 0.08, 0.1, 0.02), M({ color: 0xc23b16, roughness: 0.5 }), 0, 1.2, 0, nd); cookboxDoorR.userData.needle = nd;
  }
  // firebox below: door with a long window, logs and coals behind it
  const fireboxBelow = group('fireboxBelow', 0, 0, 0, cabinet), FY0 = Y0, FY1 = 60.4;
  { const w = HW - 0.4 - DIV2 - 0.3, h = FY1 - FY0, sh = new THREE.Shape(); rect(sh, 0, 0, w, h, 0.6); const win = new THREE.Path(); rect(win, 0, -3, 60, 21, 2.5); sh.holes.push(win);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 2.1, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelOffset: -0.25, bevelSegments: 3, curveSegments: 10 });
    const fd = group('fireboxDoor', DIV2 + 0.3 + w / 2, (FY0 + FY1) / 2, FRONT + 0.6, fireboxBelow); mesh(g, steelV, 0, 0, 0.3, fd); mesh(plate(61.5, 22.5, 0.6, 3, 0.1), glassD, 0, -3, 0.9, fd).castShadow = false;
    const fr = new THREE.Shape(); rect(fr, 0, 0, 62.4, 23.4, 3.4); const fi = new THREE.Path(); rect(fi, 0, 0, 59.6, 20.6, 2.4); fr.holes.push(fi); mesh(new THREE.ExtrudeGeometry(fr, { depth: 0.5, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 10 }), dark, 0, -3, 2.5, fd);
    pull(0, 17, 2.8, 62, true, fd, teak); }
  face(DIV2 + 2, HW - 3, FY0, 60, -20, 1, brick, fireboxBelow); deck(DIV2 + 2, HW - 3, -20, FRONT, FY0 + 4, 2, brick, fireboxBelow); deck(DIV2 + 2, HW - 3, -20, FRONT - 1, 60.4, 1, soot, fireboxBelow);
  sideWall(DIV2 + 2.4, 1.4, FY0, 60, -20, FRONT - 1, brick, fireboxBelow); sideWall(HW - 4, 1.4, FY0, 60, -20, FRONT - 1, brick, fireboxBelow);
  const fireboxEmbers = coalSet('fireboxCoals', 170, 91, (r) => [40 + r() * 70, FY0 + 5 + r() * 3.4, -8 + r() * 28, 1.7, 0.9], fireboxBelow);
  const fireboxLogs = group('fireboxLogs', 0, 0, 0, fireboxBelow);
  for (const [x, y, z, ry, R] of [[62, 23, 6, 1.45, 3.8], [88, 23, 4, 1.7, 4], [75, 29, 5, 1.52, 3.6]]) { const m = mesh(new THREE.CylinderGeometry(R, R * 1.05, 34, 18), charMat, x, y, z, fireboxLogs); m.rotation.set(PI / 2, 0, 0, 'YXZ'); m.rotation.y = ry; }
  const damper = (x, y, z, parent) => { const g = group('damper', x, y, z, parent); mesh(cylZ(3.4, 0.6, 36), dark, 0, 0, 0.3, g); const v = group('vane', 0, 0, 0.8, g); mesh(cylZ(2.9, 0.4, 36), bright, 0, 0, 0, v); for (let i = 0; i < 4; i++) mesh(cylZ(0.62, 0.45, 14), shadow, Math.cos(i * PI / 2) * 1.75, Math.sin(i * PI / 2) * 1.75, 0.02, v); mesh(plate(0.8, 2.2, 0.9, 0.3, 0.12), teak, 0, 0, 0.6, v); return v; };
  const dampers = [damper(38.2, 27, HD, fireboxBelow), damper(112, 27, HD, fireboxBelow)];
  // flue
  const cookFlue = group('cookFlue', 78, TOP, -17, cabinet);
  mesh(slab(23, 23, 1.2, 1.5, 0.3), steelH, 0, 0.4, 0, cookFlue); mesh(new THREE.CylinderGeometry(7.6, 9.4, 4, 48), bright, 0, 3.4, 0, cookFlue);
  mesh(new THREE.CylinderGeometry(7.4, 7.4, 24, 48, 1, true), M({ color: 0xc6c9cc, metalness: 1, roughness: 0.26, side: THREE.DoubleSide }), 0, 16, 0, cookFlue); for (const y of [9, 27]) mesh(new THREE.TorusGeometry(7.5, 0.4, 10, 56), bright, 0, y, 0, cookFlue).rotation.x = PI / 2;
  const flueCap = group('flueCap', 0, 33, 0, cookFlue); mesh(new THREE.ConeGeometry(11.4, 3.6, 48), bright, 0, 1.8, 0, flueCap); mesh(new THREE.CylinderGeometry(11.4, 11.4, 0.7, 48), bright, 0, -0.2, 0, flueCap); for (let i = 0; i < 3; i++) mesh(new THREE.CylinderGeometry(0.4, 0.4, 7, 10), bright, Math.cos(i * 2.09) * 6.8, -3, Math.sin(i * 2.09) * 6.8, flueCap);

  // ==========================================================================
  // FLAMES, SPARKS, SMOKE — drawn in shaders, driven by one clock
  // ==========================================================================
  const flameGeo = (list) => { const c = [], k = [], z = [], s = [], ix = []; list.forEach(([x, y, zz, w, h, seed], i) => { for (const [a, b] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { c.push(x, y, zz); k.push(a, b); z.push(w, h); s.push(seed); } const o = i * 4; ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('corner', new THREE.Float32BufferAttribute(k, 2)); g.setAttribute('size', new THREE.Float32BufferAttribute(z, 2)); g.setAttribute('seed', new THREE.Float32BufferAttribute(s, 1)); g.setIndex(ix); return g; };
  const flameMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: clockU, f: fireU },
    vertexShader: `attribute vec2 corner;attribute vec2 size;attribute float seed;uniform float f;varying vec2 q;varying float sd;void main(){q=corner;sd=seed;vec4 w=modelMatrix*vec4(position,1.);vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));w.xyz+=r*corner.x*size.x;w.y+=corner.y*size.y*(.35+.65*f);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: GLSL_NOISE + `uniform float t;uniform float f;varying vec2 q;varying float sd;void main(){float y=q.y;float n=fbm(vec2(q.x*2.6+sd*7.3,y*1.7-t*1.55-sd*3.1));float n2=fbm(vec2(q.x*6.+sd,y*3.6-t*2.7));float x=q.x*2.+(n-.47)*y*1.9+(n2-.47)*y*.7;float w=mix(.82,.10,pow(y,.75))*smoothstep(-.02,.2,y);float b=1.-smoothstep(w*.15,w,abs(x));b*=1.-smoothstep(.35,.98,y+(n-.4)*.75);b*=.55+n2*.8;b=clamp(b*f*1.1,0.,1.)*smoothstep(0.,.16,y);vec3 c=mix(vec3(.75,.07,.004),vec3(1.7,.46,.05),smoothstep(.05,.5,b));c=mix(c,vec3(2.4,1.45,.55),smoothstep(.5,1.,b)*(1.-y*.5));gl_FragColor=vec4(c*b*.36,b);
#include <tonemapping_fragment>
#include <encodings_fragment>
}` });
  const rf = rng(3), flameGroup = group('flameGroup', 0, 0, 0, cabinet), FL = [];
  for (let i = 0; i < 16; i++) FL.push([-40 + (rf() - 0.5) * 22, HEARTH + 15 + rf() * 5, -4 + (rf() - 0.5) * 22, 12 + rf() * 9, 30 + rf() * 24, rf() * 10]);
  for (let i = 0; i < 26; i++) FL.push([-13 + rf() * 36, HEARTH + 2, -20 + rf() * 36, 5 + rf() * 5, 7 + rf() * 9, rf() * 10]);
  for (let i = 0; i < 12; i++) FL.push([46 + rf() * 58, FY0 + 8, -2 + rf() * 18, 14 + rf() * 9, 22 + rf() * 8, rf() * 10]);
  const flames = new THREE.Mesh(flameGeo(FL), flameMat); flames.frustumCulled = false; flames.renderOrder = 5; flameGroup.add(flames);

  const N = 70, sp = [], ss = []; for (let i = 0; i < N; i++) { sp.push(-40 + (rf() - 0.5) * 18, HEARTH + 20, -4 + (rf() - 0.5) * 16); ss.push(rf()); }
  const sparkG = new THREE.BufferGeometry(); sparkG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sparkG.setAttribute('seed', new THREE.Float32BufferAttribute(ss, 1));
  const sparks = new THREE.Points(sparkG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: clockU, f: fireU, px: { value: 900 } },
    vertexShader: `attribute float seed;uniform float t;uniform float f;uniform float px;varying float a;void main(){float l=fract(t*(.22+seed*.25)+seed*17.);vec3 p=position;p.y+=l*(55.+seed*35.);p.x+=sin(l*7.+seed*40.)*(2.+l*7.);p.z+=cos(l*5.+seed*23.)*4.+l*l*16.;a=(1.-l)*smoothstep(0.,.08,l)*smoothstep(.4,1.,f);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=px*(.45+seed*.5)/-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying float a;void main(){float d=length(gl_PointCoord-.5);float k=smoothstep(.5,.1,d)*a;gl_FragColor=vec4(vec3(2.,.75,.16)*k,k);}` }));
  sparks.frustumCulled = false; flameGroup.add(sparks);

  const SM = []; for (let i = 0; i < 26; i++) SM.push([0, 0, 0, 1, 1, i / 26 + rf() * 0.02]);
  const smokeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: clockU, s: smokeU },
    vertexShader: `attribute vec2 corner;attribute float seed;uniform float t;varying vec2 q;varying float l;varying float sd;void main(){sd=seed;l=fract(seed+t*.075);q=vec2(corner.x*2.,corner.y*2.-1.);float r=7.+l*34.;vec3 p=position+vec3(sin(seed*31.+l*3.)*l*10.+l*l*46.,l*118.,cos(seed*19.+l*2.)*l*9.);vec4 m=modelViewMatrix*vec4(p,1.);m.xy+=q*r;gl_Position=projectionMatrix*m;}`,
    fragmentShader: GLSL_NOISE + `uniform float t;uniform float s;varying vec2 q;varying float l;varying float sd;void main(){float n=fbm(q*1.5+vec2(sd*41.,sd*17.-t*.12));float d=1.-smoothstep(.15,1.,length(q)+(n-.5)*.9);float a=d*smoothstep(0.,.07,l)*pow(1.-l,1.3)*.5*s;vec3 c=mix(vec3(.60,.50,.43),vec3(.34,.37,.43),smoothstep(0.,.55,l))*(.75+n*.5);gl_FragColor=vec4(c,a);}` });
  const smokePlume = new THREE.Mesh(flameGeo(SM), smokeMat); smokePlume.name = 'smokePlume'; smokePlume.position.set(78, TOP + 27, -17); smokePlume.frustumCulled = false; smokePlume.renderOrder = 6; cabinet.add(smokePlume);

  // light thrown by the fires, and the roof lamps
  const glow = [[-40, 118, 10, 150, 1.35], [6, 98, 4, 90, 0.95], [75, 36, 16, 60, 1.0], [75, 128, 14, 90, 0.7]].map(([x, y, z, d, k]) => { const l = new THREE.PointLight(0xff9448, 0, d, 1.6); l.color.convertSRGBToLinear(); l.position.set(x, y, z); l.userData.k = k; cabinet.add(l); return l; });

  // ==========================================================================
  // ROOFS
  // ==========================================================================
  const lids = [['lidL', -HW + 0.4, DIV2 - 0.3], ['lidR', DIV2 + 0.3, HW - 0.4]].map(([name, x0, x1]) => {
    const w = x1 - x0, g = group(name, (x0 + x1) / 2, LID_Y, HD - 0.2, roof), p = group(name.replace('lid', 'lidPanel'), 0, 0, 0, g);
    mesh(plate(w, LID_H, 1.4, 0.8, 0.35), steelV, 0, -LID_H / 2, -0.5, p);
    for (const s of [-1, 1]) mesh(plate(2.4, LID_H - 2, 2.6, 0.4, 0.2), steelH, s * (w / 2 - 1.4), -LID_H / 2, -2.2, p);
    for (const y of [-1.6, -LID_H + 1.6]) mesh(plate(w - 1, 2.4, 2.6, 0.4, 0.2), steelH, 0, y, -2.2, p);
    const n = Math.round(w / 8), rg = plate(4.4, LID_H - 7, 1.4, 1.2, 0.6); // corrugated underside
    const im = new THREE.InstancedMesh(rg, inner, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { o.position.set(-w / 2 + 7 + i * (w - 14) / (n - 1), -LID_H / 2, -1.7); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.receiveShadow = im.castShadow = true; p.add(im);
    pull(0, -LID_H + 9, 0.2, w - 34, true, p, teak);
    mesh(cylX(1.1, w - 3), dark, 0, 0.2, -1.2, g);
    const light = group(name.replace('lid', 'light'), 0, -58, -3.2, g); mesh(plate(w - 26, 4, 1, 0.8, 0.2), dark, 0, 0, 0, light); mesh(plate(w - 29, 2, 0.4, 0.8, 0.05), led, 0, 0, -0.5, light).castShadow = false;
    const spot = new THREE.SpotLight(0xffe0b4, 0, 240, 1.15, 0.9, 1.4); spot.color.convertSRGBToLinear(); spot.position.set(0, -52, -6); spot.target.position.set(0, -20, -150); g.add(spot, spot.target);
    const struts = [-1, 1].map((s) => ({ base: V3(s * (w / 2 - 3.4) + (x0 + x1) / 2, 108, FRONT - 3), at: V3(s * (w / 2 - 3.4), -35, -3.6), body: rod(1.15, dark, roof), rod: rod(0.6, bright, roof), ends: [0, 1].map(() => mesh(new THREE.SphereGeometry(1.5, 18, 12), bright, 0, 0, 0, roof)) }));
    return { g, p, light, spot, struts, w };
  });
  // Ω badge, inlaid in brass
  const bc = canvas(256, 256), bk = bc.getContext('2d'); bk.fillStyle = '#000'; bk.fillRect(0, 0, 256, 256); bk.fillStyle = '#fff'; bk.font = '600 210px Georgia, "Times New Roman", serif'; bk.textAlign = 'center'; bk.textBaseline = 'middle'; bk.fillText('Ω', 128, 138);
  const brass = M({ color: 0xe0a04e, metalness: 1, roughness: 0.3, envMapIntensity: 1.7, alphaMap: track(tex(bc)), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  const badge = mesh(new THREE.PlaneGeometry(13, 13), brass, 0, -LID_H + 28, 0.32, lids[0].p); badge.name = 'badge'; badge.castShadow = false;
  mesh(new THREE.PlaneGeometry(7, 7), brass, 40, 76, HD + 0.03, lowerDoors).castShadow = false;

  // ==========================================================================
  // Controls. Independent, clamped, idempotent.
  // ==========================================================================
  const state = { roof: 0, doors: 0, fire: 0, grate: 0.4 };
  let time = 0;
  const p0 = V3(0, 0, 0), pm = V3(0, 0, 0);
  function setRoof(r) {
    state.roof = r = clamp(r, 0, 1);
    const a = LID_OPEN * smoothstep(0, 0.9, r), on = smoothstep(0.65, 1, r);
    for (const L of lids) {
      L.g.rotation.x = a; L.g.updateMatrix(); L.spot.intensity = on * 1.5;
      for (const s of L.struts) { p0.copy(s.at).applyMatrix4(L.g.matrix); pm.lerpVectors(s.base, p0, 0.5); stretch(s.body, s.base, pm); stretch(s.rod, pm, p0); s.ends[0].position.copy(s.base); s.ends[1].position.copy(p0); }
    }
    led.emissiveIntensity = on * 1.6;
  }
  function setDoors(d) { state.doors = d = clamp(d, 0, 1); const a = DOOR_OPEN * smoothstep(0, 0.95, d); cookboxDoorL.rotation.y = -a; cookboxDoorR.rotation.y = a; relight(); }
  function setFire(f) { state.fire = f = clamp(f, 0, 1); for (const v of dampers) v.rotation.z = DEG(45) * smoothstep(0.05, 0.4, f); cookboxDoorR.userData.needle.rotation.z = DEG(135) - DEG(110) * smoothstep(0.1, 1, f); relight(); }
  function setGrate(g) {
    state.grate = g = clamp(g, 0, 1); const y = lerp(GRATE_LOW, GRATE_HIGH, g);
    grate.position.y = y; crank.rotation.z = -g * PI * 4;
    for (const [m, x, z] of cables) stretch(m, V3(x < 0 ? -15 : 24, SHAFT - 1.6, -1.5), V3(4.6 + x * GW / 2, y + 0.6, -1.5 + z * GD / 2));
  }
  function relight() {
    const f = smoothstep(0.08, 1, state.fire), k = 0.9 + 0.1 * Math.sin(time * 9.1) * Math.sin(time * 5.3 + 1) + 0.06 * Math.sin(time * 17.7);
    fireU.value = f; smokeU.value = smoothstep(0.15, 0.6, state.fire) * (1 - 0.65 * smoothstep(0, 0.9, state.doors));
    coalMat.emissiveIntensity = f * 1.9 * (0.94 + 0.06 * Math.sin(time * 2.3)); charMat.emissiveIntensity = f * 1.5 * k; bedMat.emissiveIntensity = f * 0.9;
    glow.forEach((l) => { l.intensity = f * l.userData.k * k * 2; });
    flameGroup.visible = f > 0.01; smokePlume.visible = smokeU.value > 0.01;
  }
  function update(t) { time = t; clockU.value = t; relight(); }

  setRoof(0); setDoors(0); setFire(0); setGrate(0.4);

  const parts = { root, cabinet, roof, carcass, backWall, feet, badge, lowerDoors, drawers, woodStore, logs, counter, sink, faucet, cuttingBoard, toolHooks, hearth, brasero, braseroBody: basket, braseroLogs, parrilla, grate, crank, emberBed, coals, flameGroup, greaseChannel, landingLedge, hangRack, hooks, cookboxBody, cookboxDoorL, cookboxDoorR, windowL, windowR, racks, baffle, fireboxBelow, fireboxLogs, fireboxEmbers, cookFlue, flueCap, smokePlume, cookTaskLight, lidL: lids[0].g, lidR: lids[1].g, lidPanelL: lids[0].p, lidPanelR: lids[1].p, lightL: lids[0].light, lightR: lids[1].light };

  function dispose() {
    const geos = new Set(), mats = new Set();
    root.traverse((o) => { if (o.geometry) geos.add(o.geometry); if (o.material) [].concat(o.material).forEach((m) => mats.add(m)); });
    geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); textures.forEach((t) => t.dispose());
  }

  return { root, setRoof, setDoors, setFire, setGrate, setLid: setRoof, setPod: setRoof, setStation: setRoof, update, getState: () => Object.assign({}, state), postures: POSTURES, parts, dispose, fitRadius: 190 };
}

window.createOmegaGrill = createOmegaGrill;
})();
