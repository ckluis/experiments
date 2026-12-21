// folioModel.js — FOLIO, a parametric model of three 20 cm modules.
//
// createFolio() returns the scene graph and a few setters. It has no renderer,
// camera or room (studio.js has those). 1 unit = 1 cm, +X right, +Y up,
// +Z toward the person, desk surface at y = 0.
//
// Each module, back to front:
//   spine   4.4 cm deep and full height: vents, ports, fans, boards
//   hinge   one barrel across the full width, in front of the spine
//   pan     keys or controls, set below the surface so the lid closes over them
//   lid     closes flush with the spine, so a closed module is a plain slab
//
// Classic script. Needs the THREE global (vendor/three.min.js, r128).
(function () {
'use strict';
const PI = Math.PI, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const ease = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

// ---- Dimensions (cm) --------------------------------------------------------
const W = 20.4, R = 0.7;                       // plan size (square) and corner radius
const FOOT = 0.05, SPLIT = 0.75, PAN = 1.5, H = 2.35;
const PITCH = 2.42;                            // stacking height of one module
const SPINE_F = -5.82;                         // front face of the spine (z)
const AX_Y = 1.92, AX_Z = -5.15, BARREL = 0.36;
const LID_T = 0.7, LID_L = W / 2 - AX_Z;
const SW = 19.2, SH = 14.4, S0 = 0.6;          // display, and its offset from the hinge
const U = 1.9;                                 // full-size key pitch
const MAX_HINGE = 115;
const DIM = { W, H: H + FOOT, PITCH, SW, SH, U, MAX_HINGE, AX_Y, AX_Z, LID_L, SPINE_F, SPLIT, PAN };

// ---- Geometry helpers ---------------------------------------------------------
function geo(P, N, UV, I) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  if (I) g.setIndex(I);
  return g;
}
// Solid slab on y = 0, plan w × d, corner radius rc, top and bottom edges rounded.
function slab(w, d, h, rc, rt, rb, seg) {
  rt = rt || 0; rb = rb || 0; rc = Math.max(rc, rt, rb, 0.01); seg = seg || (rc > 0.5 ? 9 : 4);
  const o = [], hx = w / 2 - rc, hz = d / 2 - rc;
  [[hx, hz, 0], [hx, -hz, 1], [-hx, -hz, 2], [-hx, hz, 3]].forEach(([cx, cz, q]) => {
    for (let i = 0; i <= seg; i++) { const a = (q + i / seg) * PI / 2; o.push([cx, cz, Math.sin(a), Math.cos(a)]); }
  });
  o.push(o[0]);
  const rings = [], E = 4;
  if (rb) for (let i = 0; i <= E; i++) { const a = PI / 2 * i / E; rings.push([rb * (1 - Math.sin(a)), rb * (1 - Math.cos(a)), Math.sin(a), -Math.cos(a)]); } else rings.push([0, 0, 1, 0]);
  if (rt) for (let i = 0; i <= E; i++) { const a = PI / 2 * i / E; rings.push([rt * (1 - Math.cos(a)), h - rt + rt * Math.sin(a), Math.cos(a), Math.sin(a)]); } else rings.push([0, h, 1, 0]);
  const P = [], N = [], T = [], I = [], n = o.length;
  const put = (x, y, z, a, b, c) => { P.push(x, y, z); N.push(a, b, c); T.push(x / w + 0.5, 0.5 - z / d); };
  for (const [s, y, r, ny] of rings) for (const [cx, cz, nx, nz] of o) put(cx + nx * (rc - s), y, cz + nz * (rc - s), nx * r, ny, nz * r);
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n - 1; i++) { const a = r * n + i, b = a + n; I.push(a, a + 1, b + 1, a, b + 1, b); }
  for (const [ring, up] of [[rings.length - 1, 1], [0, -1]]) {
    const [s, y] = rings[ring], c = P.length / 3; put(0, y, 0, 0, up, 0);
    for (const [cx, cz, nx, nz] of o) put(cx + nx * (rc - s), y, cz + nz * (rc - s), 0, up, 0);
    for (let i = 1; i < n; i++) up > 0 ? I.push(c, c + i, c + i + 1) : I.push(c, c + i + 1, c + i);
  }
  return geo(P, N, T, I);
}
// Smooth normals across shallow edges, keep hard ones.
function crease(g, deg) {
  if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position, n = p.count, F = [], map = new Map(), cos = Math.cos(deg * PI / 180);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), out = new Float32Array(n * 3);
  const key = (i) => Math.round(p.getX(i) * 2000) + '_' + Math.round(p.getY(i) * 2000) + '_' + Math.round(p.getZ(i) * 2000);
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    const f = b.clone().cross(c), l = f.length(); F.push({ d: f.clone().divideScalar(l || 1), f });
    for (let j = 0; j < 3; j++) { const k = key(i + j); if (!map.has(k)) map.set(k, []); map.get(k).push(i / 3); }
  }
  for (let i = 0; i < n; i++) {
    const me = F[(i / 3) | 0].d; a.set(0, 0, 0);
    for (const j of map.get(key(i))) if (F[j].d.dot(me) > cos) a.add(F[j].f);
    a.normalize(); out[i * 3] = a.x; out[i * 3 + 1] = a.y; out[i * 3 + 2] = a.z;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return g;
}
function rrect(p, x0, z0, x1, z1, r) {         // rounded rectangle, as a Shape or a hole
  const k = Array.isArray(r) ? r : [r, r, r, r], y0 = -z1, y1 = -z0; // [front-left, front-right, back-right, back-left]
  p.moveTo(x0 + k[0], y0); p.lineTo(x1 - k[1], y0); p.absarc(x1 - k[1], y0 + k[1], k[1], -PI / 2, 0);
  p.lineTo(x1, y1 - k[2]); p.absarc(x1 - k[2], y1 - k[2], k[2], 0, PI / 2);
  p.lineTo(x0 + k[3], y1); p.absarc(x0 + k[3], y1 - k[3], k[3], PI / 2, PI);
  p.lineTo(x0, y0 + k[0]); p.absarc(x0 + k[0], y0 + k[0], k[0], PI, 1.5 * PI);
  return p;
}
function rpoly(p, pts, r) {                    // polygon with rounded corners
  const n = pts.length;
  pts.forEach((q, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - q[0], a[1] - q[1]), lb = Math.hypot(b[0] - q[0], b[1] - q[1]);
    const ra = Math.min(r, la / 2), rb = Math.min(r, lb / 2);
    const A = [q[0] + (a[0] - q[0]) * ra / la, q[1] + (a[1] - q[1]) * ra / la], B = [q[0] + (b[0] - q[0]) * rb / lb, q[1] + (b[1] - q[1]) * rb / lb];
    i ? p.lineTo(A[0], -A[1]) : p.moveTo(A[0], -A[1]);
    p.quadraticCurveTo(q[0], -q[1], B[0], -B[1]);
  });
  p.closePath(); return p;
}
// Extrude a plan shape upward from y0 to y1 with a small rounded edge.
function plan(shape, y0, y1, b, seg) {
  const g = new THREE.ExtrudeGeometry(shape, b ? { depth: y1 - y0 - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: seg || 10 } : { depth: y1 - y0, bevelEnabled: false, curveSegments: seg || 10 });
  g.rotateX(-PI / 2); g.translate(0, y0 + (b || 0), 0);
  return crease(g, 40);
}
function merge(list) {
  const P = [], N = [], T = [];
  for (let g of list) {
    if (g.index) g = g.toNonIndexed();
    const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv ? g.attributes.uv.array : new Float32Array(p.length / 3 * 2);
    for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); }
    for (let i = 0; i < u.length; i++) T.push(u[i]);
  }
  return geo(P, N, T);
}
const at = (g, x, y, z) => { g.translate(x, y, z); return g; };
const box = (w, h, d, x, y, z) => at(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z);
const cyl = (r, h, x, y, z, seg) => at(new THREE.CylinderGeometry(r, r, h, seg || 40), x, y + h / 2, z);

// ---- Drawn textures -------------------------------------------------------------
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, srgb) { const t = new THREE.CanvasTexture(c); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; }
const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
function rng(s) { return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// Fine bead-blast grain, shared by all anodised parts.
function grain() {
  const n = 256, c = cv(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), r = rng(5);
  for (let i = 0; i < n * n; i++) { const v = 196 + r() * 59; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}

// ---- Keys -----------------------------------------------------------------------
const letters = (s) => s.split('').map((c) => ['Key' + c, c, 1]);
const digits = (s) => s.split('').map((c) => ['Digit' + c, c, 1]);
const LEFT = [
  [['Escape', 'esc', 1], ...digits('123456')],
  [['Tab', 'tab', 1.5], ...letters('QWERT')],
  [['CapsLock', 'caps', 1.75], ...letters('ASDFG')],
  [['ShiftLeft', 'shift', 2.25], ...letters('ZXCVB')],
  [['Fn', 'fn', 1], ['ControlLeft', 'ctrl', 1], ['AltLeft', 'opt', 1], ['MetaLeft', 'cmd', 1.25], ['Space', '', 3]],
];
const RIGHT = [
  [...digits('7890'), ['Minus', '–', 1], ['Equal', '=', 1], ['Backspace', 'delete', 2]],
  [...letters('YUIOP'), ['BracketLeft', '[', 1], ['BracketRight', ']', 1], ['Backslash', '\\', 1.5]],
  [...letters('HJKL'), ['Semicolon', ';', 1], ['Quote', '’', 1], ['Enter', 'return', 2.25]],
  [...letters('NM'), ['Comma', ',', 1], ['Period', '.', 1], ['Slash', '/', 1], ['ShiftRight', 'shift', 2.75]],
  [['SpaceR', '', 3], ['MetaRight', 'cmd', 1.25], ['ArrowLeft', '←', 1], ['ArrowDown', '↓', 1], ['ArrowUp', '↑', 1], ['ArrowRight', '→', 1]],
];
const NAV = [['Home', 'home', 1], ['PageUp', 'pg up', 1], ['PageDown', 'pg dn', 1], ['End', 'end', 1], ['Delete', 'del', 1]];
const MACROS = [
  [['m:local', 'Local'], ['m:host', 'Host'], ['m:split', 'Split'], ['m:pack', 'Pack'], ['m:inside', 'Inside']],
  [['m:left', 'Left'], ['m:center', 'Center'], ['m:right', 'Right'], ['m:rear', 'Rear'], ['m:light', 'Light']],
  [['m:calm', 'Calm'], ['m:swell', 'Swell'], ['m:storm', 'Storm'], ['m:rain', 'Rain'], ['m:still', 'Still']],
];
const TOP = -4.3;                              // z of the first key row's back edge

function layout() {
  const L = [], Rr = [], M = [];
  const row = (out, keys, x, z, u) => { for (const [id, label, w = 1] of keys) { out.push({ id, label, x: x + w * u / 2, z, w: w * u, u }); x += w * u; } };
  const lx = 9.55 - 7.25 * U, rx = 9.25 - 1.25 * U;
  LEFT.forEach((k, i) => row(L, k, lx, TOP + (i + 0.5) * U, U));
  RIGHT.forEach((k, i) => row(Rr, k, rx - k.reduce((s, q) => s + q[2], 0) * U, TOP + (i + 0.5) * U, U));
  NAV.forEach((k, i) => row(Rr, [k], 9.25 - U, TOP + (i + 0.5) * U, U));
  MACROS.forEach((k, i) => row(M, k, -4.25, TOP + (i + 0.5) * 1.7, 1.7));
  // the stepped outline each block of keys drops into
  const m = 0.06, w = (rows, from, right) => rows.map((k) => k.reduce((s, q) => s + q[2], 0) * U).map((v) => right ? [from - v - m, from + m] : [from - m, from + v + m]);
  const outline = (e) => {
    const a = [], b = [];
    e.forEach(([x0, x1], i) => { const z0 = TOP + i * U - (i ? 0 : m), z1 = TOP + (i + 1) * U + (i === e.length - 1 ? m : 0); a.push([x1, z0], [x1, z1]); b.push([x0, z0], [x0, z1]); });
    const clean = (l) => l.filter((q, i) => !(i && i < l.length - 1 && Math.abs(l[i - 1][0] - q[0]) < 1e-6 && Math.abs(l[i + 1][0] - q[0]) < 1e-6));
    return clean(a).concat(clean(b).reverse());
  };
  return { L, R: Rr, M, wellL: outline(w(LEFT, lx)), wellR: outline(w(RIGHT, rx, true)), nav: [9.25 - U - m, TOP - m, 9.25 + m, TOP + 5 * U + m], wellM: [-4.25 - m, TOP - m, 4.25 + m, TOP + 5.1 + m] };
}

// One atlas holds every legend: colour in one canvas, glow in the other.
function legends(keys) {
  const S = 2048, col = cv(S, S), glo = cv(S, S), g = col.getContext('2d'), e = glo.getContext('2d'), px = 100;
  g.fillStyle = '#26292b'; g.fillRect(0, 0, S, S); e.fillStyle = '#000'; e.fillRect(0, 0, S, S);
  let x = 0, y = 0;
  for (const k of keys) {
    const w = Math.round(k.w / k.u * px * 1.0) + 24, h = px + 24;
    if (x + w > S) { x = 0; y += h; }
    k.cell = [x / S, 1 - (y + h) / S, w / S, h / S];
    const word = k.label.length > 1, cx = x + w / 2, cy = y + h / 2;
    for (const c of [g, e]) {
      c.fillStyle = c === g ? '#c9cbc7' : '#fff'; c.textBaseline = 'middle'; c.textAlign = 'center';
      if (!word) { c.font = '500 50px ' + FONT; c.fillText(k.label, cx, cy + 2); }
      else { c.font = '500 ' + (k.id[1] === ':' ? 31 : 28) + 'px ' + FONT; c.fillText(k.label, cx, cy + 1, w - 30); }
      if (k.id === 'KeyF' || k.id === 'KeyJ') c.fillRect(cx - 10, cy + 34, 22, 4);
    }
    x += w;
  }
  return [tex(col, true), tex(glo, true)];
}
function keycap(k) {
  const g = slab(k.w - 0.13, k.u - 0.13, 0.3, 0.2, 0.07, 0, 5), p = g.attributes.position, t = g.attributes.uv, [cx, cy, cw, ch] = k.cell;
  for (let i = 0; i < p.count; i++) t.setXY(i, cx + (p.getX(i) / k.w + 0.5) * cw, cy + (0.5 - p.getZ(i) / k.u) * ch);
  return g;
}

// ---- The picture that runs across the screens -------------------------------------
// One wave, computed from each screen's position on the desk, so it stays
// continuous whichever order the modules are in and while they move.
const RIPPLES = 6;
const WAVE_HEAD = `
uniform float uT,uOn,uSlot,uOwn,uUi,uAmp,uBright,uRain; uniform vec3 uCur; uniform vec4 uRip[${RIPPLES}]; uniform sampler2D uTex; varying vec2 vS;
vec3 tint(float i,float o){
  vec3 e=mix(vec3(.55,.012,.0),vec3(1.,.105,.006),smoothstep(.05,.7,i)); e=mix(e,vec3(1.,.52,.16),smoothstep(.75,1.9,i)); e=mix(e,vec3(1.,.9,.7),smoothstep(1.9,3.6,i));
  vec3 b=mix(vec3(.0,.05,.42),vec3(.01,.24,.95),smoothstep(.05,.7,i)); b=mix(b,vec3(.2,.66,1.),smoothstep(.75,1.9,i)); b=mix(b,vec3(.82,.96,1.),smoothstep(1.9,3.6,i));
  return mix(e,b,o)*i; }
float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
vec3 wave(vec2 s){
  float x=uSlot*1.0625+s.x-.5, y=s.y, A=uAmp, d=0.;
  for(int i=0;i<${RIPPLES};i++){ float q=abs(x-uRip[i].x)-uRip[i].y*.9; d+=uRip[i].z*exp(-uRip[i].y*1.5)*exp(-q*q*18.)*cos(q*17.); }
  if(uCur.z>.001){ float q=x-uCur.x; d+=uCur.z*(uCur.y-.46)*.6*exp(-q*q*7.); }
  float I=0.;
  // Five sheets of silk. Each hangs between two curves that cross, so the sheet
  // twists: where it turns edge-on it narrows and brightens.
  for(int k=0;k<5;k++){
    float f=float(k), p=f*1.37;
    float c=.46+d*(1.-.12*f)+A*(.17*sin(x*1.32+p*.55+uT*.20)+.085*sin(x*2.9-p*.8+uT*.31)+.03*sin(x*5.7+p*2.-uT*.45));
    float w=(.05+.135*A)*(.62+.12*f)*sin(x*(1.02+.13*f)+p*1.25-uT*.13)+.012;
    float aw=abs(w)+.010, t=(y-c)/aw, in1=smoothstep(1.06,.94,abs(t));
    float dens=clamp(.055/aw,.35,3.2), lit=.5+.5*sin(x*1.9+p*1.9+uT*.21);
    float sh=.5+.5*sin(t*2.4+x*2.3+p+uT*.12);
    float fw=fwidth(t), f1=13.+f*5., f2=37.+f*7.;
    float fil=mix(.31,pow(.5+.5*sin(t*f1+x*1.1+p),3.),smoothstep(1.6,.5,fw*f1))*.55+mix(.27,pow(.5+.5*sin(t*f2-x*2.3),4.),smoothstep(1.6,.5,fw*f2))*.5;
    I+=in1*dens*(.07+.30*sh*sh*lit+fil*(.12+.50*lit*sh));
    I+=(.25+.75*lit)*dens*.55*(exp(-abs(t-1.)*aw*340.)+.6*exp(-abs(t+1.)*aw*340.));
    I+=.055*exp(-abs(y-c)*7.);
  }
  if(uRain>.01){ vec2 g=vec2(floor((x+4.)*46.),0.); float sp=.5+hash(g)*.9, yy=fract(y+uT*sp*.55+hash(g+3.)); I+=uRain*smoothstep(.93,1.,yy)*step(.45,hash(g+7.))*1.5*smoothstep(.5,.1,abs(fract((x+4.)*46.)-.5)); }
  float o=smoothstep(0.,.3,uOwn*1.3-s.x), r=clamp((uOn*2.6-abs(x))*2.2,0.,1.);
  vec3 col=tint(I*1.25*uBright,o)*r*r + mix(vec3(.010,.0035,.002),vec3(.001,.004,.012),o)*r;
  float ui=texture2D(uTex,s).a*uUi*r; col=mix(col,vec3(1.1),ui);
  if(uCur.z>.001){ vec2 q=vec2(x-uCur.x,(y-uCur.y)*.75); float l=length(q); col+=uCur.z*r*(smoothstep(.0115,.0085,l)*vec3(1.1)+.05*exp(-l*l*160.)); }
  return col; }`;
function screenMaterial(uniforms) {
  const m = new THREE.MeshStandardMaterial({ color: 0x020203, roughness: 0.16, metalness: 0, emissive: 0x000000, envMapIntensity: 0.55 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + WAVE_HEAD).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=wave(vS);');
  };
  return m;
}

// ===========================================================================
function createFolio() {
  const root = new THREE.Group(); root.name = 'folio';
  const lin = (o) => { const m = new THREE.MeshStandardMaterial(o); m.color.convertSRGBToLinear(); return m; };
  const gr = tex(grain()); gr.wrapS = gr.wrapT = THREE.RepeatWrapping;
  const M = {
    alu: lin({ color: 0x64686a, metalness: 0.78, roughness: 0.5 }),
    spine: lin({ color: 0x3b3f41, metalness: 0.8, roughness: 0.52 }),
    tub: lin({ color: 0x484c4e, metalness: 0.8, roughness: 0.5 }),
    ember: lin({ color: 0xf0501c, metalness: 0.62, roughness: 0.34 }),
    well: lin({ color: 0x101112, roughness: 0.85 }),
    black: lin({ color: 0x0a0b0c, roughness: 0.6 }),
    glass: lin({ color: 0x050506, roughness: 0.14, envMapIntensity: 0.6 }),
    pad: lin({ color: 0x35393b, roughness: 0.36, metalness: 0.25 }),
    dial: lin({ color: 0xb9bdbd, metalness: 0.95, roughness: 0.3 }),
    dimple: lin({ color: 0x8d9292, metalness: 0.95, roughness: 0.42 }),
    brass: lin({ color: 0xd8a55a, metalness: 1, roughness: 0.3 }),
    rubber: lin({ color: 0x151616, roughness: 0.95 }),
    pcb: lin({ color: 0x12302b, roughness: 0.55, metalness: 0.1 }),
    chip: lin({ color: 0x17191b, roughness: 0.42 }),
    lidchip: lin({ color: 0xb4b9bb, metalness: 0.9, roughness: 0.3 }),
    copper: lin({ color: 0xd07f4c, metalness: 1, roughness: 0.26 }),
    fin: lin({ color: 0xa9aeb0, metalness: 0.9, roughness: 0.38 }),
    cell: lin({ color: 0x2b2e33, roughness: 0.5, metalness: 0.35 }),
    label: lin({ color: 0xe6b23c, roughness: 0.7 }),
  };
  for (const k of ['alu', 'spine', 'tub']) M[k].userData.grain = true;

  const K = layout();
  const [lgA, lgE] = legends([...K.L, ...K.R, ...K.M]);
  const keyMat = () => new THREE.MeshStandardMaterial({ map: lgA, emissiveMap: lgE, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.62, metalness: 0.02 });

  const add = (p, g, m, o) => { const x = new THREE.Mesh(g, m); x.castShadow = !(o && o.noCast); x.receiveShadow = true; p.add(x); return x; };
  const lidGeo = (() => { // lid shell: straight at the hinge, rounded at the front
    const s = rrect(new THREE.Shape(), -W / 2, 0.02, W / 2, LID_L, [R, R, 0.14, 0.14]); return plan(s, -LID_T / 2, LID_T / 2, 0.09, 10);
  })();
  const glassGeo = plan(rrect(new THREE.Shape(), -W / 2 + 0.2, 0.34, W / 2 - 0.2, LID_L - 0.2, [R - 0.2, R - 0.2, 0.1, 0.1]), -LID_T / 2 - 0.012, -LID_T / 2 + 0.1, 0);
  const scrGeo = geo([-SW / 2, 0, S0, SW / 2, 0, S0, SW / 2, 0, S0 + SH, -SW / 2, 0, S0 + SH], [0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0], [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
  scrGeo.translate(0, -LID_T / 2 - 0.02, 0);
  // the mark: three slashes
  const mark = (() => { const l = []; for (let i = 0; i < 3; i++) { const s = new THREE.Shape(), x = (i - 1) * 0.62; s.moveTo(x - 0.42, -0.62); s.lineTo(x - 0.02, -0.62); s.lineTo(x + 0.42, 0.62); s.lineTo(x + 0.02, 0.62); s.closePath(); l.push(plan(s, 0, 0.012, 0)); } return merge(l); })();

  const spineGeo = (() => {
    const s = rrect(new THREE.Shape(), -W / 2, -W / 2, W / 2, SPINE_F, [0.12, 0.12, R, R]);
    for (let i = 0; i < 30; i++) { const x = (i - 14.5) * 0.56; s.holes.push(rrect(new THREE.Path(), x - 0.11, -9.3, x + 0.11, -6.7, 0.109)); }
    return plan(s, SPLIT + 0.03, H, 0.07, 6);
  })();
  const tubGeo = (() => {
    const s = rrect(new THREE.Shape(), -W / 2, -W / 2, W / 2, W / 2, R); s.holes.push(rrect(new THREE.Path(), -W / 2 + 0.2, -W / 2 + 0.2, W / 2 - 0.2, W / 2 - 0.2, R - 0.2));
    return merge([plan(s, FOOT, SPLIT, 0.05), at(slab(W - 0.3, W - 0.3, 0.12, R - 0.1), 0, FOOT + 0.01, 0)]);
  })();
  const feet = merge([-1, 1].flatMap((x) => [-1, 1].map((z) => cyl(0.55, FOOT + 0.02, x * 8.6, 0, z * 8.6, 24))));

  const keys = {}, dials = {}, picks = [], modules = {};
  let ripAt = 0;
  const shared = { uT: { value: 0 }, uAmp: { value: 1 }, uBright: { value: 1 }, uRain: { value: 0 }, uUi: { value: 0 }, uCur: { value: new THREE.Vector3(0, 0.5, 0) }, uRip: { value: Array.from({ length: RIPPLES }, () => new THREE.Vector4(0, 99, 0, 0)) } };

  function dial(parent, id, x, z, r) {
    const g = new THREE.Group(); g.position.set(x, PAN - 0.34, z); parent.add(g);
    const pts = [[0, .33], [r * .3, .335], [r * .86, .345], [r * .95, .33], [r - .03, .27], [r - .03, 0]].map((q) => new THREE.Vector2(q[0], q[1])).reverse();
    const top = add(g, new THREE.LatheGeometry(pts, 72), M.dial, { noCast: true });
    const kn = []; for (let i = 0; i < 72; i++) { const a = i / 72 * PI * 2, b = box(0.035, 0.24, 0.07, 0, 0, 0); b.rotateY(-a); kn.push(at(b, Math.cos(a) * (r - .025), 0.01, Math.sin(a) * (r - .025))); }
    add(g, merge(kn), M.dimple, { noCast: true });
    const dm = add(g, new THREE.CylinderGeometry(r * 0.2, r * 0.16, 0.02, 32), M.dimple, { noCast: true }); dm.position.set(0, 0.335, -r * 0.6);
    const tk = add(g, box(0.05, 0.012, r * 0.22, 0, 0.338, -r * 0.6), M.ember, { noCast: true });
    top.userData = dm.userData = tk.userData = { kind: 'dial', id }; picks.push(top);
    dials[id] = g;
  }

  function moduleOf(name, kind) {
    const g = new THREE.Group(), top = new THREE.Group(), lid = new THREE.Group(), inside = new THREE.Group();
    g.name = name; root.add(g); g.add(top, inside); top.add(lid);
    add(g, tubGeo, M.tub); add(g, feet, M.rubber, { noCast: true });
    add(top, spineGeo, M.spine);
    add(top, box(W - 1, 0.1, 3.6, 0, 1.25, -8), M.black, { noCast: true });          // dark behind the vents

    // pan, with real openings for what sits in it
    const s = rrect(new THREE.Shape(), -W / 2, SPINE_F + 0.05, W / 2, W / 2, [R, R, 0.05, 0.05]);
    const hole = (f) => { const p = new THREE.Path(); f(p); s.holes.push(p); };
    if (kind === 'L') { hole((p) => rpoly(p, K.wellL, 0.24)); hole((p) => p.absarc(-7.25, 2.35, 1.98, 0, PI * 2)); }
    if (kind === 'R') { hole((p) => rpoly(p, K.wellR, 0.24)); hole((p) => rrect(p, ...K.nav, 0.24)); }
    if (kind === 'M') { hole((p) => rrect(p, ...K.wellM, 0.24)); for (const x of [-7.05, 7.05]) hole((p) => p.absarc(x, 1.75, 2.08, 0, PI * 2)); hole((p) => rrect(p, -7.55, 1.32, 7.55, 9.42, 0.5)); }
    add(top, plan(s, SPLIT + 0.03, PAN, 0.045, 14), M.alu);
    add(top, box(W - 1.4, 0.2, 14.4, 0, 0.94, 2.3), M.well, { noCast: true });

    const km = keyMat();
    for (const k of kind === 'L' ? K.L : kind === 'R' ? K.R : K.M) {
      const m = add(top, keycap(k), km, { noCast: true }); m.position.set(k.x, PAN - 0.3, k.z);
      m.userData = { kind: 'key', id: k.id, x: k.x }; picks.push(m); keys[k.id] = { mesh: m, down: 0, v: 0, mod: name };
    }
    if (kind === 'L') dial(top, 'bright', -7.25, -2.35, 1.9);
    if (kind === 'M') {
      dial(top, 'height', -7.05, -1.75, 2); dial(top, 'speed', 7.05, -1.75, 2);
      const pad = add(top, at(slab(15, 8, 0.12, 0.45, 0.03), 0, PAN - 0.135, 5.37), M.pad, { noCast: true }); pad.userData = { kind: 'pad' }; picks.push(pad);
    }

    // hinge: a full-width barrel turning between two knuckles
    lid.position.set(0, AX_Y, AX_Z);
    const bar = new THREE.CylinderGeometry(BARREL, BARREL, W - 3.4, 32); bar.rotateZ(PI / 2); add(lid, bar, M.ember);
    for (const x of [-1, 1]) {
      const k = new THREE.CylinderGeometry(BARREL, BARREL, 1.2, 28); k.rotateZ(PI / 2); add(top, merge([at(k, x * 9.3, AX_Y, AX_Z), box(1.2, 0.34, 0.9, x * 9.3, AX_Y - 0.34, AX_Z - 0.42)]), M.spine);
    }
    add(lid, lidGeo, M.alu);
    const mk = add(lid, mark, M.dial, { noCast: true }); mk.position.set(0, LID_T / 2, LID_L / 2); mk.rotation.y = PI; mk.scale.setScalar(1.25);
    add(lid, glassGeo, M.glass, { noCast: true });
    const own = Object.assign({ uOn: { value: 0 }, uSlot: { value: 0 }, uOwn: { value: 0 }, uTex: { value: null } }, shared);
    const uc = cv(1024, 768), ut = tex(uc); own.uTex.value = ut;
    const scr = add(lid, scrGeo, screenMaterial(own), { noCast: true }); scr.receiveShadow = false; scr.userData = { kind: 'screen', module: name }; picks.push(scr);
    const cam = add(lid, new THREE.CylinderGeometry(0.09, 0.09, 0.01, 20), M.chip, { noCast: true }); cam.position.set(0, -LID_T / 2 - 0.016, LID_L - 0.27);
    const glow = new THREE.SpotLight(0xff5a1e, 0, 60, 1.15, 0.9, 1.4); glow.position.set(0, -1.2, 8.6); glow.target.position.set(0, -16, -2); lid.add(glow, glow.target);

    // edges and back: contacts on both sides, ports at the rear
    const con = []; for (const x of [-1, 1]) for (let i = 0; i < 9; i++) con.push(box(0.02, 0.16, 0.2, x * (W / 2 + 0.004), 0.32, -7.6 + i * 0.34));
    add(g, merge(con), M.brass, { noCast: true });
    const slot = []; for (const x of [-1, 1]) slot.push(box(0.012, 0.3, 3.3, x * (W / 2 + 0.002), 0.25, -6.24)); add(g, merge(slot), M.black, { noCast: true });
    const port = (x, w, h, m) => { const p = slab(w, h, 0.02, h / 2 - 0.001, 0, 0, 8); p.rotateX(-PI / 2); add(top, at(p, x, 1.62, -W / 2 + 0.012), m || M.black, { noCast: true }); };
    if (kind === 'M') { port(-1.6, 1.05, 0.42, M.ember); port(-1.6, 0.92, 0.3); port(0.4, 0.92, 0.3); port(2.4, 0.92, 0.3); }
    else { port(-1, 0.92, 0.3); port(1, 0.92, 0.3); }
    const vents = []; for (let i = 0; i < 16; i++) for (const x of [-1, 1]) vents.push(box(0.16, 0.7, 0.02, x * (4.4 + i * 0.32), 1.27, -W / 2 - 0.002)); add(top, merge(vents), M.black, { noCast: true });

    modules[name] = { name, kind, g, top, lid, inside, km, own, glow, screen: scr, uiCanvas: uc, uiTex: ut };
  }
  moduleOf('left', 'L'); moduleOf('deck', 'M'); moduleOf('right', 'R');

  // ---- What is inside, per edition --------------------------------------------
  const sets = {};
  const Y = FOOT + 0.14;
  const board = (w, d, x, z) => at(slab(w, d, 0.12, 0.2), x, Y + 0.1, z);
  function chips(seed, w, d, x, z, n) { const r = rng(seed), l = []; for (let i = 0; i < n; i++) { const a = 0.15 + r() * 0.5, b = 0.12 + r() * 0.35; l.push(box(a, 0.06 + r() * 0.1, b, x + (r() - .5) * (w - .8), Y + 0.22, z + (r() - .5) * (d - .6))); } return merge(l); }
  function blower(p, x, z) {
    const ring = new THREE.Shape(); ring.absarc(0, 0, 1.95, 0, PI * 2); const h = new THREE.Path(); h.absarc(0, 0, 1.72, 0, PI * 2); ring.holes.push(h);
    add(p, at(plan(ring, 0, 1.1, 0.04, 40), x, Y + 0.1, z), M.chip);
    const b = []; for (let i = 0; i < 29; i++) { const f = box(0.85, 0.85, 0.05, 0, 0, 0); f.rotateY(0.6); f.translate(1.15, 0, 0); f.rotateY(i / 29 * PI * 2); b.push(f); }
    const rot = new THREE.Group(); rot.position.set(x, Y + 0.2, z); p.add(rot); add(rot, merge([...b, cyl(0.72, 0.95, 0, 0, 0)]), M.cell); add(rot, cyl(0.42, 0.02, 0, 0.95, 0), M.ember, { noCast: true }); fans.push(rot);
  }
  const fans = [];
  const fins = (p, x, z, w) => { const l = []; for (let i = 0; i < w / 0.16; i++) l.push(box(0.035, 1.15, 2.9, x - w / 2 + i * 0.16, Y + 0.12, z)); add(p, merge(l), M.fin); };
  const pipe = (p, pts, r) => { const c = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2])), false, 'catmullrom', 0.4); const m = add(p, new THREE.TubeGeometry(c, 60, r || 0.2, 14), M.copper); return m; };
  const battery = (p, z, d, n) => { const w = 18.4 / n, l = [], t = []; for (let i = 0; i < n; i++) { const x = -9.2 + (i + .5) * w; l.push(at(slab(w - .2, d, 0.62, 0.22, 0.12, 0.04), x, Y, z)); t.push(box(w * .5, 0.012, 0.7, x, Y + 0.62, z + d / 2 - 1.2)); } add(p, merge(l), M.cell); add(p, merge(t), M.label, { noCast: true }); };
  const flex = (p, x, z0, z1) => add(p, box(1.1, 0.03, Math.abs(z1 - z0), x, Y + 0.24, (z0 + z1) / 2), M.brass, { noCast: true });
  const driver = (p, seed) => { add(p, board(9, 2.6, 0, -8), M.pcb); add(p, chips(seed, 9, 2.6, 0, -8, 34), M.chip); add(p, box(1.5, 0.12, 1.5, -1.6, Y + 0.22, -8), M.chip); flex(p, 3, -6.8, -5.6); };
  const compute = (p, seed, gpu) => {
    add(p, board(18.6, 8.4, 0, 0.6), M.pcb); add(p, chips(seed, 18.6, 8.4, 0, 0.6, 150), M.chip);
    add(p, box(2.6, 0.16, 2.6, -1.4, Y + 0.22, 0.4), M.chip); add(p, box(1.7, 0.1, 1.7, -1.4, Y + 0.38, 0.4), M.lidchip);
    if (gpu) { const v = []; for (let i = 0; i < 4; i++) for (const x of [-4.2, 1.4]) v.push(box(1.1, 0.14, 1.4, x, Y + 0.22, -2.4 + i * 1.75)); add(p, merge(v), M.chip); }
    else { add(p, merge([box(1.2, 0.14, 1.5, 1.6, Y + 0.22, -0.6), box(1.2, 0.14, 1.5, 1.6, Y + 0.22, 1.3)]), M.chip); add(p, box(6.4, 0.14, 2.2, 5.6, Y + 0.3, 2.9), M.cell); add(p, box(3.4, 0.012, 1.7, 5.2, Y + 0.44, 2.9), M.label, { noCast: true }); }
    const y = Y + 0.62;
    pipe(p, [[-1.4, y, 1.2], [-1.4, y, -2], [-0.2, y, -5], [1, y + 0.1, -7.2], [8.5, y + 0.1, -7.4]]);
    pipe(p, [[-0.9, y, 1.2], [-0.8, y, -2], [0.6, y, -4.4], [2, y + 0.1, -6.5], [8.5, y + 0.1, -6.7]]);
    if (gpu) pipe(p, [[-1.9, y, 1.2], [-2, y, -2], [-3.2, y, -4.8], [-4.4, y + 0.1, -7], [-8.8, y + 0.1, -7]]);
    fins(p, 5.6, -8.1, 7); blower(p, 0, -8.05); if (gpu) fins(p, -6.9, -8.1, 4.8);
    else { add(p, board(6.6, 2.6, -6, -8), M.pcb); add(p, chips(seed + 3, 6.6, 2.6, -6, -8, 26), M.chip); }
  };
  const hub = (p) => {
    add(p, board(18.6, 3.2, 0, -8), M.pcb); add(p, chips(21, 18.6, 3.2, 0, -8, 90), M.chip);
    add(p, merge([box(1.9, 0.16, 1.9, -4.6, Y + 0.22, -8), box(1.5, 0.14, 1.5, 0.2, Y + 0.22, -7.9)]), M.chip); flex(p, 0, -6.5, -3); flex(p, 6, -6.5, -3);
  };
  const EDITIONS = {
    dock: (m) => { driver(m.left, 4); hub(m.deck); driver(m.right, 9); },
    compute: (m) => { compute(m.left, 31); hub(m.deck); add(m.deck, box(1.7, 0.16, 1.7, 4.8, Y + 0.22, -8), M.lidchip); driver(m.right, 9); battery(m.right, 2.2, 12.4, 3); },
    pro: (m) => { compute(m.left, 31); hub(m.deck); add(m.deck, box(1.7, 0.16, 1.7, 4.8, Y + 0.22, -8), M.lidchip); battery(m.deck, 5, 8, 2); compute(m.right, 57, true); },
  };
  for (const e in EDITIONS) { sets[e] = {}; for (const n in modules) { const q = new THREE.Group(); q.visible = false; modules[n].inside.add(q); sets[e][n] = q; } EDITIONS[e](sets[e]); }

  // ---- State ---------------------------------------------------------------------
  const st = { t: 0, hinge: 108, from: ['left', 'deck', 'right'], to: ['left', 'deck', 'right'], k: 1, explode: 0, edition: 'compute' };
  function pose() {
    const t = st.t, slotX = (o, n) => (o.indexOf(n) - 1) * W;
    // Packed, the deck is at the bottom, then the left half, then the right.
    // The upper two rise, clear the stack sideways, come down, and snap in.
    const path = { deck: [0, 1, 1], left: [1, 0.17, 0.42], right: [2, 0.0, 0.25] };
    // Whatever module is in the middle unpacks from the bottom of the stack.
    const mid = st.to[1], name = (r) => r === 'deck' ? mid : r === 'left' ? st.to[0] : st.to[2];
    for (const role of ['deck', 'left', 'right']) {
      const m = modules[name(role)], [lvl, a, b] = path[role], L = b - a, dir = role === 'left' ? -1 : 1;
      let x = 0, y = lvl * PITCH, z = 0;
      if (lvl) {
        const up = ease(a, a + L * 0.3, t), out = ease(a + L * 0.12, a + L * 0.62, t), down = ease(a + L * 0.52, a + L * 0.98, t), snap = ease(0.42, 0.5, t);
        x = dir * (23.6 * out - 3.2 * snap); y = (lvl * PITCH + 1.6 * up) * (1 - down);
      }
      if (st.k < 1) {     // reordering: the deck comes forward, the halves slide, it goes back
        const s = ease(0.3, 0.7, st.k); x = lerp(slotX(st.from, m.name), slotX(st.to, m.name), s);
        z = m.name === 'deck' ? 22 * (ease(0, 0.32, st.k) - ease(0.68, 1, st.k)) : 0;
      }
      m.g.position.set(x, y, z);
      m.own.uSlot.value = x / W;
      const d = role === 'deck' ? 0 : role === 'left' ? 0.04 : 0.08, open = ease(0.5 + d, 0.8 + d, t);
      m.open = open * st.hinge; m.lid.rotation.x = -m.open * PI / 180;
      m.own.uOn.value = ease(0.72, 1, t);
      m.top.position.set(0, st.explode * 15, st.explode * -9); m.inside.position.y = st.explode * 1.4;
    }
    root.updateMatrixWorld(true);
  }
  const api = {
    root, modules, keys, dials, picks, shared, fans, materials: M, DIM, state: st, KEYS: K,
    set(o) { Object.assign(st, o); if (o.edition) for (const e in sets) for (const n in sets[e]) sets[e][n].visible = e === st.edition; if (st.explode < 0.002) for (const n in modules) modules[n].inside.visible = false; else for (const n in modules) modules[n].inside.visible = true; pose(); },
    order(to) { st.from = st.to.slice(); st.to = to.slice(); st.k = 0; },
    ripple(x, a) { const r = shared.uRip.value[ripAt++ % RIPPLES]; r.set(x, 0, a, 0); },
    press(id) { const k = keys[id]; if (k) k.down = 1; return k; },
    release(id) { const k = keys[id]; if (k) k.down = 0; },
    tick(dt, speed) {
      shared.uT.value += dt * speed;
      for (const r of shared.uRip.value) r.y += dt;
      for (const id in keys) { const k = keys[id]; k.v += (k.down - k.v) * Math.min(1, dt * (k.down ? 40 : 16)); k.mesh.position.y = PAN - 0.3 - k.v * 0.13; }
      if (st.explode > 0.01) for (const f of fans) f.rotation.y -= dt * 7;
    },
  };
  api.set({ edition: 'compute' });
  return api;
}
window.createFolio = createFolio;
window.FolioKit = { slab, plan, rrect, merge, box, cyl, at, cv, tex, rng, ease, screenMaterial, RIPPLES, DIM };
})();
