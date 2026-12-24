// Faces are drawn, not modelled: eyes, brows and mouths are vector paint on the front of the head.
// The same drawing is used in 3D and in the 2D cut scenes, which is what keeps a hero recognisable in both.
(function () {
const E = self.EBB = self.EBB || {};
// one unit is one metre of head space; the cell covers x -0.1..0.1, y -0.03..0.17
const EXPR = ['calm', 'blink', 'fierce', 'shout', 'smile', 'pain', 'focus', 'glad'];
E.EXPR = EXPR;
E.faces = {
  berrit: { iris: ['#1e4b8f', '#4f9be0', '#b9ecff'], lash: '#4a2a22', brow: '#a9702f', lip: '#b3564a', blush: '#e58a70', eye: { x: .0345, y: 0.0745, w: 0.0439, h: 0.0329, tilt: .07, lash: 1.05 }, browY: .024, browT: .0052, mouthW: .024, scar: true },
  ilo: { iris: ['#7a3d0e', '#e09a2c', '#ffe48a'], lash: '#1c1016', brow: '#1f1418', lip: '#6e3329', blush: '#a14e38', eye: { x: .0345, y: 0.0740, w: 0.0439, h: 0.0285, tilt: .16, lash: .8 }, browY: .021, browT: .0062, mouthW: .025, paint: '#e9dcc0' },
  abel: { iris: ['#2c5a4a', '#6fb08c', '#d9f5cf'], lash: '#4d4750', brow: '#c3c0c8', lip: '#a7614f', blush: '#d98d74', eye: { x: .034, y: 0.0730, w: 0.0399, h: 0.0236, tilt: -.06, lash: .7 }, browY: .021, browT: .008, mouthW: .024, age: true },
  nerys: { iris: ['#3b1f7d', '#8a5be0', '#f0b8ff'], lash: '#1b1230', brow: '#2a1f4a', lip: '#a83e5c', blush: '#d9788a', eye: { x: .035, y: 0.0740, w: 0.0479, h: 0.0366, tilt: .17, lash: 1.35 }, browY: .025, browT: .0036, mouthW: .02, mark: '#8fe8ff', shadow: '#7a4fb0' },
  dot: { iris: ['#0f5a4c', '#2fb58e', '#c9ffd9'], lash: '#54251a', brow: '#a8482a', lip: '#b85445', blush: '#ee8566', eye: { x: .0355, y: 0.0735, w: 0.0485, h: 0.0397, tilt: .02, lash: 1 }, browY: .027, browT: .0048, mouthW: .026, freckles: '#b9643f' },
};
E.paintFace = function (g, S, spec, ex) { // g is a canvas context, S the cell size in pixels
  const u = S / .2, X = x => (x + .1) * u, Y = y => S - (y + .03) * u, e = spec.eye, path = (f, fill) => { g.beginPath(); f(); if (fill) { g.fillStyle = fill; g.fill(); } };
  g.save(); g.lineCap = g.lineJoin = 'round';
  // blush, freckles, age
  for (const s of [-1, 1]) { const b = g.createRadialGradient(X(s * .046), Y(.05), 0, X(s * .046), Y(.05), .024 * u), k = ex === 'glad' || ex === 'smile' ? .55 : .3; b.addColorStop(0, spec.blush + Math.round(k * 255).toString(16).padStart(2, '0')); b.addColorStop(1, spec.blush + '00'); g.fillStyle = b; g.fillRect(X(s * .046) - .026 * u, Y(.05) - .026 * u, .052 * u, .052 * u); }
  if (spec.freckles) { g.fillStyle = spec.freckles; let k = 7; for (let i = 0; i < 26; i++) { k = (k * 73 + 41) % 997; const s = i % 2 ? 1 : -1, x = s * (.014 + (k % 100) / 100 * .042), y = .05 + ((k * 7) % 100) / 100 * .014 - Math.abs(x) * .05; g.globalAlpha = .55; g.beginPath(); g.ellipse(X(x), Y(y), (.0008 + (k % 5) * .00018) * u, .0009 * u, 0, 0, 7); g.fill(); } g.globalAlpha = 1; }
  if (spec.paint) { g.fillStyle = spec.paint; g.globalAlpha = .92; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) path(() => { const y = .0515 - i * .0088; g.moveTo(X(s * .026), Y(y)); g.quadraticCurveTo(X(s * .045), Y(y - .0015), X(s * (.064 - i * .006)), Y(y + .006)); g.quadraticCurveTo(X(s * .045), Y(y - .0058), X(s * .026), Y(y)); }, spec.paint); g.globalAlpha = 1; }
  if (spec.scar) { g.strokeStyle = '#b4654f'; g.lineWidth = .0017 * u; g.beginPath(); g.moveTo(X(-.05), Y(.046)); g.lineTo(X(-.037), Y(.027)); g.stroke(); g.lineWidth = .0012 * u; for (const t of [.3, .62]) { const x = -.05 + .013 * t, y = .046 - .019 * t; g.beginPath(); g.moveTo(X(x - .0035), Y(y - .002)); g.lineTo(X(x + .0035), Y(y + .002)); g.stroke(); } }
  if (spec.mark) { g.fillStyle = spec.mark; path(() => { const x = .0565, y = .054; g.moveTo(X(x), Y(y + .008)); g.quadraticCurveTo(X(x + .0052), Y(y - .001), X(x), Y(y - .003)); g.quadraticCurveTo(X(x - .0052), Y(y - .001), X(x), Y(y + .008)); }, spec.mark); }
  if (spec.age) { g.strokeStyle = '#a86a56'; g.lineWidth = .0011 * u; g.globalAlpha = .8; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(s * .02), Y(.0655)); g.quadraticCurveTo(X(s * .031), Y(.058), X(s * .043), Y(.0615)); g.stroke(); for (const k of [0, 1]) { g.beginPath(); g.moveTo(X(s * .055), Y(.076 - k * .005)); g.lineTo(X(s * .062), Y(.079 - k * .009)); g.stroke(); } g.beginPath(); g.moveTo(X(s * .0165), Y(.048)); g.quadraticCurveTo(X(s * .026), Y(.04), X(s * .0275), Y(.028)); g.stroke(); } for (const y of [.117, .124]) { g.beginPath(); g.moveTo(X(-.024), Y(y)); g.quadraticCurveTo(X(0), Y(y + .003), X(.024), Y(y)); g.stroke(); } g.globalAlpha = 1; }

  const open = { calm: 1, blink: 0, fierce: .84, shout: 1.06, smile: .9, pain: .3, focus: .7, glad: 0 }[ex];
  for (const s of [-1, 1]) {
    const shut = ex === 'glad' ? 1 : ex === 'blink' ? -1 : 0, op = ex === 'pain' && s > 0 ? 0 : ex === 'focus' && s > 0 ? .55 : open;
    g.save(); g.translate(X(s * e.x), Y(e.y)); g.scale(s, 1); g.rotate(-e.tilt * .6); const w = e.w * u / 2, h = e.h * u / 2, L = e.lash;
    if (spec.shadow) { g.fillStyle = spec.shadow; g.globalAlpha = .35; g.beginPath(); g.ellipse(w * .15, -h * .75, w * 1.12, h * .75, -.1, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (op <= .001 || (ex === 'pain' && s > 0)) { // closed: one thick curve
      const c = shut > 0 ? -1 : 1; g.fillStyle = spec.lash; g.beginPath(); g.moveTo(-w, h * .25); g.quadraticCurveTo(0, h * (.25 + c * .95), w * 1.12, h * (.05 - (c < 0 ? -.25 : .1))); g.quadraticCurveTo(0, h * (.25 + c * .95) + h * .42 * Math.max(.7, L), -w, h * .25); g.fill();
      if (c > 0) { g.lineWidth = h * .13; g.strokeStyle = spec.lash; for (const t of [.55, .8, 1.02]) { g.beginPath(); g.moveTo(w * t, h * (.62 - t * .42)); g.lineTo(w * (t + .16), h * (.9 - t * .4)); g.stroke(); } }
      g.restore(); continue;
    }
    const top = -h * op, bot = h * (op > .5 ? .92 : .6);
    const shape = () => { g.moveTo(-w * .96, h * .34); g.bezierCurveTo(-w * .86, top * .82, -w * .3, top * 1.16, w * .22, top * 1.06); g.bezierCurveTo(w * .7, top * .93, w * .98, top * .3, w * 1.0, -h * .02); g.bezierCurveTo(w * .92, bot * .72, w * .42, bot * 1.06, -w * .08, bot); g.bezierCurveTo(-w * .5, bot * .94, -w * .82, bot * .75, -w * .96, h * .34); };
    path(shape, '#fdf8f4'); g.save(); g.beginPath(); shape(); g.clip();
    // iris
    const ix = -w * .02 * 1 + (ex === 'focus' ? 0 : 0), iy = -h * .03, rx = w * .52, ry = h * 1.02, G = g.createLinearGradient(0, iy - ry, 0, iy + ry); G.addColorStop(0, spec.iris[0]); G.addColorStop(.45, spec.iris[1]); G.addColorStop(1, spec.iris[2]);
    g.fillStyle = spec.iris[0]; g.beginPath(); g.ellipse(ix, iy, rx * 1.07, ry * 1.05, 0, 0, 7); g.fill(); g.fillStyle = G; g.beginPath(); g.ellipse(ix, iy, rx * .93, ry * .93, 0, 0, 7); g.fill();
    g.globalAlpha = .5; g.strokeStyle = spec.iris[2]; g.lineWidth = w * .022; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; if (Math.sin(a) < -.2) continue; g.beginPath(); g.moveTo(ix + Math.cos(a) * rx * .5, iy + Math.sin(a) * ry * .5); g.lineTo(ix + Math.cos(a) * rx * .84, iy + Math.sin(a) * ry * .84); g.stroke(); } g.globalAlpha = 1;
    const ps = ex === 'shout' || ex === 'fierce' ? .3 : .4; g.fillStyle = '#120b1e'; g.beginPath(); g.ellipse(ix, iy, rx * ps, ry * ps * 1.1, 0, 0, 7); g.fill();
    const sg = g.createLinearGradient(0, top * 1.1, 0, top * .1); sg.addColorStop(0, 'rgba(40,20,60,.62)'); sg.addColorStop(1, 'rgba(40,20,60,0)'); g.fillStyle = sg; g.fillRect(-w * 1.1, top * 1.3, w * 2.3, -top * 1.3);
    g.restore();
    // lights sit on the same side in both eyes
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ix - s * rx * .36, iy - ry * .42 * op, rx * .25, ry * .23, -.3 * s, 0, 7); g.fill(); g.beginPath(); g.ellipse(ix + s * rx * .4, iy + ry * .42, rx * .13, ry * .11, 0, 0, 7); g.fill();
    // upper lash: a tapered brush stroke with a flick
    g.fillStyle = spec.lash; g.beginPath(); g.moveTo(-w * 1.04, h * .4); g.bezierCurveTo(-w * .92, top * .92, -w * .32, top * 1.3, w * .22, top * 1.2 - h * .06 * L); g.bezierCurveTo(w * .76, top * 1.1 - h * .12 * L, w * 1.05, top * .52, w * (1.13 + .16 * L), -h * .3 * L - h * .05); g.bezierCurveTo(w * 1.16, -h * .05, w * 1.08, h * .06, w * 1.0, h * .12); g.bezierCurveTo(w * .95, top * .3, w * .66, top * .72, w * .2, top * .83); g.bezierCurveTo(-w * .32, top * .94, -w * .82, top * .6, -w * 1.04, h * .4); g.fill();
    if (L > .9) for (const t of [.62, .86]) { g.beginPath(); g.moveTo(w * t, top * (1.18 - t * .5)); g.lineTo(w * (t + .24), top * (1.18 - t * .5) - h * .3 * L * .8); g.lineTo(w * (t + .17), top * (1.0 - t * .5)); g.fill(); }
    g.strokeStyle = spec.lash; g.lineWidth = h * .09; g.globalAlpha = .75; g.beginPath(); g.moveTo(w * .97, h * .22); g.quadraticCurveTo(w * .62, bot * 1.06, w * .1, bot * 1.05); g.stroke(); g.lineWidth = h * .075; g.globalAlpha = .55; g.beginPath(); g.moveTo(-w * .6, top * 1.32); g.quadraticCurveTo(w * .2, top * 1.62, w * .98, top * .98); g.stroke(); g.globalAlpha = 1;
    g.restore();
  }
  // brows
  const bw = { calm: [0, 0], blink: [0, 0], fierce: [-.0075, .0045], shout: [-.006, .006], smile: [.002, .001], pain: [.006, -.006], focus: [-.006, .002], glad: [.004, .002] }[ex];
  for (const s of [-1, 1]) { const x0 = .0125, x1 = .056, y0 = e.y + spec.browY + bw[0] - .001, y1 = e.y + spec.browY + bw[1] - .001 + (e.tilt > .1 ? .002 : 0), t = spec.browT; path(() => { g.moveTo(X(s * x0), Y(y0 - t * .5)); g.quadraticCurveTo(X(s * x0), Y(y0 + t * .5), X(s * (x0 + .004)), Y(y0 + t * .62)); g.quadraticCurveTo(X(s * .036), Y((y0 + y1) / 2 + .0085), X(s * x1), Y(y1)); g.quadraticCurveTo(X(s * .036), Y((y0 + y1) / 2 + .0055 - t * .55), X(s * x0), Y(y0 - t * .5)); }, spec.brow); }
  if (ex === 'fierce' || ex === 'shout' || ex === 'pain') { g.strokeStyle = spec.lip; g.globalAlpha = .6; g.lineWidth = .0012 * u; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(s * .0055), Y(e.y + .021)); g.lineTo(X(s * .0075), Y(e.y + .012)); g.stroke(); } g.globalAlpha = 1; }
  // nose: one shadow, one light
  g.fillStyle = spec.lip; g.globalAlpha = .5; path(() => { g.moveTo(X(-.0042), Y(.0425)); g.quadraticCurveTo(X(0), Y(.0388), X(.0042), Y(.0425)); g.quadraticCurveTo(X(0), Y(.0405), X(-.0042), Y(.0425)); }, spec.lip); g.globalAlpha = 1;
  // mouth
  const m = spec.mouthW / 2, my = .0212, ink = '#5a2226'; g.strokeStyle = ink; g.lineWidth = .0017 * u;
  const curve = (a, b, c, lw) => { g.lineWidth = (lw || .0017) * u; g.beginPath(); g.moveTo(X(-m * a), Y(my + b)); g.quadraticCurveTo(X(0), Y(my + c), X(m * a), Y(my + b)); g.stroke(); };
  const lip = () => { g.fillStyle = spec.lip; g.globalAlpha = .55; path(() => { g.moveTo(X(-m * .55), Y(my - .0062)); g.quadraticCurveTo(X(0), Y(my - .0105), X(m * .55), Y(my - .0062)); g.quadraticCurveTo(X(0), Y(my - .0075), X(-m * .55), Y(my - .0062)); }, spec.lip); g.globalAlpha = 1; };
  if (ex === 'calm' || ex === 'blink') { curve(.92, .0008, -.0012); lip(); } else if (ex === 'smile' || ex === 'focus') { curve(1.02, .0028, -.0036); lip(); if (ex === 'focus') { g.lineWidth = .0014 * u; g.beginPath(); g.moveTo(X(m * 1.02), Y(my + .0028)); g.lineTo(X(m * 1.2), Y(my + .005)); g.stroke(); } }
  else if (ex === 'fierce') { curve(1, -.0022, .0014, .002); lip(); }
  else { const o = { shout: [1.25, .0065, .021], glad: [1.2, .0045, .0145], pain: [1.1, .003, .0065] }[ex], a = m * o[0], hy = o[1], ly = o[2]; const sh = () => { g.moveTo(X(-a), Y(my + hy * .6)); g.quadraticCurveTo(X(0), Y(my + (ex === 'glad' ? hy * .2 : hy * 1.25)), X(a), Y(my + hy * .6)); g.bezierCurveTo(X(a * .92), Y(my - ly * .75), X(a * .4), Y(my - ly), X(0), Y(my - ly)); g.bezierCurveTo(X(-a * .4), Y(my - ly), X(-a * .92), Y(my - ly * .75), X(-a), Y(my + hy * .6)); };
    path(sh, '#6a1f2a'); g.save(); g.beginPath(); sh(); g.clip(); g.fillStyle = '#fffaf2'; if (ex === 'pain') g.fillRect(X(-a), Y(my + hy), 2 * a * u, .02 * u); else g.fillRect(X(-a), Y(my + hy * 1.3), 2 * a * u, .0062 * u); g.fillStyle = '#dd6a66'; if (ex !== 'pain') { g.beginPath(); g.ellipse(X(0), Y(my - ly * 1.02), a * .62 * u, .0085 * u, 0, 0, 7); g.fill(); } g.restore(); g.lineWidth = .0017 * u; g.beginPath(); sh(); g.stroke(); }
  g.restore();
};
E.faceSize = 1024;
E.paintFaces = function (f) {
  const spec = E.faces[f.name]; if (!spec) return; const d = f.data;
  if (!d.faceTex) { const S = E.faceSize, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const g = c.getContext('2d'); EXPR.forEach((ex, i) => { g.save(); g.translate((i % 4) * S, (i >> 2) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); E.paintFace(g, S, spec, ex); g.restore(); });
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.premultiplyAlpha = true; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; d.faceTex = t; }
  f.u.tFace.value = d.faceTex; f.expr = e => { const i = typeof e === 'number' ? e : EXPR.indexOf(e); if (i < 0) return; f.face = i; f.u.uFaceCell.value.set(i % 4, 1 - (i >> 2), .25, .5); }; f.expr(0);
};
})();
