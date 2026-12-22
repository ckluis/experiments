// The front page's moving drawings that CSS alone can't run (drawn by build/drawings.mjs, see also life.css).
// Nothing here runs off screen, and with reduced motion each drawing is drawn once and left still.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
  const el = (n, a, to) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); to.append(e); return e; };

  /* fn(seconds since it was first seen, seconds since the last frame) while el is on screen; once if motion is reduced */
  function run(host, fn) {
    let id = 0, was = 0, t = 0;
    const tick = now => { const dt = Math.min(.05, (now - was) / 1000 || 0); was = now; t += dt; fn(t, dt); if (!still) id = requestAnimationFrame(tick); };
    new IntersectionObserver(([e]) => { cancelAnimationFrame(id); if (e.isIntersecting) { was = performance.now(); id = requestAnimationFrame(tick); } }).observe(host);
  }

  /* ---- loops pause and beats stop while nobody is looking ---- */
  const watch = new IntersectionObserver(es => es.forEach(({ target: e, isIntersecting: on }) => {
    e.classList.toggle('seen', on);
    if (e.ownerSVGElement === null && e.pauseAnimations) on && !still ? e.unpauseAnimations() : e.pauseAnimations();
    clearInterval(e.beat); if (on && !still && e.dataset.beats) e.beat = setInterval(() => { e.dataset.s = (+e.dataset.s + 1) % +e.dataset.beats; }, +e.dataset.ms);
  }));
  $$('[data-live]').forEach(e => watch.observe(e)); const map = $('.map svg'); if (map) { map.pauseAnimations(); watch.observe(map); }

  /* ---- kern: a shell that never stops growing ---- */
  const shell = $('[data-run=shell]');
  if (shell && !still) {
    const ps = $$('text', shell);
    run(shell, t => { const f = t * .9 % 1; ps.forEach((p, i) => { const k = i + f, a = k * .33 - t * .1, r = 9 * Math.exp(.0445 * k); p.setAttribute('transform', `translate(${(200 + Math.cos(a) * r).toFixed(1)} ${(156 + Math.sin(a) * r).toFixed(1)}) rotate(${(a * 57.3 + 180).toFixed(1)}) scale(${((10 + r * .62) / +p.getAttribute('font-size')).toFixed(3)})`); p.style.opacity = clamp(Math.min(k / 4, (64 - k) / 5)).toFixed(2); }); });
  }

  /* ---- eigen: a crystal that turns ---- */
  const gem = $('[data-run=gem] .gem');
  if (gem && !still) {
    const V = [[0, 1.38, 0], [0, -1.38, 0]], F = [];
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; V.push([Math.cos(a), .52, Math.sin(a)]); } for (let i = 0; i < 6; i++) { const a = (i + .5) * Math.PI / 3; V.push([Math.cos(a) * .8, -.78, Math.sin(a) * .8]); }
    for (let i = 0; i < 6; i++) { const n = (i + 1) % 6; F.push([0, 2 + i, 2 + n], [2 + i, 8 + i, 2 + n], [2 + n, 8 + i, 8 + n], [1, 8 + n, 8 + i]); }
    gem.replaceChildren(); const poly = F.map(() => el('polygon', {}, gem)), L = [-.45, .7, -.56];
    run(gem.ownerSVGElement, t => {
      const a = t * .5, c = Math.cos(a), s = Math.sin(a), tilt = .22 + Math.sin(t * .4) * .1, ct = Math.cos(tilt), st = Math.sin(tilt);
      const P = V.map(([x, y, z]) => { const X = x * c - z * s, Z = x * s + z * c; return [X, y * ct - Z * st, y * st + Z * ct]; });
      F.forEach((f, i) => {
        const [A, B, C] = f.map(k => P[k]), u = B.map((v, k) => v - A[k]), w = C.map((v, k) => v - A[k]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n); n = n.map(v => v / l);
        if (n[0] * (A[0] + B[0] + C[0]) + n[1] * (A[1] + B[1] + C[1]) + n[2] * (A[2] + B[2] + C[2]) < 0) n = n.map(v => -v);
        const p = poly[i]; if (n[2] >= 0) { p.style.display = 'none'; return; } p.style.display = '';
        const g = clamp(n[0] * L[0] + n[1] * L[1] + n[2] * L[2]), h = g ** 6, col = [mix(34, 150, g) + h * 90, mix(104, 226, g) + h * 28, mix(112, 218, g) + h * 34].map(v => Math.min(255, v | 0));
        p.setAttribute('points', f.map(k => `${(190 + P[k][0] * 96).toFixed(1)},${(151 - P[k][1] * 98).toFixed(1)}`).join(' ')); const fill = `rgb(${col})`; p.setAttribute('fill', fill); p.setAttribute('stroke', fill);
      });
    });
  }

  /* ---- taal: a process dies, its supervisor starts it again ---- */
  const tree = $('[data-run=tree]');
  if (tree && !still) {
    const by = (tag, n) => $(`${tag}[data-n="${n}"]`, tree), leaves = $$('[data-leaf]', tree), paths = $$('path', tree), fill = $('.fill', tree), any = a => a[Math.random() * a.length | 0];
    const msgs = Array.from({ length: 7 }, () => ({ c: el('circle', { class: 'msg', r: 5 }, fill), k: Math.random(), up: false, p: any(paths) })); let next = 1.5, ill = null;
    run(tree, (t, dt) => {
      for (const m of msgs) { m.k += dt * 1.5; if (m.k >= 1) { m.k = 0; m.up = Math.random() < .35; m.p = any(paths); } const p = m.p.getPointAtLength((m.up ? 1 - m.k : m.k) * m.p.getTotalLength()); m.c.setAttribute('cx', p.x); m.c.setAttribute('cy', p.y); m.c.style.opacity = m.p.classList.contains('dead') ? 0 : 1; }
      if (t < next) return;
      if (!ill) { ill = any(leaves); ill.classList.add('sick'); next = t + .5; }
      else if (!ill.classList.contains('dead')) { ill.classList.add('dead'); by('path', ill.dataset.n).classList.add('dead'); next = t + .9; }
      else { ill.classList.remove('dead', 'sick'); by('path', ill.dataset.n).classList.remove('dead'); ill = null; next = t + 1.1; }
    });
  }

  /* ---- streng: packages can't get in ---- */
  const amber = $('[data-run=amber]');
  if (amber && !still) {
    const bits = Array.from({ length: 9 }, (_, i) => ({ e: el('rect', { width: 17, height: 17, x: -8.5, y: -8.5, rx: 2, fill: ['#ff6f59', '#7fd6cf', '#ffe2b4'][i % 3] }, amber), w: i * .5, r: 0, s: 0 }));
    const send = b => { const a = Math.random() * 6.283, v = 110 + Math.random() * 70, g = a + Math.PI + (Math.random() - .5) * .7; b.x = 200 + Math.cos(a) * 250; b.y = 152 + Math.sin(a) * 235; b.vx = Math.cos(g) * v; b.vy = Math.sin(g) * v; b.s = (Math.random() - .5) * 120; b.hit = 0; };
    run(amber, (t, dt) => bits.forEach(b => {
      if (b.w > 0) { b.w -= dt; b.e.style.opacity = 0; if (b.w <= 0) send(b); return; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.s * dt; const nx = (b.x - 200) / 158, ny = (b.y - 152) / 145, d = Math.hypot(nx, ny);
      if (d < 1 && !b.hit) { let a = nx / 158, c = ny / 145; const l = Math.hypot(a, c); a /= l; c /= l; const k = 2 * (b.vx * a + b.vy * c); b.vx = (b.vx - k * a) * .8; b.vy = (b.vy - k * c) * .8; b.s *= -4; b.hit = 1; }
      if (d > 1.75) { b.w = Math.random() * 1.5; } b.e.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.r.toFixed(0)})`); b.e.style.opacity = clamp((1.7 - d) * 3).toFixed(2);
    }));
  }

  /* ---- chord: the strings ring ---- */
  const strings = $('[data-run=strings]'); let pluck = () => {};
  if (strings) {
    const ls = $$('.strings path', strings), ys = ls.map((_, i) => 40 + i * 14), ns = $('.notes', strings); let at = -9, now = 0, next = 0;
    pluck = () => { at = now; next = now + 4.2; };
    if (!still) run(strings, t => { now = t; if (t > next) pluck(); const d = t - at, amp = 11 * Math.exp(-d * 1.7); ls.forEach((l, i) => l.setAttribute('d', `M0 ${ys[i]}Q90 ${(ys[i] + Math.sin(d * (30 + i * 5)) * amp).toFixed(2)} 180 ${ys[i]}`)); const up = next - t; ns.setAttribute('transform', `translate(0 ${(up < .45 ? -26 * Math.sin((.45 - up) / .45 * Math.PI) : 0).toFixed(1)})`); });
  }

  /* ---- the three music frameworks can be heard ---- */
  let audio, stop = () => {};
  const TUNES = {
    chord: () => [[0, 48, 3.2], [0, 55, 3.2], [.03, 64, 3.2], [.05, 67, 3.2], [.07, 71, 3.2], [.09, 74, 3.2]],
    fugue: () => { const s = [[0, 0, .5], [.5, 7, .5], [1, 3, .5], [1.5, 0, .5], [2, -1, .5], [2.5, 0, .25], [2.75, 2, .25], [3, 3, 1]], c = [[4, 5, .5], [4.5, 3, .5], [5, 2, .5], [5.5, 0, .5], [6, 7, .5], [6.5, 5, .5], [7, 3, 1]], out = []; [[0, 62], [4, 69], [8, 50]].forEach(([at, k]) => { for (const [t, n, d] of s) out.push([at + t, k + n, d]); if (at < 8) for (const [t, n, d] of c) out.push([at + t, k + n - (at ? 12 : 0), d]); }); out.push([12, 62, 2], [12, 65, 2], [12, 69, 2], [12, 50, 2]); return out.map(([t, n, d]) => [t * .42, n, d * .5]); },
    realbook: () => [[0, 50, 1], [0, 60, 1], [0, 65, 1], [0, 74, .3], [.33, 72, .3], [.5, 69, .3], [.83, 65, .4], [1.3, 43, 1], [1.3, 59, 1], [1.3, 65, 1], [1.3, 71, .3], [1.63, 74, .3], [1.8, 68, .3], [2.13, 65, .4], [2.6, 48, 2], [2.6, 59, 2], [2.6, 64, 1.6], [2.6, 67, 1.6]],
  };
  $$('.play').forEach(b => b.addEventListener('click', () => {
    const mine = b.classList.contains('on'); stop(); if (mine) return;
    audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); const out = audio.createGain(), low = audio.createBiquadFilter(); low.frequency.value = 2200; out.gain.value = .5; out.connect(low).connect(audio.destination);
    const t0 = audio.currentTime + .06, notes = TUNES[b.dataset.tune](); let end = 0;
    for (const [t, n, d] of notes) for (const [mul, vol, type] of [[1, .17, 'triangle'], [2, .035, 'sine']]) { const o = audio.createOscillator(), g = audio.createGain(), s = t0 + t; o.type = type; o.frequency.value = 440 * 2 ** ((n - 69) / 12) * mul; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .012); g.gain.exponentialRampToValueAtTime(.0008, s + d + .5); o.connect(g).connect(out); o.start(s); o.stop(s + d + .55); end = Math.max(end, t + d + .6); }
    if (b.dataset.tune === 'chord') pluck(); b.classList.add('on'); const id = setTimeout(() => stop(), end * 1000);
    stop = () => { clearTimeout(id); out.gain.setTargetAtTime(0, audio.currentTime, .04); b.classList.remove('on'); stop = () => {}; };
  }));

  /* ---- baton: a train that loses a carriage at every version ---- */
  const cars = $('[data-run=cars]');
  if (cars && !still) {
    const line = $('#ln-baton'), len = line.getTotalLength(), cs = $$('g', cars), HOP = 1.05, LAST = 6 * HOP, GO = 2.6, END = LAST + GO + 2.6;
    const lead = t => { if (t >= LAST) return mix(540, len, ease(clamp((t - LAST - .3) / GO))); const i = t / HOP | 0; return 90 * (i + ease(clamp((t / HOP - i - .22) / .78))); };
    run(map, t => { t %= END; const s = lead(t), fade = clamp(Math.min(t * 3, (END - t) * 2)); cs.forEach((c, j) => { const off = (7 - j) * HOP, gone = j && t > off ? t - off : 0, d = (gone ? lead(off) : s) - j * 27, p = d < 0 ? { x: 50 + d, y: 110 } : line.getPointAtLength(d), q = d < 0 ? p : line.getPointAtLength(Math.min(len, d + 2)), a = d >= 0 && d + 2 < len ? Math.atan2(q.y - p.y, q.x - p.x) * 57.3 : 0; c.setAttribute('transform', `translate(${p.x.toFixed(1)} ${(p.y + gone * gone * 150).toFixed(1)}) rotate(${(a + gone * 70).toFixed(1)})`); c.style.opacity = (fade * clamp(1 - gone * 1.3)).toFixed(2); }); });
  }

  /* ---- gallery: the roofs lift, the fire is lit; three modules slide one by one ---- */
  $$('.scrub').forEach(s => {
    const n = s.classList.contains('leaves') ? 4 : 3; let k = 0, next = 2; if (still) { s.dataset.n = n - 1 - (n > 3 ? 2 : 0); return; }
    const c = n === 3 ? document.createElement('canvas') : null, g = c && c.getContext('2d'), sparks = Array.from({ length: 70 }, () => ({ l: Math.random() }));
    if (c) s.append(c); s.addEventListener('click', () => { next = 0; });
    run(s, (t, dt) => {
      if (t > next) { s.dataset.n = k = (k + 1) % n; next = t + (c && k === 2 ? 6 : 3.2); }
      if (!c || k !== 2) return; const w = c.clientWidth, h = c.clientHeight; if (c.width !== w) { c.width = w; c.height = h; } g.clearRect(0, 0, w, h);
      for (const p of sparks) { p.l -= dt * (p.v || .4); if (p.l <= 0) { p.l = 1; p.v = .25 + Math.random() * .5; p.x = .398 + Math.random() * .045; p.y = .57; p.d = (Math.random() - .3) * .16; p.w = Math.random() * 6; } if (!p.x) continue; const q = 1 - p.l, x = (p.x + p.d * q + Math.sin(q * 9 + p.w) * .006) * w, y = (p.y - q * .62) * h; g.fillStyle = `rgba(255,${150 + p.l * 90 | 0},${60 * p.l | 0},${(p.l * .95).toFixed(2)})`; g.fillRect(x, y, 2.4, 2.4 + p.l * 3); }
    });
  });

  /* ---- wijzer: turn the dial and the day turns with it ---- */
  const coast = $('.coast');
  if (coast) {
    const cv = $('canvas', coast), hand = $('.hand', coast), face = $('.dial', coast), clock = $('.clock', coast), next = $('.left strong', coast), range = $('.turn input', coast), arcs = $$('.meet', coast), spent = $('.spent', coast), hh = $$('.hh', coast), mm = $$('.mm', coast), what = $$('.what', coast), orb = $('.orb', coast);
    const MEET = [[540, 570, 'Standup'], [660, 705, 'Dentist'], [840, 900, 'Budget review'], [990, 1020, 'Call Mom'], [1080, 1140, 'Dinner with Sarah']], DAWN = 338, DUSK = 1205, SKY = [[164, 'Low tide'], [DAWN, 'Sunrise'], [388, 'Moonset'], [873, 'Low tide'], [DUSK, 'Sunset'], [1248, 'Moonrise'], [1276, 'High tide']];
    const TIDE = cv.dataset.tide.split(' ').map(Number), tide = q => { const i = q / 30 | 0, k = q / 30 - i; return TIDE[i] * (1 - k) + TIDE[i + 1] * k; };
    const at = m => `${m / 60 | 0}:${String(m % 60 | 0).padStart(2, '0')}`; let m = still ? 535 : 300, hold = 0, said = -1, drag = false;
    const tell = () => {
      const q = Math.floor(m / 5) * 5; hand.style.transform = `rotate(${(m / 4 - 180).toFixed(2)}deg)`; spent.setAttribute('stroke-dasharray', `${m.toFixed(1)} 1440`); if (q === said) return; said = q; clock.textContent = at(q); range.value = q; 
      const i = MEET.findIndex(([a, b]) => q >= a && q < b), sky = SKY.find(([t]) => q >= t - 5 && q < t + 40), then = MEET.find(([a]) => a > q); arcs.forEach((a, k) => a.classList.toggle('now', k === i));
      next.textContent = i >= 0 ? `${MEET[i][2]}, until ${at(MEET[i][1])}` : sky ? `${sky[1]}, ${at(sky[0])}` : then ? `Yours until ${at(then[0])}: ${then[2]}` : 'Nothing left to owe today';
      const free = (a, z) => Math.max(0, z - a - MEET.reduce((s, [x, y]) => s + Math.max(0, Math.min(y, z) - Math.max(x, a)), 0)), lit = free(Math.max(q, DAWN), DUSK), left = lit || free(q, 1440), of = !lit ? 'of evening, still yours' : q < DAWN ? 'of light ahead, yours' : 'of light, still yours';
      for (const k of [0, 1]) { hh[k].textContent = left / 60 | 0; mm[k].textContent = String(left % 60).padStart(2, '0'); what[k].textContent = of; }
      const up = q >= DAWN && q < DUSK; orb.setAttribute('fill', up ? '#fffbe6' : '#141b46'); orb.setAttribute('stroke', up ? '#ffb300' : '#ffdf8a'); range.setAttribute('aria-valuetext', `${at(q)}, ${left / 60 | 0} h ${left % 60} min ${of}`);
    };
    const gl = cv.getContext('webgl', { antialias: false }); let draw = () => {};
    if (gl) {
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; }, pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 r;uniform float t,h,hz;
        float H(vec2 p){p=fract(p*vec2(127.31,311.73));p+=dot(p,p+34.53);return fract(p.x*p.y);}
        float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
        float B(vec2 p){float a=0.,w=.5;for(int i=0;i<3;i++){a+=w*N(p);p=p*2.03+17.;w*=.5;}return a;}
        vec2 body(float a,float b){float len=mod(b-a,24.),k=mod(h-a,24.)/len;if(k>1.){float o=(k-1.)*len/(24.-len);return vec2(o<.5?1.04:-.04,-sin(3.1416*o)*.6);}return vec2(k,sin(3.1416*k));}
        vec3 sky(vec2 q,vec2 s,float day,float glow,float cl){float y=max(q.y,0.);
          vec3 d=mix(vec3(.62,.79,.92),vec3(.13,.36,.68),smoothstep(0.,.75,y)),n=mix(vec3(.075,.11,.22),vec3(.012,.02,.06),smoothstep(0.,.7,y)),c=mix(n,d,day);
          float near=exp(-pow((q.x-s.x)*1.1,2.));c+=glow*(vec3(1.,.42,.12)*exp(-y*5.)*(.35+.75*near)+vec3(.55,.16,.34)*exp(-y*2.2)*.42);
          vec3 cc=mix(mix(vec3(.05,.065,.12),vec3(.86,.89,.93),day),vec3(1.,.5,.33),glow*.6);return mix(c,mix(cc,vec3(.42,.47,.55)*max(day,.15),cl*.75),smoothstep(.62-cl*.42,.95-cl*.3,B(vec2(q.x*2.2+t*.012,y*5.5+3.)))*(.55+.4*cl));}
        void main(){float A=r.x/r.y;vec2 q=gl_FragCoord.xy/r.y;q.x/=A;q.y-=hz;
          vec2 S=body(5.636,20.08),M=body(20.807,6.46);float up=1.-hz;S.x=mix(.04,.96,S.x);M.x=mix(.04,.96,M.x);S.y*=up*.42;M.y*=up*.42;
          float day=smoothstep(-.1,.2,S.y),glow=exp(-pow((S.y-.015)*9.,2.)),cl=0.;
          bool sea=q.y<0.;float dp=-q.y/hz;vec2 p=q;
          if(sea){float w=(N(vec2(q.x*A*9./(dp+.05),20./(dp+.06)+t*.9))-.5)+(N(vec2(q.x*A*26./(dp+.05),60./(dp+.06)-t*1.7))-.5)*.6;p.y=-q.y*1.25+w*.05*(.3+dp);p.x+=w*.012;}
          vec3 c=sky(p,S,day,glow,cl);vec2 a=vec2(A,1.);
          if(!sea){float st=step(.9965,H(floor(q*a*260.)));c+=st*pow(1.-day,4.)*(1.-cl)*smoothstep(0.,.2,q.y)*(.5+.5*sin(t*2.+H(floor(q*a*260.)+3.)*40.))*vec3(.9,.93,1.);
            float ds=length((q-S)*a),dm=length((q-M)*a);c+=mix(vec3(1.,.55,.2),vec3(1.,.86,.6),smoothstep(0.,.3,S.y))*(exp(-ds*6.)*mix(.34,.16,day)+exp(-ds*24.)*.42)*(1.-cl*.8)*smoothstep(-.08,0.,S.y);c=mix(c,mix(vec3(1.,.78,.42),vec3(1.,.99,.93),smoothstep(0.,.25,S.y))*1.06,(1.-smoothstep(.034,.037,ds))*(1.-cl));
            float mo=1.-smoothstep(.029,.0305,dm),lit=1.-smoothstep(.029,.031,length((q-M)*a+vec2(.0014,0.)));vec3 mc=vec3(.95,.93,.86)*(.74+.34*N((q-M)*a*110.+4.));c=mix(c,mc*mix(1.,.9,day),mo*lit*mix(1.,.45,day));c+=vec3(.55,.62,.8)*exp(-dm*11.)*.3*(1.-day)*step(-.05,M.y);
            float hill=.016+.03*B(vec2(q.x*A*3.,1.))*smoothstep(.62,1.,q.x+.1)+.012*B(vec2(q.x*A*9.,5.));if(q.y<hill*smoothstep(.55,.8,q.x))c=mix(vec3(.012,.018,.035),vec3(.2,.29,.33),day)+glow*vec3(.13,.04,.02);}
          else{c=mix(c*vec3(.5,.62,.7),mix(vec3(.008,.018,.04),vec3(.03,.17,.24),day),.3+.5*smoothstep(0.,1.,dp));
            float g=N(vec2(q.x*A*70./(dp*1.4+.12),44./(dp+.1)+t*1.6))*N(vec2(q.x*A*40./(dp+.12)+9.,90./(dp+.12)-t*2.3));
            float ws=.035+dp*.13,s1=exp(-pow((q.x-S.x)*A/ws*.5,2.))*step(-.03,S.y)*(1.-cl),s2=exp(-pow((q.x-M.x)*A/ws*.6,2.))*step(-.02,M.y)*(1.-day);
            c+=smoothstep(.3,.62,g)*(s1*mix(vec3(1.,.55,.22),vec3(1.,.93,.75),smoothstep(0.,.35,S.y))*1.1+s2*vec3(.72,.8,.95)*.95);c+=smoothstep(.02,0.,dp)*vec3(.12)*day;}
          c+=(H(gl_FragCoord.xy+t)-.5)*.014;gl_FragColor=vec4(c,1.);}`));
      gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const [ur, ut, uh, uz] = ['r', 't', 'h', 'hz'].map(n => gl.getUniformLocation(pr, n));
      let sharp = 1, slow = 0, last = 0;
      draw = t => { const now = performance.now(), gap = now - last; last = now; if (gap < 250) { slow += gap > 23 ? 1 : slow > 0 ? -.5 : 0; if (slow > 12 && sharp > .4) { sharp *= .8; slow = 0; } } /* a slow machine gets a softer picture, not a slower one */
        const s = Math.min(devicePixelRatio || 1, 1.5, 1300 / coast.clientWidth) * sharp, w = Math.round(coast.clientWidth * s), h = Math.round(coast.clientHeight * s); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); } gl.uniform2f(ur, w, h); gl.uniform1f(ut, t); gl.uniform1f(uh, m / 60); gl.uniform1f(uz, .4 + tide(m) * .011); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    } else cv.remove();
    const set = v => { m = (v % 1440 + 1440) % 1440; hold = 3; tell(); if (still) draw(4); };
    const point = e => { const b = face.getBoundingClientRect(); set((Math.atan2(e.clientX - b.left - b.width / 2, b.top + b.height / 2 - e.clientY) / 6.28319 + 1.5) % 1 * 1440); };
    face.addEventListener('pointerdown', e => { drag = true; face.setPointerCapture(e.pointerId); point(e); }); face.addEventListener('pointermove', e => { if (drag) point(e); }); for (const n of ['pointerup', 'pointercancel']) face.addEventListener(n, () => { drag = false; });
    range.addEventListener('input', () => set(+range.value));
    run(coast, (t, dt) => { if (hold > 0) { if (!drag) hold -= dt; } else if (!still) m = (m + dt * 34) % 1440; tell(); draw(t + 4); });
    if (still) addEventListener('resize', () => draw(4));
  }

  /* ---- Overlook: a valley where chat lights 960 fires, and seven of them needed you ---- */
  const calm = $('.calm');
  if (calm) {
    const hush = $('.hush', calm), cv = $('canvas', calm), g = cv.getContext('2d'), num = $('.tally b', calm), note = $('.tally span', calm), asks = $$('.asks li', calm), lit = $('.fires', calm);
    let day = null, W = 0, H = 0, tall = null, all = [], left = 7, was = '', born = still ? -9 : null; if (still) calm.classList.add('quiet');
    const N = 10, SW = 72, flames = document.createElement('canvas'), dots = document.createElement('canvas'); flames.width = SW * N; flames.height = SW * 1.2; dots.width = dots.height = 40;
    { const f = flames.getContext('2d'); for (let i = 0; i < N; i++) for (const [k, up, c] of [[1, 0, '#e8451a'], [.64, .03, '#ff9e26'], [.34, .05, '#fff0b3']]) {
        const side = s => Array.from({ length: 17 }, (_, n) => { const y = n / 16, w = .75 * k * Math.pow(y + .02, .42) * Math.pow(1 - y, .72), b = Math.sin(y * 4.2 - i / N * 6.283) * .2 * y * k; return [SW * (i + .5 + (s * w + b) * .42), SW * 1.16 - (y * k + up) * SW * 1.08]; });
        f.beginPath(); [...side(-1), ...side(1).reverse()].forEach(([x, y]) => f.lineTo(x, y)); f.fillStyle = c; f.fill(); }
      const d = dots.getContext('2d'); d.fillStyle = '#ffd98c40'; d.beginPath(); d.arc(20, 20, 19, 0, 7); d.fill(); d.fillStyle = '#fff0c0'; d.beginPath(); d.arc(20, 20, 9, 0, 7); d.fill(); }
    const seven = asks.map(() => ({ on: 1, to: 1, out: 0 }));
    const lay = () => { /* the picture covers the frame the way object-fit does, so the fires must too */
      W = hush.clientWidth; H = hush.clientHeight; const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      tall = matchMedia('(max-aspect-ratio:4/5)').matches; const q = day[tall ? 'tall' : 'wide'], iw = tall ? 440 : 1920, ih = tall ? 952 : 1200, s = Math.max(W / iw, H / ih), ox = (W - iw * s) / 2, oy = (H - ih * s) * .4; all = [];
      for (let i = 0; i < q.length; i += 3) all.push({ x: ox + q[i] * iw * s / 1000, y: oy + q[i + 1] * ih * s / 1000, u: q[i + 2] * ih * s / 10000, f: i * 37 % 101 / 101 });
      asks.forEach((l, i) => { const o = all[i], h = Math.max(38, o.u * 8.5), at = l.dataset.at; l.style.setProperty('--x', `${at === 'up' ? Math.max(l.offsetWidth / 2 + 16, o.x) : o.x + (at === 'left' ? -1 : 1) * h * .5}px`); l.style.setProperty('--y', `${at === 'up' ? o.y - h - 8 : o.y - h * .4}px`); });
    };
    const flame = (o, h, t) => g.drawImage(flames, ((t * 11 + o.f * N * 7 | 0) % N) * SW, 0, SW, SW * 1.2, o.x - h * .417, o.y - h * .97, h * .833, h);
    const paint = (p, dt, t) => {
      if (!day) return; if (hush.clientWidth !== W || hush.clientHeight !== H) lay(); if (born === null) born = t; g.clearRect(0, 0, W, H); const calmed = clamp((p - .28) / .36), over = calm.classList.contains('over');
      lit.style.opacity = (1 - ease(calmed)) * clamp((t - born) / 1.6);
      for (let i = all.length - 1; i > 6; i--) { const o = all[i], e = ease(clamp(calmed * 1.6 - o.f * .6)), up = ease(clamp((t - born) * 1.1 - o.f * 1.2)), h = Math.max(9, o.u * 4.6) * (1 - e) * up; if (h > 2) flame(o, h, t); if (e > .5) { const r = Math.max(2.4, o.u * .8) * (e - .5) * 2; g.globalAlpha = (over ? .5 : .82) + .18 * Math.sin(t * 1.3 + o.f * 40); g.drawImage(dots, o.x - r * 1.6, o.y - r * 2.6, r * 3.2, r * 3.2); g.globalAlpha = 1; } }
      seven.forEach((q, i) => { const o = all[i]; q.on = still ? q.to : q.on + (q.to - q.on) * Math.min(1, dt * 7); const big = Math.max(38, o.u * 8.5), h = mix(Math.max(9, o.u * 4.6), big, ease(calmed)) * q.on;
        if (h > 3) { const r = h * 2.1, w = g.createRadialGradient(o.x, o.y - h * .3, 0, o.x, o.y - h * .3, r); w.addColorStop(0, '#ff8a3c70'); w.addColorStop(1, '#ff8a3c00'); g.globalAlpha = ease(calmed); g.fillStyle = w; g.fillRect(o.x - r, o.y - r - h * .3, r * 2, r * 2); g.globalAlpha = 1; flame(o, h, t); }
        if (!q.to && !still && (q.out += dt) < 2.4) for (let n = 0; n < 5; n++) { const k = q.out / 2.4 - n * .1; if (k > 0) { g.globalAlpha = .34 * (1 - k); g.fillStyle = '#cfd6e2'; g.beginPath(); g.arc(o.x + Math.sin(k * 4 + n) * 9 + k * 14, o.y - 8 - k * 90, 5 + k * 17, 0, 7); g.fill(); } } g.globalAlpha = 1; });
      calm.classList.toggle('set', p > .66);
      const k = ease(clamp((p - .3) / .34)), n = p < .3 ? 960 : p > .65 ? left : Math.round(mix(960, 7, k)), say = p < .3 ? 'messages today, every one lit like a fire' : p < .65 ? 'finding what needs you' : left ? `${left === 1 ? 'needs' : 'need'} you. The other 953 are just lights.` : 'fires. Enjoy the view.'; if (was !== n + say) { was = n + say; num.textContent = n; note.textContent = say; }
    };
    let cur = 0; const now = () => paint(still ? 1 : cur, 0, 0);
    asks.forEach((l, i) => $('button', l).addEventListener('click', e => { if (l.classList.contains('done')) return; l.classList.add('done'); e.currentTarget.textContent = 'Done'; seven[i].to = 0; if (!--left) setTimeout(() => calm.classList.add('over'), still ? 0 : 700); if (still) now(); }));
    fetch('previews/overlook/day.json').then(r => r.json()).then(d => { day = d; if (still) now(); }).catch(() => calm.classList.add('quiet', 'set'));
    run(calm, (t, dt) => { const b = calm.getBoundingClientRect(), p = still ? 1 : clamp(-b.top / Math.max(1, b.height - innerHeight) * 1.15); cur += (p - cur) * .16; if (Math.abs(p - cur) < .0005) cur = p; paint(still ? 1 : cur, dt, t); });
    if (still) addEventListener('resize', now);
  }
})();
