// Behaviour for the front page. Every section reads without it; this adds the drill, the recomposing house, the
// vending machine, the fires, the bending stripes and the live 3D stage. Each loop runs only while on screen.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* run fn(time) each frame while el is near the screen; once if motion is reduced */
  function whileSeen(el, fn, margin = '0px') {
    let on = false, id = 0;
    const tick = t => { fn(t); if (on && !still) id = requestAnimationFrame(tick); };
    new IntersectionObserver(([e]) => { on = e.isIntersecting; cancelAnimationFrame(id); if (on) id = requestAnimationFrame(tick); }, { rootMargin: margin }).observe(el);
  }

  /* ---- doors open into their world ---- */
  const go = (section, door) => {
    const land = () => { section.scrollIntoView({ behavior: 'instant' }); history.pushState(null, '', '#' + section.id); };
    if (still || !document.startViewTransition) { land(); return; }
    door.style.viewTransitionName = 'world';
    document.startViewTransition(() => { door.style.viewTransitionName = ''; section.style.viewTransitionName = 'world'; land(); }).finished.finally(() => { section.style.viewTransitionName = ''; });
  };
  $$('.door').forEach(d => d.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    const s = document.getElementById(d.hash.slice(1)); if (s) { e.preventDefault(); go(s, d); }
  }));

  /* ---- section rail ---- */
  const rail = $('.rail'), worlds = $$('.world'), links = $$('a', rail);
  new IntersectionObserver(([e]) => rail.classList.toggle('show', !e.isIntersecting)).observe($('.hero'));
  const here = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach((a, i) => worlds[i] === e.target ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }), { rootMargin: '-50% 0px -50% 0px' });
  worlds.forEach(w => here.observe(w));

  /* ---- strata: grit, drill, lamp ---- */
  const ground = $('.ground');
  if (ground) {
    const c = document.createElement('canvas'); c.width = c.height = 360; const g = c.getContext('2d');
    for (let i = 0; i < 5200; i++) { const v = Math.random() < .5 ? 0 : 255, r = Math.random() ** 6 * 7 + .5; g.fillStyle = `rgba(${v},${v},${v},${.12 + Math.random() * .4})`; g.beginPath(); g.ellipse(Math.random() * 360, Math.random() * 360, r * 1.7, r, Math.random() * .6 - .3, 0, 7); g.fill(); }
    ground.style.setProperty('--grit', `url(${c.toDataURL()})`);
    if (!still) {
      const shaft = $('.shaft'), lamp = $('.lamp'), fossils = $$('.fossil');
      whileSeen(ground, () => {
        const b = ground.getBoundingClientRect(), h = innerHeight;
        shaft.style.height = clamp(h * .55 - b.top, 60, b.height - 40) + 'px';
        fossils.forEach(f => { const r = f.parentElement.getBoundingClientRect(); f.style.setProperty('--p', clamp((r.top + r.height / 2) / h, -.5, 1.5).toFixed(3)); });
      });
      ground.addEventListener('pointermove', e => { const b = ground.getBoundingClientRect(); lamp.style.opacity = 1; lamp.style.transform = `translate(${e.clientX - b.left}px,${e.clientY - b.top}px)`; }, { passive: true });
      ground.addEventListener('pointerleave', () => { lamp.style.opacity = 0; });
    }
  }

  /* ---- De Stijl: recompose ---- */
  const house = $('.house'), re = $('#recompose');
  if (re) {
    let v = 0; const parts = $$('.p', house);
    re.addEventListener('click', () => {
      const set = () => { house.classList.remove('v1', 'v2'); v = (v + 1) % 3; if (v) house.classList.add('v' + v); };
      if (still || !document.startViewTransition) return set();
      parts.forEach((p, i) => { p.style.viewTransitionName = 'p' + i; });
      document.startViewTransition(set).finished.finally(() => parts.forEach(p => { p.style.viewTransitionName = ''; }));
    });
  }

  /* ---- vending machine ---- */
  const machine = $('.machine');
  if (machine) {
    const lcd = $('#lcd'), out = $('#dropped'); let timer = 0;
    const pick = (slug, quiet) => {
      const slot = $(`.slot[data-pick="${slug}"]`); if (!slot) return;
      $$('.tag').forEach(t => t.classList.toggle('on', t.id === slug));
      $$('[data-pick]', machine).forEach(k => k.classList.toggle('on', k.dataset.pick === slug));
      lcd.textContent = $('b', slot).textContent;
      const show = () => { out.innerHTML = $('svg', slot).innerHTML; out.classList.remove('in'); void out.getBoundingClientRect(); if (!quiet) out.classList.add('in'); };
      const tag = document.getElementById(slug); tag.classList.remove('fresh'); if (!quiet && !still) { void tag.offsetWidth; tag.classList.add('fresh'); }
      clearTimeout(timer); $$('.slot.fall').forEach(s => s.classList.remove('fall'));
      if (quiet || still) return show();
      out.innerHTML = ''; void slot.offsetWidth; slot.classList.add('fall');
      timer = setTimeout(show, 560); setTimeout(() => slot.classList.remove('fall'), 760);
    };
    machine.addEventListener('click', e => {
      const k = e.target.closest('[data-pick]'); if (!k) return; e.preventDefault(); pick(k.dataset.pick);
      const tags = $('.tags'), r = tags.getBoundingClientRect(); /* the shelf of cards, since the card itself is mid-jump */ if (r.top < 0 || r.top > innerHeight * .5) tags.scrollIntoView({ block: 'start' });
    });
    const first = $('.tag.on'); if (first) pick(first.id, true);
    window.pickProduct = slug => pick(slug, true);

    /* the product in use: pictures turn by themselves until a move is pressed; Kolom's demo plays its own and says which */
    $$('.use').forEach(use => {
      const keys = $$('.moves button', use), pics = $$('.screen img', use), said = $$('.told li', use), live = $('.live', use); let at = 0, seen = false, mine = false, timer = 0, frame = null;
      const show = n => { at = n; keys.forEach((k, i) => k.setAttribute('aria-pressed', String(i === n))); said.forEach((l, i) => l.classList.toggle('on', i === n)); if (!live) pics.forEach((p, i) => p.classList.toggle('on', i === n)); };
      const turn = () => { clearInterval(timer); if (seen && !mine && !live && !still) timer = setInterval(() => show((at + 1) % keys.length), 4200); };
      keys.forEach((k, i) => k.addEventListener('click', () => { mine = true; show(i); turn(); if (frame) frame.contentWindow.postMessage({ play: i }, '*'); }));
      if (live) {
        addEventListener('message', e => { if (frame && e.source === frame.contentWindow && keys[e.data.kolom]) { live.classList.add('up'); show(e.data.kolom); } });
        new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); frame = document.createElement('iframe'); frame.title = 'Kolom, simulated: a Mac you can use'; frame.src = live.dataset.src; live.append(frame); }, { rootMargin: '700px' }).observe(live);
      }
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !mine && !live) show(0); turn(); }, { threshold: .4 }).observe(use);
    });
  }

  /* ---- six campfires ----
     Each column loses heat at a rate set so its flame averages the height its number calls for. */
  const cv = $('#fires');
  if (cv) {
    const g = cv.getContext('2d', { alpha: false }), data = $$('.camp li').map(l => ({ v: +l.dataset.v, own: l.dataset.own === '1' })), top = Math.max(...data.map(d => d.v));
    const ramp = stops => Array.from({ length: 37 }, (_, i) => { const p = i / 36 * (stops.length - 1), k = Math.min(stops.length - 2, p | 0), f = p - k; return stops[k].map((a, j) => a + (stops[k + 1][j] - a) * f); });
    const hot = ramp([[30, 6, 20], [120, 16, 12], [214, 50, 8], [255, 110, 0], [255, 176, 28], [255, 232, 120], [255, 252, 224]]), cold = ramp([[12, 12, 40], [18, 34, 110], [30, 80, 210], [60, 140, 255], [130, 196, 255], [200, 232, 255], [250, 253, 255]]);
    let W = 0, H = 0, floor = 0, heat, cool, own, sky, img, last = 0;
    const size = () => {
      const px = innerWidth < 700 ? 3 : 4, w = Math.round(cv.clientWidth / px), h = Math.round(cv.clientHeight / px); if (w === W && h === H) return;
      W = cv.width = w; H = cv.height = h; floor = Math.round(H * .93); heat = new Float32Array(W * H); cool = new Float32Array(W); own = new Uint8Array(W);
      const slot = W / data.length, wide = Math.min(slot * .8, 60), max = floor * .74;
      data.forEach((d, n) => { const mid = slot * (n + .5); for (let x = Math.ceil(mid - wide / 2); x < mid + wide / 2; x++) { const u = (x - mid) / (wide / 2); cool[x] = 33 / Math.max(1.2, max * d.v / top * (1 - u * u * .8)); own[x] = d.own ? 1 : 0; } });
      g.fillStyle = '#0b0b1e'; g.fillRect(0, 0, W, H);
      for (let y = floor * .45 | 0; y < floor; y++) { g.fillStyle = `rgba(74,34,84,${((y / floor - .45) * .9).toFixed(3)})`; g.fillRect(0, y, W, 1); }
      let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < W * .55; i++) { g.fillStyle = r() < .2 ? '#fff' : '#77719c'; g.fillRect(r() * W | 0, r() * floor * .7 | 0, 1, 1); }
      g.fillStyle = '#f6e7bd'; g.fillRect(W * .6 - 7 | 0, H * .17 | 0, 12, 16); g.fillRect(W * .6 - 9 | 0, (H * .17 | 0) + 2, 16, 12); g.fillStyle = '#d8c48d'; g.fillRect(W * .6 - 4 | 0, (H * .17 | 0) + 4, 3, 3); g.fillRect(W * .6 + 1 | 0, (H * .17 | 0) + 9, 2, 2);
      const pine = (x, h, c) => { g.fillStyle = c; for (let y = 0; y < h; y++) { const w = 1 + ((y % 7) * .75 + y * .22) | 0; g.fillRect(x - w, floor - h + y, w * 2 + 1, 1); } };
      for (let x = 0; x < W; x += 6 + r() * 8) pine(x | 0, 22 + r() * 34 | 0, '#17142f'); for (let x = 0; x < W; x += 12 + r() * 26) pine(x | 0, 14 + r() * 24 | 0, '#0f0c22');
      g.fillStyle = '#241019'; g.fillRect(0, floor, W, H - floor);
      data.forEach((d, n) => { const mid = slot * (n + .5) | 0; g.fillStyle = '#5a2d17'; g.fillRect(mid - wide * .45 | 0, floor + 1, wide * .9 | 0, 3); g.fillStyle = '#7c4322'; g.fillRect(mid - wide * .36 | 0, floor - 1, wide * .72 | 0, 2); });
      sky = g.getImageData(0, 0, W, H); img = g.createImageData(W, H);
    };
    const step = () => {
      const base = (floor - 1) * W; for (let x = 0; x < W; x++) heat[base + x] = cool[x] ? 36 : 0;
      for (let y = 0; y < floor - 1; y++) for (let x = 1; x < W - 1; x++) {
        const c = cool[x], from = (y + 1) * W + x; if (!c) { heat[y * W + x] = 0; continue; }
        const lean = Math.random() * 3 | 0, src = cool[x + lean - 1] ? from + lean - 1 : from; heat[y * W + x] = Math.max(0, heat[src] - Math.random() * 2 * c);
      }
    };
    const paint = () => {
      const o = img.data; o.set(sky.data);
      for (let i = 0; i < floor * W; i++) { const h = heat[i] | 0; if (h > 2) { const p = (own[i % W] ? hot : cold)[h], j = i * 4; o[j] = p[0]; o[j + 1] = p[1]; o[j + 2] = p[2]; } }
      g.putImageData(img, 0, 0);
    };
    const warm = () => { size(); for (let i = 0; i < floor * 1.2; i++) step(); paint(); };
    let lit = false;
    whileSeen(cv, t => { if (!lit) { lit = true; warm(); return; } if (t - last < 42) return; last = t; const w = W; size(); if (w !== W) warm(); step(); paint(); });
    if (still) addEventListener('resize', warm);
  }

  /* ---- bending stripes ---- */
  const st = $('#stripes');
  if (st) {
    const gl = st.getContext('webgl', { antialias: false });
    if (!gl) st.remove(); else {
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 r,m;uniform float t,s,f;
        void main(){vec2 q=gl_FragCoord.xy/s;float x=q.x,y=q.y;
          float b=sin(y*.0062+t*.5)*58.+sin(y*.0137-t*.33+x*.0021)*30.+sin(x*.004+t*.21)*34.;
          vec2 d=q-m;float k=exp(-dot(d,d)/52000.);b+=k*d.x*1.25+k*sin(length(d)*.03-t*2.)*16.;
          float u=(x+b)/28.,a=abs(fract(u)-.5)*2.;gl_FragColor=vec4(vec3(smoothstep(.5-f,.5+f,a)),1.);}`));
      gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      const U = n => gl.getUniformLocation(pr, n), ur = U('r'), um = U('m'), ut = U('t'), us = U('s'), uf = U('f'), host = st.parentElement, m = [innerWidth * .7, 500], to = [...m];
      host.addEventListener('pointermove', e => { const b = host.getBoundingClientRect(); to[0] = e.clientX - b.left; to[1] = b.bottom - e.clientY; }, { passive: true });
      whileSeen(host, t => {
        const s = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(host.clientWidth * s), h = Math.round(host.clientHeight * s); if (st.width !== w || st.height !== h) { st.width = w; st.height = h; gl.viewport(0, 0, w, h); }
        m[0] += (to[0] - m[0]) * .08; m[1] += (to[1] - m[1]) * .08;
        gl.uniform2f(ur, w, h); gl.uniform2f(um, m[0], m[1]); gl.uniform1f(ut, still ? 2 : t / 1000); gl.uniform1f(us, s); gl.uniform1f(uf, .075 / s); gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
    }
  }

  /* ---- STOWORK unfolds as you scroll ---- */
  const run = $('.run');
  if (run && !still && !(navigator.connection && navigator.connection.saveData)) {
    const stage = $('.stage', run), dir = '3d/portable-office/', load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = dir + src; s.onload = ok; s.onerror = no; document.head.append(s); });
    const STEPS = [[0, 0, 'Stowed, carry-on size'], [.15, 12, 'Unlatched and open'], [.45, 40, 'Monitors up'], [.7, 62, 'Three screens'], [.85, 78, 'Mic and camera out'], [1, 105, 'Ready to work']];
    const build = async () => {
      for (const s of ['vendor/three.min.js', 'src/caseModel.js', 'src/studio.js']) await load(s);
      const S = window.StoworkStudio, r = S.makeRenderer($('canvas', stage)), scene = new THREE.Scene(), model = window.createPortableOffice(), small = matchMedia('(pointer:coarse)').matches;
      S.dress(scene, r, 'hotel', { shadowSize: small ? 1024 : 2048 }); scene.add(model.root);
      const cam = new THREE.PerspectiveCamera(30, 1, 2, 2000), clock = $('.step b', stage), label = $('.step span', stage); let w = 0, h = 0, was = -1, cur = 0, spin = 0, turn = 0, swas = 9;
      r.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75)); run.classList.add('live');
      stage.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') turn = (e.clientX / innerWidth - .5) * -.7; }, { passive: true });
      whileSeen(run, () => {
        const b = run.getBoundingClientRect(), t = clamp(-b.top / (b.height - innerHeight) * 1.12), sz = stage.clientWidth !== w || stage.clientHeight !== h;
        cur += (t - cur) * .14; if (Math.abs(t - cur) < .0004) cur = t; spin += (turn - spin) * .06;
        if (!sz && cur === was && Math.abs(spin - swas) < .0005) return; was = cur; swas = spin;
        if (sz) { w = stage.clientWidth; h = stage.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; }
        model.setDeploy(cur); S.placeCamera(cam, cur, w / h, S.VIEW.az + spin + (1 - cur) * .5); cam.setViewOffset(w, h, 0, w > 800 ? h * .06 : h * .1, w, h); r.render(scene, cam); stage.classList.add('on');
        let i = STEPS.length - 1; while (i && cur < STEPS[i][0] - .004) i--; const a = STEPS[i], z = STEPS[i + 1] || a, sec = Math.round(a[1] + (z[0] > a[0] ? (cur - a[0]) / (z[0] - a[0]) * (z[1] - a[1]) : 0));
        clock.textContent = `${sec / 60 | 0}:${String(sec % 60).padStart(2, '0')}`; label.textContent = a[2];
      });
    };
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); build().catch(() => run.classList.remove('live')); } }, { rootMargin: '1600px' }); near.observe(run);
  }

  /* ---- finder ---- */
  const fb = $$('.fl button');
  fb.forEach(b => b.addEventListener('click', () => { fb.forEach(x => x.setAttribute('aria-pressed', String(x === b))); $$('.cols li').forEach(l => l.classList.toggle('off', b.dataset.filter !== 'all' && l.dataset.status !== b.dataset.filter)); }));
  /* a link to one product turns the machine to it first */
  const reveal = () => { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t && t.classList.contains('tag')) { window.pickProduct(t.id); t.scrollIntoView({ block: 'center', behavior: 'instant' }); } else if (t && t.id) t.scrollIntoView({ behavior: 'instant' }); };
  addEventListener('hashchange', reveal); reveal();
  /* Fonts and pictures move the page while it loads, so land again on a shared link until the reader takes over. */
  if (location.hash) { let mine = true; for (const n of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(n, () => { mine = false; }, { once: true, passive: true }); const again = () => mine && reveal(); addEventListener('load', () => { again(); for (const d of [150, 600, 1500]) setTimeout(again, d); }); document.fonts.ready.then(again); }
  $$('.cols a').forEach(a => a.addEventListener('click', () => { if (a.hash === location.hash) setTimeout(reveal); }));
})();
