// caseModel.js — STOWORK "Carry-On Studio" parametric 3D model.
//
// Builds the full deployable-office rig described in SPEC.md and exposes a
// single normalized deploy parameter t ∈ [0,1] that drives every hinge, lift
// and slide. Pure scene graph: no renderer, camera or lights. Reflections come
// from scene.environment, which studio.js supplies.
//
// Coordinate frame: +X right, +Y up, +Z toward the user. 1 unit = 1 cm.
// Origin at the centre of the base footprint; table surface at y = 0.
//
// How it packs (every part below really clears its neighbours):
//   rear left    compute bay, your machine in a printed cradle
//   rear centre  four-bar lift, with the mic folded between its arms
//   rear right   battery
//   front well   keyboard + trackpad on a tray; the front panel drops to
//                become the deck the tray slides out onto
//   over the top the folded three-screen stack, then headphones in the lid
//
// Classic script: THREE is a global (vendor/three.min.js, r128). Defines one
// global, createPortableOffice(). No external assets: every texture is drawn here.
(function () {
'use strict';

const DEG = THREE.MathUtils.degToRad;
const lerp = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const PI = Math.PI;

// Eased 0→1 inside [a,b]; holds its end values outside.
function smoothstep(a, b, x) {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
}

const STAGES = [
  { t: 0.00, id: 'stowed',   label: 'Stowed',            caption: '55×35×23 cm. Airline carry-on legal.' },
  { t: 0.15, id: 'opened',   label: 'Opened',            caption: 'Lay flat, unlatch, lid swings clear.' },
  { t: 0.45, id: 'monitors', label: 'Monitors Up',       caption: 'Gas-strut lift raises the display to eye level.' },
  { t: 0.70, id: 'triptych', label: 'Triptych Deployed', caption: 'Two wings fan into a curved 3-screen array.' },
  { t: 0.85, id: 'av',       label: 'AV Boom',           caption: 'Broadcast mic + 4K camera rise to your face.' },
  { t: 1.00, id: 'ready',    label: 'Ready to Work',     caption: 'Keyboard forward. Power on. Under two minutes.' },
];

// ---- Envelope ---------------------------------------------------------------
const W = 53.2, D = 33.8, H = 23;    // shell; casters, grip and latches take it to 55 × 35
const SPLIT = 12.3;                  // base / lid parting line
const RC = 3.2;                      // plan corner radius
const PAN = 2.0;                     // height of the solid floor pan
const DECK = 11.4;                   // top of the rear deck
const BULK = 3.55;                   // z of the bulkhead behind the keyboard

// ---- Kinematics -------------------------------------------------------------
const LID_OPEN  = DEG(-108);
const FLAP_OPEN = DEG(90);
const TRAY_Z    = 10.1, TRAY_SLIDE = 6;
const WING_FOLD = DEG(180), WING_OPEN = DEG(35);
const PANEL_W = 31, PANEL_H = 19.6, PANEL_T = 0.55;
const BOOM_RISE = 11;

// Four-bar lift, solved in the YZ plane as [z, y]. The bridge pivot travels
// from A (screens flat, facing up) to B (12 cm higher, screens upright). Each
// ground pivot sits on the perpendicular bisector of its two end positions, so
// both links are rigid.
const LIFT_A = [5.4, 13.7], LIFT_B = [-8.6, 25.7];
const LINK_C = [-1.3, -2.4];         // second link's pin, in bridge space [z, y]
function groundPivot(p, q, y) {
  const k = (q[0] * q[0] + q[1] * q[1] - p[0] * p[0] - p[1] * p[1]) / 2;
  return [(k - (q[1] - p[1]) * y) / (q[0] - p[0]), y];
}
const pinAt = (piv, phi) => [
  piv[0] + LINK_C[1] * Math.sin(phi) + LINK_C[0] * Math.cos(phi),
  piv[1] + LINK_C[1] * Math.cos(phi) - LINK_C[0] * Math.sin(phi),
];
const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const G1 = groundPivot(LIFT_A, LIFT_B, 9.6);
const L1 = dist2(G1, LIFT_A);
const PIN_A = pinAt(LIFT_A, -PI / 2), PIN_B = pinAt(LIFT_B, 0);
const G2 = groundPivot(PIN_A, PIN_B, 9.0);
const L2 = dist2(G2, PIN_A);
const TH_A = Math.atan2(LIFT_A[1] - G1[1], LIFT_A[0] - G1[0]);
const TH_B = Math.atan2(LIFT_B[1] - G1[1], LIFT_B[0] - G1[0]);
function solveLift(k) {
  const th = lerp(TH_A, TH_B, k);
  const piv = [G1[0] + L1 * Math.cos(th), G1[1] + L1 * Math.sin(th)];
  let phi = lerp(-PI / 2, 0, k);
  for (let i = 0; i < 12; i++) {     // Newton: hold link 2 at its length
    const f = dist2(pinAt(piv, phi), G2) - L2;
    const df = (dist2(pinAt(piv, phi + 1e-4), G2) - L2 - f) / 1e-4;
    if (Math.abs(f) < 1e-6 || Math.abs(df) < 1e-6) break;
    phi -= clamp(f / df, -0.2, 0.2);
  }
  return { piv, phi, pin: pinAt(piv, phi) };
}

// ===========================================================================
// Geometry. Everything is built from two generators with analytic normals, so
// edges are really round and catch the light like machined parts.
// UVs are in centimetres; texture.repeat turns them into a scale.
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

function merge(list) {
  const P = [], N = [], U = [], I = [];
  let o = 0;
  for (const g of list) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, ix = g.index;
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
    if (ix) for (let i = 0; i < ix.count; i++) I.push(ix.getX(i) + o); else for (let i = 0; i < p.count; i++) I.push(i + o);
    o += p.count; g.dispose();
  }
  return geoFrom(P, N, U, I);
}
const cylX = (r, l, seg) => { const g = new THREE.CylinderGeometry(r, r, l, seg || 24); g.rotateZ(PI / 2); return g; };
const cylZ = (r, l, seg) => { const g = new THREE.CylinderGeometry(r, r, l, seg || 24); g.rotateX(PI / 2); return g; };

// ===========================================================================
// Textures, all drawn at load.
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

function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
const SANS = '-apple-system, "SF Pro Text", "Helvetica Neue", Arial, sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, monospace';

// What is on each screen: a working day, not a placeholder.
function screenCanvas(kind) {
  const w = 1280, h = 810, c = canvas(w, h), g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#24506b'); bg.addColorStop(0.45, '#17324a'); bg.addColorStop(1, '#3a2a35');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const glow = g.createRadialGradient(w * 0.8, h * 1.05, 40, w * 0.8, h * 1.05, w * 0.75);
  glow.addColorStop(0, 'rgba(236,158,88,.75)'); glow.addColorStop(1, 'rgba(236,158,88,0)');
  g.fillStyle = glow; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(10,14,19,.55)'; g.fillRect(0, 0, w, 30);
  g.fillStyle = '#fff'; g.font = '600 16px ' + SANS;
  g.fillText('STOWORK', 22, 21);
  g.font = '15px ' + SANS; g.fillStyle = 'rgba(255,255,255,.82)';
  ['File', 'Edit', 'View', 'Window'].forEach((m, i) => g.fillText(m, 122 + i * 62, 21));
  g.textAlign = 'right'; g.fillText('Tue 9:41', w - 20, 21); g.textAlign = 'left';

  const win = (x, y, ww, hh, title, dark) => {
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 40; g.shadowOffsetY = 16;
    rr(g, x, y, ww, hh, 14); g.fillStyle = dark ? '#12171d' : '#f7f4ef'; g.fill(); g.restore();
    g.save(); rr(g, x, y, ww, hh, 14); g.clip();
    g.fillStyle = dark ? '#1c232b' : '#e9e4db'; g.fillRect(x, y, ww, 40); g.restore();
    ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.arc(x + 22 + i * 22, y + 20, 6.5, 0, 7); g.fill(); });
    g.fillStyle = dark ? '#8d99a6' : '#6d675d'; g.font = '600 15px ' + SANS; g.textAlign = 'center'; g.fillText(title, x + ww / 2, y + 26); g.textAlign = 'left';
  };
  if (kind === 'left') {
    win(46, 66, 720, 690, 'deploy — zsh', true);
    g.font = '18px ' + MONO;
    [['#9ad29a', '~/stowork $ deploy --stage ready'], ['#8593a1', 'unlatch, lid back ............ 0:12'], ['#8593a1', 'lift +12 cm, screens up ...... 0:40'],
      ['#8593a1', 'wings out 35°, triptych ...... 1:02'], ['#8593a1', 'mic + 4K camera .............. 1:18'], ['#e6a15c', 'keyboard out, power on ....... 1:45'],
      ['#d9e4ec', ''], ['#d9e4ec', 'three displays @ 2560×1600'], ['#d9e4ec', 'camera at eye level'], ['#9ad29a', 'ready in 105 s'], ['#d9e4ec', ''], ['#9ad29a', '~/stowork $ git log --oneline -6'],
      ['#c7b28a', '8c1f0e2 lift: rigid second link'], ['#c7b28a', '41ab7d9 tray: slide 6 cm'], ['#c7b28a', 'e07c5b1 cradle: mini, 36 mm pocket'], ['#c7b28a', '2d9f4a6 bay: blind-mate block'],
      ['#c7b28a', '9be3310 wings: stagger the fold'], ['#c7b28a', '0f62c84 first fold'], ['#9ad29a', '~/stowork $ ▊']].forEach((l, i) => { g.fillStyle = l[0]; g.fillText(l[1], 74, 142 + i * 32); });
    win(800, 66, 434, 420, 'Today', false);
    [['9:00', 'Stand-up', '#3f7ea6'], ['10:30', 'Client review', '#e08a3c'], ['12:00', 'Lunch', '#8aa35a'], ['14:00', 'Design crit', '#a35a7f'], ['16:40', 'Flight home', '#3f7ea6']].forEach((e, i) => {
      const y = 128 + i * 68; g.fillStyle = '#8c857a'; g.font = '16px ' + SANS; g.fillText(e[0], 826, y + 26);
      rr(g, 890, y, 316, 52, 8); g.fillStyle = e[2] + '33'; g.fill(); g.fillStyle = e[2]; g.fillRect(890, y, 5, 52);
      g.fillStyle = '#2b2722'; g.font = '600 18px ' + SANS; g.fillText(e[1], 910, y + 32);
    });
    win(800, 516, 434, 240, 'Notes', false);
    g.fillStyle = '#4b463e'; g.font = '18px ' + SANS;
    ['Ask about the late checkout', 'Send the revised quote', 'Print a cradle for the studio'].forEach((s, i) => { g.strokeStyle = '#b5ad9f'; g.lineWidth = 2; g.strokeRect(828, 582 + i * 46, 18, 18); g.fillText(s, 862, 598 + i * 46); });
  } else if (kind === 'center') {
    win(60, 58, 1160, 690, 'Proposal — Q1 rollout', false);
    g.fillStyle = '#efeae1'; g.fillRect(60, 98, 210, 636);
    g.font = '16px ' + SANS;
    ['Summary', 'Scope', 'Timeline', 'Budget', 'Risks', 'Appendix'].forEach((s, i) => {
      if (i === 2) { rr(g, 74, 188 + 0, 182, 36, 8); g.fillStyle = '#e08a3c'; g.fill(); }
      g.fillStyle = i === 2 ? '#fff' : '#5a544a'; g.fillText(s, 92, 132 + i * 40);
    });
    g.fillStyle = '#221f1a'; g.font = '700 40px ' + SANS; g.fillText('Timeline', 318, 168);
    g.fillStyle = '#6d675d'; g.font = '19px ' + SANS;
    g.fillText('Four workstreams, twelve weeks. The pilot site goes first,', 318, 208);
    g.fillText('then two regions in parallel.', 318, 236);
    const rows = [['Discovery', 0, 3, '#3f7ea6'], ['Pilot site', 2, 4, '#e08a3c'], ['Region north', 5, 5, '#8aa35a'], ['Region south', 6, 5, '#8aa35a'], ['Handover', 10, 2, '#a35a7f']];
    for (let i = 0; i <= 12; i++) { g.fillStyle = '#e3ddd2'; g.fillRect(470 + i * 58, 276, 1.5, 270); if (i < 12) { g.fillStyle = '#a19a8d'; g.font = '14px ' + SANS; g.fillText('W' + (i + 1), 484 + i * 58, 292); } }
    rows.forEach((r, i) => { const y = 312 + i * 46; g.fillStyle = '#3d3830'; g.font = '17px ' + SANS; g.fillText(r[0], 318, y + 20); rr(g, 472 + r[1] * 58, y, r[2] * 58 - 6, 28, 7); g.fillStyle = r[3]; g.fill(); });
    [['Budget', '$248k'], ['Sites', '14'], ['Team', '9'], ['Start', '12 Jan']].forEach((k, i) => {
      rr(g, 318 + i * 220, 580, 204, 118, 12); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#e3ddd2'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#8c857a'; g.font = '16px ' + SANS; g.fillText(k[0], 338 + i * 220, 614);
      g.fillStyle = '#221f1a'; g.font = '700 36px ' + SANS; g.fillText(k[1], 338 + i * 220, 664);
    });
  } else {
    win(46, 58, 1188, 700, 'Operations', true);
    [['Uptime', '99.98%', '#9ad29a'], ['Median latency', '12 ms', '#e6a15c'], ['Requests / s', '4.1k', '#7fc4ea'], ['Open issues', '7', '#e6a15c']].forEach((k, i) => {
      const x = 74 + i * 286; rr(g, x, 120, 268, 118, 12); g.fillStyle = '#1b222a'; g.fill();
      g.fillStyle = '#8593a1'; g.font = '17px ' + SANS; g.fillText(k[0], x + 20, 154); g.fillStyle = k[2]; g.font = '700 40px ' + SANS; g.fillText(k[1], x + 20, 208);
    });
    rr(g, 74, 258, 744, 470, 12); g.fillStyle = '#1b222a'; g.fill();
    for (let i = 0; i < 5; i++) { g.fillStyle = '#28313b'; g.fillRect(100, 320 + i * 88, 692, 1.5); }
    [['#7fc4ea', 0.0, 0.55], ['#e6a15c', 1.7, 0.36]].forEach(([k, ph, lv]) => {
      g.beginPath();
      for (let i = 0; i <= 60; i++) { const v = lv + 0.13 * Math.sin(i * 0.19 + ph) + 0.06 * Math.sin(i * 0.61 + ph * 2) + i * 0.0035, x = 100 + i * 11.5, y = 690 - v * 380; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = k; g.lineWidth = 4; g.stroke(); g.lineTo(790, 700); g.lineTo(100, 700); g.closePath(); g.fillStyle = k + '22'; g.fill();
    });
    rr(g, 838, 258, 368, 470, 12); g.fillStyle = '#1b222a'; g.fill();
    ['fra-1', 'iad-2', 'sfo-1', 'nrt-3', 'syd-1', 'gru-1', 'ams-4'].forEach((s, i) => {
      const y = 302 + i * 60; g.fillStyle = i === 3 ? '#e6a15c' : '#6cc28a'; g.beginPath(); g.arc(868, y - 6, 7, 0, 7); g.fill();
      g.fillStyle = '#d9e4ec'; g.font = '18px ' + MONO; g.fillText(s, 890, y); rr(g, 990, y - 13, 190, 12, 6); g.fillStyle = '#2a333d'; g.fill();
      rr(g, 990, y - 13, 190 * [0.62, 0.48, 0.71, 0.93, 0.35, 0.41, 0.57][i], 12, 6); g.fillStyle = i === 3 ? '#e6a15c' : '#4f8fb8'; g.fill();
    });
  }
  return c;
}

// ---- Keyboard: a real tenkeyless layout, in key units -----------------------
const U = 1.86;
const ROWS = [
  [0, [['esc'], [0, 1], ['F1'], ['F2'], ['F3'], ['F4'], [0, .5], ['F5'], ['F6'], ['F7'], ['F8'], [0, .5], ['F9'], ['F10'], ['F11'], ['F12'], [0, .25], ['prt'], ['scr'], ['pse']]],
  [1.3, [['`'], ['1'], ['2'], ['3'], ['4'], ['5'], ['6'], ['7'], ['8'], ['9'], ['0'], ['-'], ['='], ['delete', 2], [0, .25], ['ins'], ['home'], ['pg↑']]],
  [2.3, [['tab', 1.5], ['Q'], ['W'], ['E'], ['R'], ['T'], ['Y'], ['U'], ['I'], ['O'], ['P'], ['['], [']'], ['\\', 1.5], [0, .25], ['del'], ['end'], ['pg↓']]],
  [3.3, [['caps', 1.75], ['A'], ['S'], ['D'], ['F'], ['G'], ['H'], ['J'], ['K'], ['L'], [';'], ["'"], ['return', 2.25]]],
  [4.3, [['shift', 2.25], ['Z'], ['X'], ['C'], ['V'], ['B'], ['N'], ['M'], [','], ['.'], ['/'], ['shift', 2.75], [0, 1.25], ['↑']]],
  [5.3, [['ctrl', 1.25], ['opt', 1.25], ['cmd', 1.25], ['', 6.25], ['cmd', 1.25], ['opt', 1.25], ['fn', 1.25], ['ctrl', 1.25], [0, .25], ['←'], ['↓'], ['→']]],
];
const KB_W = 18.25 * U, KB_D = 6.3 * U;
const ACCENT_KEYS = { esc: 1, return: 1 };
function buildKeys() {
  const caps = [], accents = [], px = 56, c = canvas(Math.round(18.25 * px), Math.round(6.3 * px)), g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [y, keys] of ROWS) {
    let x = 0;
    for (const [name, wu] of keys) {
      const w = wu || 1;
      if (name !== 0) {
        const kw = w * U - 0.24, kd = U - 0.24;
        const geo = slab(kw, kd, 0.62, 0.24, 0.16, 0, { seg: 3, edge: 3, noBottom: true });
        const p = geo.attributes.position;                 // taper toward the top
        for (let i = 0; i < p.count; i++) { const s = 1 - 0.09 * clamp(p.getY(i) / 0.62, 0, 1); p.setX(i, p.getX(i) > 0 ? p.getX(i) - (1 - s) * kd / 2 : p.getX(i) + (1 - s) * kd / 2); p.setZ(i, p.getZ(i) * s); }
        const cx = (x + w / 2) * U - KB_W / 2, cz = (y + 0.5) * U - KB_D / 2;
        geo.translate(cx, 0, cz);
        const uv = geo.attributes.uv, n = geo.attributes.normal;
        for (let i = 0; i < p.count; i++) { const top = n.getY(i) > 0.98; uv.setXY(i, top ? p.getX(i) / KB_W + 0.5 : 0, top ? 0.5 - p.getZ(i) / KB_D : 0); }
        (ACCENT_KEYS[name] ? accents : caps).push(geo);
        g.font = (name.length > 1 ? '500 15px ' : '500 23px ') + SANS;
        g.fillText(name, (x + w / 2) * px, (y + 0.5) * px);
      }
      x += w;
    }
  }
  return { caps: merge(caps), accents: merge(accents), legend: c };
}

// ===========================================================================
/**
 * Build and return the parametric STOWORK rig.
 * @returns {{root, setDeploy, getDeploy, setHandle, stages, parts, dispose, fitRadius}}
 */
function createPortableOffice() {
  const textures = [];
  const track = (t) => { textures.push(t); return t; };
  // Hex colours below are sRGB; r128 shades in linear light and does not convert.
  const linear = (m) => { m.color.convertSRGBToLinear(); m.emissive.convertSRGBToLinear(); return m; };
  const M = (o) => linear(new THREE.MeshStandardMaterial(o));
  const MP = (o) => linear(new THREE.MeshPhysicalMaterial(o));

  // ---- materials ------------------------------------------------------------
  const grit = noiseField(128, 128, 7), felt = noiseField(128, 128, 21);
  const blastN = track(tex(normalMap(128, 128, grit, 0.35), { repeat: [0.45, 0.45] }));
  const feltN = track(tex(normalMap(128, 128, (x, y) => (felt(x, y) + felt((x + 1) % 128, y) + felt(x, (y + 1) % 128)) / 3, 1.6), { repeat: [0.3, 0.3] }));
  const layerN = track(tex(normalMap(8, 64, (x, y) => Math.abs(Math.sin(y / 64 * PI * 8)), 1.5), { repeat: [1, 0.62] }));
  const brushR = rng(5), brushRow = Array.from({ length: 256 }, () => brushR());
  const brushN = track(tex(normalMap(8, 256, (x, y) => brushRow[y], 0.16), { repeat: [0.1, 0.18] }));

  const shell    = M({ color: 0x6d747d, metalness: 0.95, roughness: 0.40, normalMap: blastN, normalScale: new THREE.Vector2(0.35, 0.35) });
  const shellLo  = M({ color: 0x4a4f57, metalness: 0.9, roughness: 0.46 });
  const amber    = M({ color: 0xe3a262, metalness: 1.0, roughness: 0.27 });
  const steel    = M({ color: 0xd2d5d9, metalness: 1.0, roughness: 0.24 });
  const alu      = M({ color: 0xc4c8cc, metalness: 1.0, roughness: 0.34, normalMap: blastN, normalScale: new THREE.Vector2(0.25, 0.25) });
  const machine  = M({ color: 0xa9adb1, metalness: 1.0, roughness: 0.5, envMapIntensity: 0.62, normalMap: blastN, normalScale: new THREE.Vector2(0.3, 0.3) });
  const panelBk  = M({ color: 0x7b828b, metalness: 0.95, roughness: 0.36, normalMap: brushN, normalScale: new THREE.Vector2(0.5, 0.5) });
  const black    = M({ color: 0x0c0d0f, metalness: 0.2, roughness: 0.55 });
  const deckMat  = M({ color: 0x42474e, metalness: 0.75, roughness: 0.48, normalMap: blastN, normalScale: new THREE.Vector2(0.3, 0.3) });
  const foam     = M({ color: 0x34363a, metalness: 0, roughness: 0.96, normalMap: feltN });
  const lining   = M({ color: 0x7a573a, metalness: 0, roughness: 0.93, normalMap: feltN });
  const rubber   = M({ color: 0x2a2c30, metalness: 0, roughness: 0.82 });
  const leather  = M({ color: 0xa8662f, metalness: 0, roughness: 0.55, normalMap: feltN, normalScale: new THREE.Vector2(0.25, 0.25) });
  const printed  = M({ color: 0xd9772a, metalness: 0, roughness: 0.62, normalMap: layerN, normalScale: new THREE.Vector2(0.9, 0.9) });
  const glass    = MP({ color: 0x3a3f46, metalness: 0.1, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.32 });
  const lens     = MP({ color: 0x05060a, metalness: 0.3, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 });
  const cable    = M({ color: 0x17181a, metalness: 0, roughness: 0.75, normalMap: feltN });
  const ledMat   = M({ color: 0x2b1a08, emissive: 0xffa24a, emissiveIntensity: 0 });
  const camLed   = M({ color: 0x08130b, emissive: 0x56e08a, emissiveIntensity: 0 });
  const chargeMat = M({ color: 0x14180f, emissive: 0xffb05c, emissiveIntensity: 0.9 });

  // Speaker and vent perforation: alpha-free dot lattice.
  const perfC = canvas(64, 64), pg = perfC.getContext('2d');
  pg.fillStyle = '#6a6e74'; pg.fillRect(0, 0, 64, 64); pg.fillStyle = '#020203';
  for (const [x, y] of [[16, 16], [48, 48]]) { pg.beginPath(); pg.arc(x, y, 11, 0, 7); pg.fill(); }
  const perfT = track(tex(perfC, { srgb: true, repeat: [2.6, 2.6] }));
  const perf = M({ color: 0x555a61, map: perfT, metalness: 0.6, roughness: 0.55 });

  const mesh = (geo, mat, x, y, z, parent) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m;
  };
  const group = (name, x, y, z, parent) => { const g = new THREE.Group(); g.name = name; g.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(g); return g; };
  // Rod between two points in its parent's space; restretched in setDeploy.
  const Y = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const rod = (r, mat, parent) => mesh(new THREE.CylinderGeometry(r, r, 1, 14), mat, 0, 0, 0, parent);
  const stretch = (m, a, b) => { v1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = v1.length(); m.scale.set(1, l, 1); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(Y, v1.normalize()); };
  const screw = (x, y, z, parent) => mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 14), steel, x, y, z, parent);

  const root = group('STOWORK_root');

  // The outline split into the part that drops (front face and both front
  // corners) and the part that stays.
  const ring = outline(W, D, RC, 12);
  const cut = D / 2 - RC;
  const front = ring.filter((p) => p.z >= cut - 1e-3), rear = ring.filter((p) => p.z <= cut + 1e-3);
  const half = front.length / 2;                          // walk the front left → right
  const frontRun = front.slice(half).concat(front.slice(1, half)).map((p, i, a) => Object.assign({}, p, { s: 0 }));
  frontRun.forEach((p, i) => { if (i) p.s = frontRun[i - 1].s + Math.hypot(p.x - frontRun[i - 1].x, p.z - frontRun[i - 1].z); });
  const wallSet = (run, y0, y1, parent, railAt) => {
    mesh(wall(run, y0, y1, 0.35), shell, 0, 0, 0, parent);
    const n = 3, gap = (y1 - y0 - 1.6) / (n + 1);          // pressed ribs
    for (let i = 1; i <= n; i++) mesh(wall(run, y0 + 0.4 + gap * i - 0.22, y0 + 0.4 + gap * i + 0.22, 0.14, 0.13), shell, 0, 0, 0, parent);
    mesh(wall(run, railAt - 0.32, railAt + 0.32, 0.62, 0.2), amber, 0, 0, 0, parent);
  };

  // ==========================================================================
  // BASE
  // ==========================================================================
  const caseBase = group('caseBase', 0, 0, 0, root);
  mesh(slab(W, D, PAN, RC, 0, 1.1, { edge: 6 }), shell, 0, 0, 0, caseBase);
  mesh(slab(W - 1, D - 1, 0.1, RC - 0.5), foam, 0, PAN, 0, caseBase);
  wallSet(rear, PAN, SPLIT, caseBase, SPLIT - 0.35);
  // Side cheeks of the front well, where the flap closes against the frame.
  for (const s of [-1, 1]) mesh(slab(0.5, 0.7, SPLIT - PAN - 0.4, 0.15, 0.1), amber, s * (W / 2 - 0.45), PAN, cut - 0.35, caseBase);

  // ---- rear deck: three bays behind a bulkhead ------------------------------
  const zMid = (BULK - D / 2 + 0.4) / 2, zLen = BULK + D / 2 - 0.4;
  const bulk = group('bulkhead', 0, 0, BULK, caseBase);
  mesh(plate(W - 0.9, DECK - PAN, 0.5, 0.3, 0.12), deckMat, 0, (DECK + PAN) / 2, 0, bulk);
  for (const s of [-1, 1]) {                               // speakers face the user
    mesh(plate(17.4, 5.0, 0.24, 2.4, 0.1), shellLo, s * 16.2, 7.6, 0.3, bulk);
    mesh(plate(16.6, 4.2, 0.2, 2.0, 0.05), perf, s * 16.2, 7.6, 0.42, bulk);
  }
  const portPlate = mesh(plate(11.6, 3.6, 0.2, 0.7, 0.06), shellLo, 0, 7.6, 0.3, bulk);
  for (const [x, w, h] of [[-4.2, 0.95, 0.36], [-2.6, 0.95, 0.36], [-0.9, 1.35, 0.6], [1.0, 1.35, 0.6]]) {
    mesh(plate(w + 0.3, h + 0.3, 0.12, 0.25, 0.04), steel, x, 0, 0.1, portPlate);
    mesh(plate(w, h, 0.14, 0.18, 0.02), black, x, 0, 0.12, portPlate);
  }
  const powerRing = mesh(new THREE.TorusGeometry(0.72, 0.12, 10, 32), ledMat, 4.1, 0, 0.16, portPlate);
  powerRing.name = 'powerLED';
  mesh(cylZ(0.58, 0.2), steel, 4.1, 0, 0.12, portPlate);

  // deck plate = frame around three openings
  const BAY_X = -16.05, BATT_X = 16.05, BAY_W = 20.4, BAY_D = 19.6;
  const deckShape = new THREE.Shape();
  const rect = (s, cx, cy, w, h, r) => { s.moveTo(cx - w / 2 + r, cy - h / 2); s.lineTo(cx + w / 2 - r, cy - h / 2); s.absarc(cx + w / 2 - r, cy - h / 2 + r, r, -PI / 2, 0); s.lineTo(cx + w / 2, cy + h / 2 - r); s.absarc(cx + w / 2 - r, cy + h / 2 - r, r, 0, PI / 2); s.lineTo(cx - w / 2 + r, cy + h / 2); s.absarc(cx - w / 2 + r, cy + h / 2 - r, r, PI / 2, PI); s.lineTo(cx - w / 2, cy - h / 2 + r); s.absarc(cx - w / 2 + r, cy - h / 2 + r, r, PI, 1.5 * PI); };
  rect(deckShape, 0, 0, W - 0.9, zLen, 0.5);
  for (const [x, w] of [[BAY_X, BAY_W], [0, 10.2], [BATT_X, BAY_W]]) { const h = new THREE.Path(); rect(h, x, 0, w, BAY_D, 0.9); deckShape.holes.push(h); }
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, { depth: 0.4, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelOffset: -0.08, bevelSegments: 2, curveSegments: 6 });
  deckGeo.rotateX(-PI / 2);
  mesh(deckGeo, deckMat, 0, DECK - 0.45, zMid, caseBase);
  for (const x of [-26, -5.45, 5.45, 26]) for (const dz of [-9, 0, 9]) if (Math.abs(x) < 20) screw(x, DECK + 0.04, zMid + dz, caseBase);
  for (const x of [-5.5, 5.5]) mesh(slab(0.35, zLen - 0.4, DECK - PAN - 0.5, 0.1), black, x, PAN, zMid, caseBase); // bay dividers

  // ---- compute bay: machine in a printed cradle -----------------------------
  const computeBay = group('computeBay', BAY_X, PAN, zMid, caseBase);
  mesh(plate(12, 3.4, 1.0, 0.4, 0.1), black, 0, 3, -9.2, computeBay);   // blind-mate block
  const computeCradle = group('computeCradle', 0, 0, 0, computeBay);
  const cr = outline(20.0, 19.2, 3.6, 10);
  mesh(wall(cr, 0.1, 8.7, 0.7), printed, 0, 0, 0, computeCradle);
  mesh(wall(cr, 8.4, 9.75, 1.5, 0), printed, 0, 0, 0, computeCradle);   // lip that locates the machine
  mesh(slab(19.4, 18.6, 3.6, 3.3, 0.1), printed, 0, 0.1, 0, computeCradle);
  const latchA = group('cradleLatch', 0, 9.8, 9.0, computeCradle);      // quarter-turn latch
  mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.35, 24), amber, 0, 0.1, 0, latchA);
  mesh(slab(1.9, 0.42, 0.42, 0.2, 0.1), amber, 0, 0.2, 0, latchA);
  const computeDevice = group('computeDevice', 0, 3.7, 0, computeBay);  // your machine, generic
  mesh(slab(17.0, 16.3, 5.7, 3.0, 0.45, 0.3, { seg: 14, edge: 7 }), machine, 0, 0.3, 0, computeDevice);
  mesh(slab(16.2, 15.5, 0.4, 2.6), black, 0, 0, 0, computeDevice);
  const devLed = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 14), camLed, 6.4, 6.02, 6.2, computeDevice);

  // ---- battery ---------------------------------------------------------------
  const batteryBlock = group('batteryBlock', BATT_X, PAN, zMid, caseBase);
  mesh(slab(19.8, 18.9, DECK - PAN - 0.5, 0.8, 0.35), shellLo, 0, 0, 0, batteryBlock);
  const bt = DECK - PAN - 0.5;
  for (let i = 0; i < 7; i++) mesh(slab(15.6, 0.5, 0.22, 0.25, 0.1), deckMat, 0, bt, -7.2 + i * 1.35, batteryBlock);
  mesh(slab(12, 4.2, 0.14, 0.9, 0.05), black, 0, bt, 5.6, batteryBlock);  // recess and pull
  const pull = mesh(slab(10, 1.7, 0.45, 0.8, 0.18), leather, 0, bt + 0.12, 5.6, batteryBlock);
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 18), steel, s * 4.1, 0.48, 0, pull);
  for (let i = 0; i < 5; i++) mesh(slab(0.8, 0.26, 0.08, 0.12, 0.03), chargeMat, 5.0 + i * 1.05, bt + 0.0, 8.5, batteryBlock);

  // ---- casters and handle: it stands on its left end ------------------------
  const caster = (x, y, z, parent) => {
    const g = group('caster', x, y, z, parent);
    mesh(cylX(2.5, 0.5, 32), shellLo, -0.95, 0, 0, g);
    mesh(cylX(1.1, 1.3, 20), steel, -0.2, 0, 0, g);
    for (const s of [-1, 1]) {
      const w = mesh(new THREE.TorusGeometry(1.25, 0.5, 12, 30), rubber, -0.35, 0.3, s * 0.62, g); w.scale.z = 0.8;
      mesh(cylZ(0.95, 0.5, 24), amber, -0.35, 0.3, s * 0.62, g);
    }
    return g;
  };
  for (const s of [-1, 1]) caster(-W / 2 + 1.1, 4.0, s * 12.6, caseBase);
  const handleBase = group('handle', W / 2, 7.0, 0, caseBase);
  const hp = plate(24.5, 4.6, 0.3, 1.2, 0.1); hp.rotateY(PI / 2); mesh(hp, shellLo, 0.12, 0, 0, handleBase);
  const handleOut = group('handleOut', 0, 0, 0, handleBase), handleMid = group('handleMid', 0, 0, 0, handleBase);
  for (const s of [-1, 1]) {
    mesh(cylX(0.62, 24, 18), steel, -11.9, 0, s * 9, handleOut);
    mesh(cylX(0.82, 24, 18), shellLo, -12.0, 0, s * 9, handleMid);
  }
  mesh(cylZ(0.72, 21, 24), rubber, 0.2, 0, 0, handleOut);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.74, 20, 14), amber, 0.2, 0, s * 10.4, handleOut);
  handleOut.children.concat(handleMid.children).forEach((m) => { m.userData.handle = true; });
  const setHandle = (k) => { handleMid.position.x = 21 * clamp(k, 0, 1); handleOut.position.x = 42 * clamp(k, 0, 1); handleMid.visible = k > 0.01; for (const m of handleOut.children) if (m.geometry.type === 'CylinderGeometry' && m.material === steel) m.visible = k > 0.01; };

  // ==========================================================================
  // FLAP — the front panel. Drops flat and carries the keyboard tray.
  // ==========================================================================
  const flap = group('flap', 0, 1.25, D / 2 - 0.45, caseBase);
  const flapIn = group('flapIn', 0, -1.25, -(D / 2 - 0.45), flap);
  wallSet(frontRun, PAN + 0.02, SPLIT, flapIn, SPLIT - 0.35);
  mesh(plate(W - 2 * RC - 0.4, SPLIT - PAN - 1.6, 0.16, 0.6, 0.05), foam, 0, (SPLIT + PAN) / 2 - 0.3, D / 2 - 0.42, flapIn);
  for (const x of [-17, 17]) mesh(cylZ(0.9, 0.5), rubber, x, 7.4, D / 2 + 0.2, flapIn);

  // ---- keyboard tray ---------------------------------------------------------
  const keyboardTray = group('keyboardTray', 0, PAN + 0.15, TRAY_Z, caseBase);
  mesh(slab(52.2, 12.8, 0.55, 0.9, 0.12, 0.12), deckMat, 0, 0, 0, keyboardTray);
  for (const s of [-1, 1]) mesh(slab(0.4, 11, 0.36, 0.1), steel, s * 25.4, -0.14, -0.6, keyboardTray);
  const KB_X = -8.4;
  const keyboard = group('keyboard', KB_X, 0.55, 0, keyboardTray);
  mesh(slab(35.4, 12.6, 0.75, 1.0, 0.18, 0.1), shellLo, 0, 0, 0, keyboard);
  mesh(slab(KB_W + 0.3, KB_D + 0.3, 0.06, 0.3), black, 0, 0.74, 0, keyboard);
  const keys = buildKeys(), legendT = track(tex(keys.legend, {}));
  const capMat = M({ color: 0x3a3d43, metalness: 0.05, roughness: 0.6, emissive: 0xffffff, emissiveMap: legendT, emissiveIntensity: 0.4 });
  const capAcc = M({ color: 0xc9762c, metalness: 0.05, roughness: 0.55, emissive: 0xffffff, emissiveMap: legendT, emissiveIntensity: 0.4 });
  mesh(keys.caps, capMat, 0, 0.88, 0, keyboard);
  mesh(keys.accents, capAcc, 0, 0.88, 0, keyboard);
  // The pad sits flat all the time; nothing to flip.
  const trackpad = group('trackpad', 18.0, 0.55, 0, keyboardTray);
  mesh(slab(16, 11, 0.7, 1.1, 0.12, 0.05), alu, 0, 0, 0, trackpad);
  mesh(slab(15.7, 10.7, 0.06, 0.95, 0.03), glass, 0, 0.7, 0, trackpad);

  // ==========================================================================
  // LID — hinged at the rear edge; headphones and leads in fitted foam.
  // ==========================================================================
  const HINGE_Z = -D / 2 + 0.2;
  const lid = group('lid', 0, SPLIT, HINGE_Z, root);
  const lidIn = group('lidIn', 0, 0, -HINGE_Z, lid);
  const LH = H - SPLIT;
  wallSet(ring, 0.02, LH - 1.6, lidIn, 0.35);
  const dome = slab(W, D, 1.6, RC, 1.6, 0, { edge: 8, seg: 12, noBottom: true });
  mesh(dome, shell, 0, LH - 1.6, 0, lidIn);
  for (let i = -4; i <= 4; i++) mesh(slab(W - 9, 0.95, 0.34, 0.46, 0.26, 0, { edge: 5 }), shell, 0, LH - 0.12, i * 3.0, lidIn); // pressed ribs
  // riveted corner guards
  for (let q = 0; q < 4; q++) {
    const i0 = 1 + q * 13, run = ring.slice(i0, i0 + 13);
    mesh(wall(run, 0.9, LH - 1.5, 0.12, 0.3), shellLo, 0, 0, 0, lidIn);
    const p = run[6]; for (const y of [1.8, LH - 2.4]) { const s = mesh(new THREE.SphereGeometry(0.3, 14, 10), steel, p.x + p.nx * 0.28, y, p.z + p.nz * 0.28, lidIn); s.scale.setScalar(0.85); }
  }
  // foam insert with cut-outs
  const FOAM_Y = 3.4, foamShape = new THREE.Shape();
  rect(foamShape, 0, 0, W - 1.0, D - 1.0, RC - 0.4);
  const phonesHole = new THREE.Path(); rect(phonesHole, -9.5, 0, 25, 24, 7); foamShape.holes.push(phonesHole);
  const kitHole = new THREE.Path(); rect(kitHole, 14.5, 4.6, 16, 14, 1.6); foamShape.holes.push(kitHole);
  const kitHole2 = new THREE.Path(); rect(kitHole2, 14.5, -8.6, 16, 7, 1.6); foamShape.holes.push(kitHole2);
  const foamGeo = new THREE.ExtrudeGeometry(foamShape, { depth: LH - 0.7 - FOAM_Y, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelOffset: -0.25, bevelSegments: 3, curveSegments: 8 });
  foamGeo.rotateX(-PI / 2);
  mesh(foamGeo, foam, 0, FOAM_Y, 0, lidIn);
  mesh(slab(W - 1.4, D - 1.4, 0.2, RC - 0.6), lining, 0, LH - 0.95, 0, lidIn);

  const headphoneCradle = group('headphoneCradle', -9.5, LH - 1.1, 0, lidIn);
  headphoneCradle.rotation.x = PI;                         // +Y now points out of the lid
  const headphones = group('headphones', 0, 0, 0, headphoneCradle);
  const bandPts = []; for (let i = 0; i <= 28; i++) { const a = PI * i / 28; bandPts.push(new THREE.Vector3(Math.cos(a) * 9.6, 2.0, -1.5 - Math.sin(a) * 8.6)); }
  const bandCurve = new THREE.CatmullRomCurve3(bandPts);
  const pad = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bandPts.slice(6, 23)), 40, 0.95, 12), leather, 0, 0, 0, headphones); pad.scale.y = 1;
  mesh(new THREE.TubeGeometry(bandCurve, 60, 0.42, 10), steel, 0, 0.2, -0.75, headphones);
  for (const s of [-1, 1]) {
    const cup = group('cup', s * 7.8, 0, 3.4, headphones);
    mesh(slab(8.2, 9.4, 2.6, 4.0, 0.9, 0.7, { seg: 14 }), shellLo, 0, 0, 0, cup);
    const pd = mesh(new THREE.TorusGeometry(2.9, 1.15, 16, 40), rubber, 0, 2.9, 0, cup); pd.rotation.x = PI / 2; pd.scale.y = 1.18;
    mesh(slab(4.2, 5.4, 0.1, 2.0), foam, 0, 2.7, 0, cup);
    mesh(slab(0.8, 5.6, 1.0, 0.3, 0.2), amber, s * 4.0, 1.4, -1.9, cup);
  }
  // charger and a coiled lead
  const kit = group('kit', 14.5, LH - 1.0, 0, lidIn); kit.rotation.x = PI;
  mesh(slab(6.2, 6.2, 2.9, 1.1, 0.5, 0.3), alu, -3.6, 0, 4.6, kit);
  for (const s of [-1, 1]) mesh(slab(0.7, 0.16, 1.5, 0.06), steel, -3.6 + s * 0.65, 2.9, 4.6, kit);
  for (let i = 0; i < 3; i++) { const c = mesh(new THREE.TorusGeometry(2.5 - (i % 2) * 0.3, 0.32, 10, 36), cable, 3.6, 0.5 + i * 0.62, 4.6, kit); c.rotation.x = PI / 2; }
  mesh(slab(1.4, 6.2, 2.5, 0.3, 0.15), leather, 3.6, 0, 4.6, kit).scale.set(0.7, 1, 1);
  mesh(slab(14, 5, 1.7, 0.8, 0.5, 0.3), leather, 0, 0, -8.6, kit);    // leather pouch
  mesh(slab(12.6, 0.3, 0.1, 0.12), steel, 0, 1.7, -7.4, kit);

  for (const s of [-1, 1]) caster(-W / 2 + 1.1, LH - 4.0, s * 12.6, lidIn);
  // carry handle on the front of the lid
  const carry = group('carry', 0, 4.9, D / 2 + 0.1, lidIn);
  for (const s of [-1, 1]) { mesh(plate(1.8, 2.6, 0.5, 0.4, 0.14), amber, s * 7.2, 0, 0.15, carry); mesh(cylX(0.26, 2.2, 14), steel, s * 7.0, 0, 0.42, carry); }
  const strapC = new THREE.CatmullRomCurve3([[-6.7, 0, 0.4], [-5.4, 0, 0.5], [-2.5, 0, 0.56], [2.5, 0, 0.56], [5.4, 0, 0.5], [6.7, 0, 0.4]].map((p) => new THREE.Vector3(...p)));
  const strapGeo = new THREE.TubeGeometry(strapC, 40, 0.36, 14); strapGeo.scale(1, 2.6, 1);
  mesh(strapGeo, leather, 0, 0, 0, carry);

  // latches: keeper on the flap, lever and hook on the lid
  const levers = [];
  for (const s of [-1, 1]) {
    const x = s * 16.4;
    mesh(plate(3.4, 2.2, 0.5, 0.4, 0.14), steel, x, SPLIT - 1.9, D / 2 + 0.2, flapIn);
    mesh(plate(3.8, 3.2, 0.3, 0.5, 0.1), shellLo, x, 2.6, D / 2 + 0.22, lidIn);
    const lv = group('latch', x, 3.7, D / 2 + 0.45, lidIn);
    mesh(plate(3.0, 4.0, 0.42, 0.5, 0.16), amber, 0, -1.9, 0.12, lv);
    mesh(cylX(0.3, 3.4, 14), steel, 0, 0, 0.05, lv);
    levers.push(lv);
  }
  // hinge knuckles and a stay each side
  for (const x of [-19, 0, 19]) { mesh(cylX(0.62, 5.4, 20), steel, x, SPLIT, HINGE_Z + 0.15, root); }
  const stays = [-1, 1].map((s) => ({ s, body: rod(0.42, shellLo, root), rodm: rod(0.22, steel, root) }));

  // ==========================================================================
  // LIFT — two rigid links per side; the gas strut does the lifting.
  // ==========================================================================
  const liftMast = group('liftMast', 0, 0, 0, root);
  const linkX = [3.3, 4.35], links = [];
  const armGeo = (len, w, t) => { const p = plate(len + w, w, t, w / 2 - 0.02, 0.12); p.rotateY(-PI / 2); return p; }; // runs along Z
  for (const s of [-1, 1]) {
    const a = mesh(armGeo(L1, 1.5, 0.6), shell, s * linkX[0], 0, 0, liftMast);
    const b = mesh(armGeo(L2, 1.1, 0.5), amber, s * linkX[1], 0, 0, liftMast);
    links.push([a, b, s]);
    mesh(slab(2.4, 9.5, 3.4, 0.5, 0.2), shellLo, s * 3.9, PAN + 4.6, (G1[0] + G2[0]) / 2, liftMast);
    mesh(cylX(0.5, 2.6, 18), steel, s * 3.9, G1[1], G1[0], liftMast);
    mesh(cylX(0.5, 2.6, 18), steel, s * 3.9, G2[1], G2[0], liftMast);
  }
  const crossBar = mesh(cylX(0.4, 6.4, 16), steel, 0, 0, 0, liftMast);
  const strutB = rod(0.62, black, liftMast), strutR = rod(0.3, steel, liftMast);

  const liftAssembly = group('liftAssembly', 0, 0, 0, root);
  const monitorBridge = group('monitorBridge', 0, 0, 0, liftAssembly);
  mesh(cylX(0.62, 9.6, 20), steel, 0, 0, 0, monitorBridge);
  for (const s of [-1, 1]) {
    mesh(plate(0.7, 9.5, 1.0, 0.3, 0.12), shellLo, s * 2.55, 2.2, -0.75, monitorBridge);
    mesh(plate(0.6, 4.2, 1.3, 0.28, 0.1), shellLo, s * 4.95, -1.2, -0.8, monitorBridge);
  }
  mesh(cylX(0.34, 10.4, 16), steel, 0, LINK_C[1], LINK_C[0], monitorBridge);
  mesh(plate(11, 8, 0.5, 0.8, 0.14), shellLo, 0, 6.4, -0.55, monitorBridge);

  // ---- panels ----------------------------------------------------------------
  const PC = 0.75 + PANEL_H / 2;                            // panel centre above the pivot
  const screenMats = [];
  const panel = (kind, parent, x, y, z, badge) => {
    const g = group('panel_' + kind, x, y, z, parent);
    mesh(plate(PANEL_W, PANEL_H, PANEL_T, 0.8, 0.14, { seg: 8 }), panelBk, 0, 0, 0, g);
    mesh(plate(PANEL_W - 0.16, PANEL_H - 0.16, 0.06, 0.72, 0.02, { seg: 8 }), black, 0, 0, PANEL_T / 2, g);
    const t = track(tex(screenCanvas(kind), { srgb: true }));
    const m = MP({ color: 0x020203, roughness: 0.3, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.25, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 });
    screenMats.push(m);
    const s = mesh(new THREE.PlaneGeometry(PANEL_W - 0.9, PANEL_H - 0.9), m, 0, 0, PANEL_T / 2 + 0.045, g); s.castShadow = false;
    if (badge) {
      const c = canvas(512, 96), k = c.getContext('2d'); k.fillStyle = '#fff'; k.font = '600 58px ' + SANS; k.textAlign = 'center'; k.textBaseline = 'middle';
      'STOWORK'.split('').forEach((ch, i) => k.fillText(ch, 70 + i * 62, 50));
      const b = mesh(new THREE.PlaneGeometry(8, 1.5), M({ color: 0xd98f45, metalness: 1, roughness: 0.3, alphaMap: track(tex(c)), transparent: true }), 0, 0, -PANEL_T / 2 - 0.02, g);
      b.rotation.y = PI; b.castShadow = false;
    }
    return g;
  };
  const monitorCenter = panel('center', monitorBridge, 0, PC, 0);
  // The left wing folds down first, the right one over it, so their hinge axes
  // sit at different depths: a 2.2 cm stack.
  const HX = PANEL_W / 2 + 0.16;
  const wing = (s, axis, kind, badge) => {
    const g = group(s < 0 ? 'wingLeft' : 'wingRight', s * HX, 0, axis, monitorBridge);
    panel(kind, g, s * (PANEL_W / 2 + 0.16), PC, -axis, badge);
    for (const y of [PC - 6.4, PC + 6.4]) {
      const k = mesh(new THREE.CylinderGeometry(0.3, 0.3, 3.4, 16), steel, 0, y, 0, g);
      mesh(slab(1.6, 0.16, 2.8, 0.06, 0.03), steel, s * 0.8, y - 1.4, -axis + PANEL_T / 2 + 0.02, g).castShadow = false;
      k.castShadow = true;
    }
    return g;
  };
  const wingLeft = wing(-1, 0.38, 'left', false), wingRight = wing(1, 0.76, 'right', true);

  // ---- camera and mic boom ---------------------------------------------------
  const TOP = 0.75 + PANEL_H;
  const cameraModule = group('cameraModule', 0, TOP + 0.62, 0.05, monitorBridge);
  mesh(plate(6.4, 1.25, 1.1, 0.6, 0.2), shellLo, 0, 0, 0, cameraModule);
  mesh(cylZ(0.5, 0.18, 28), steel, 0, 0, 0.58, cameraModule);
  mesh(cylZ(0.42, 0.2, 28), lens, 0, 0, 0.6, cameraModule);
  const camDot = mesh(cylZ(0.09, 0.08, 12), camLed, 1.5, 0, 0.57, cameraModule); camDot.castShadow = false;
  const boom = group('boom', 0, 0, -1.25, monitorBridge);
  mesh(new THREE.CylinderGeometry(0.62, 0.62, 13, 20), shellLo, 0, TOP - 6.9, 0, boom);
  mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.8, 20), amber, 0, TOP - 0.6, 0, boom);
  const boomMast = mesh(new THREE.CylinderGeometry(0.4, 0.4, 13, 18), steel, 0, 0, 0, boom);
  const micArm = group('micArm', 0, 0, 0, boom);
  mesh(cylX(0.62, 1.5, 20), amber, 0, 0, 0, micArm);
  mesh(new THREE.CylinderGeometry(0.3, 0.3, 4.6, 14), shellLo, 0, 2.3, 0, micArm);
  const micCapsule = group('micCapsule', 0, 4.4, 0, micArm);
  mesh(new THREE.CylinderGeometry(1.25, 1.05, 3.6, 28), shellLo, 0, 1.8, 0, micCapsule);
  mesh(new THREE.TorusGeometry(1.26, 0.12, 10, 32), amber, 0, 3.6, 0, micCapsule).rotation.x = PI / 2;
  mesh(new THREE.CylinderGeometry(1.24, 1.24, 1.9, 28), perf, 0, 4.6, 0, micCapsule);
  mesh(new THREE.SphereGeometry(1.24, 28, 14, 0, PI * 2, 0, PI / 2), perf, 0, 5.5, 0, micCapsule).scale.y = 0.7;

  // Braided display loom from the deck to the bridge; re-bent as the lift moves.
  const LOOM_N = 22, LOOM_R = 7, loomGeo = new THREE.BufferGeometry();
  { const I = [], uv = []; for (let i = 0; i <= LOOM_N; i++) for (let j = 0; j <= LOOM_R; j++) { uv.push(j, i); if (i < LOOM_N && j < LOOM_R) { const a = i * (LOOM_R + 1) + j, b = a + LOOM_R + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
    loomGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((LOOM_N + 1) * (LOOM_R + 1) * 3), 3));
    loomGeo.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array((LOOM_N + 1) * (LOOM_R + 1) * 3), 3));
    loomGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); loomGeo.setIndex(I); }
  const loom = mesh(loomGeo, cable, 0, 0, 0, liftMast); loom.frustumCulled = false;
  function bendLoom(a, b, sag) {                            // cubic Bézier in the YZ plane, x = 0
    const c1 = [a[0] - 2.5, a[1] + sag], c2 = [b[0] - 3.2, b[1] - sag], P = loomGeo.attributes.position, N = loomGeo.attributes.normal, r = 0.42;
    for (let i = 0; i <= LOOM_N; i++) {
      const u = i / LOOM_N, w = 1 - u, f = (k) => w * w * w * a[k] + 3 * w * w * u * c1[k] + 3 * w * u * u * c2[k] + u * u * u * b[k];
      const d = (k) => 3 * w * w * (c1[k] - a[k]) + 6 * w * u * (c2[k] - c1[k]) + 3 * u * u * (b[k] - c2[k]);
      const z = f(0), y = f(1), l = Math.hypot(d(0), d(1)) || 1, nz = d(1) / l, ny = -d(0) / l;
      for (let j = 0; j <= LOOM_R; j++) { const q = 2 * PI * j / LOOM_R, k = i * (LOOM_R + 1) + j, cx = Math.cos(q), s = Math.sin(q); P.setXYZ(k, cx * r, y + ny * s * r, z + nz * s * r); N.setXYZ(k, cx, ny * s, nz * s); }
    }
    P.needsUpdate = N.needsUpdate = true;
  }

  const parts = {
    caseBase, flap, batteryBlock, powerLED: powerRing, keyboardTray, keyboard, trackpad,
    computeBay, computeDevice, computeCradle, lid, headphoneCradle, headphones,
    liftAssembly, liftMast, monitorBridge, monitorCenter, wingLeft, wingRight,
    boom, cameraModule, boomMast, micArm, micCapsule,
  };

  // ==========================================================================
  // setDeploy — one t ∈ [0,1] onto every transform. Idempotent.
  // ==========================================================================
  let currentT = -1;
  function setDeploy(t) {
    t = clamp(t, 0, 1);
    currentT = t;

    // 1) latches spring, lid swings back                         [0.00, 0.15]
    for (const lv of levers) lv.rotation.x = -DEG(105) * smoothstep(0, 0.035, t) * (1 - smoothstep(0.05, 0.12, t));
    const la = LID_OPEN * smoothstep(0.03, 0.15, t);
    lid.rotation.x = la;
    for (const st of stays) {                                    // gas stay, base wall to lid wall
      const lz = 9, ly = 2.2, x = st.s * (W / 2 - 0.95);
      const a = [x, SPLIT - 2.2, HINGE_Z + 6];
      const b = [x, SPLIT + ly * Math.cos(la) - lz * Math.sin(la), HINGE_Z + ly * Math.sin(la) + lz * Math.cos(la)];
      const m = [0, 1, 2].map((i) => lerp(a[i], b[i], 0.5));
      stretch(st.body, a, m); stretch(st.rodm, m, b);
    }

    // 2) four-bar lift: up 12 cm and flat to upright              [0.15, 0.45]
    const L = solveLift(smoothstep(0.15, 0.45, t));
    monitorBridge.position.set(0, L.piv[1], L.piv[0]);
    monitorBridge.rotation.x = L.phi;
    const g1 = [G1[1], G1[0]], place = (m, g, p) => { m.position.y = (g[1] + p[1]) / 2; m.position.z = (g[0] + p[0]) / 2; m.rotation.x = -Math.atan2(p[1] - g[1], p[0] - g[0]); };
    for (const [a, b] of links) { place(a, G1, L.piv); place(b, G2, L.pin); }
    const mid = [lerp(G1[0], L.piv[0], 0.62), lerp(G1[1], L.piv[1], 0.62)];
    crossBar.position.set(0, mid[1], mid[0]);
    const foot = [0, PAN + 1.6, -1.5], head = [0, mid[1], mid[0]], split = [0, lerp(foot[1], head[1], 0.55), lerp(foot[2], head[2], 0.55)];
    stretch(strutB, foot, split); stretch(strutR, split, head);
    const up = Math.cos(L.phi), sn = Math.sin(L.phi);
    bendLoom([-13.6, DECK - 3.5], [L.piv[0] + 4.5 * sn - 0.9 * up, L.piv[1] + 4.5 * up + 0.9 * sn], 5);

    // 3) wings: the outer one clears first                        [0.45, 0.70]
    wingRight.rotation.y = -lerp(WING_FOLD, WING_OPEN, smoothstep(0.45, 0.65, t));
    wingLeft.rotation.y = lerp(WING_FOLD, WING_OPEN, smoothstep(0.50, 0.70, t));

    // 4) boom rises, mic swings over the top toward you            [0.70, 0.85]
    const rise = BOOM_RISE * smoothstep(0.70, 0.80, t);
    boomMast.position.y = TOP - 7.2 + rise;
    micArm.position.y = TOP - 0.4 + rise;
    micArm.position.z = 0;
    micArm.rotation.x = lerp(-PI, DEG(116), smoothstep(0.735, 0.85, t));

    // 5) front drops, tray slides out onto it, power on            [0.85, 1.00]
    flap.rotation.x = FLAP_OPEN * smoothstep(0.85, 0.915, t);
    keyboardTray.position.z = TRAY_Z + TRAY_SLIDE * smoothstep(0.905, 0.97, t);
    const on = smoothstep(0.955, 1.0, t);
    ledMat.emissiveIntensity = on * 2.4;
    camLed.emissiveIntensity = on * 2.2;
    for (const m of screenMats) m.emissiveIntensity = on * 0.92;
    capMat.emissiveIntensity = capAcc.emissiveIntensity = lerp(0.35, 0.85, on);
  }

  setHandle(0);
  setDeploy(0);

  function dispose() {
    const geos = new Set(), mats = new Set();
    root.traverse((o) => { if (o.geometry) geos.add(o.geometry); if (o.material) mats.add(o.material); });
    geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); textures.forEach((t) => t.dispose());
  }

  return { root, setDeploy, getDeploy: () => currentT, setHandle, stages: STAGES, parts, dispose, fitRadius: 62 };
}

window.createPortableOffice = createPortableOffice;
})();
