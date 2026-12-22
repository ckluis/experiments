/* wijzer: wires the dials, the sea and the page together. */
(function () {
  'use strict';
  var WZ = window.WZ, sky = WZ.sky, P = WZ.places, t = WZ.t, $ = function (i) { return document.getElementById(i); };
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function thursday() {
    return [{ t: 'Standup', s: 9, e: 9.5 }, { t: 'Dentist', s: 11, e: 11.75 }, { t: 'Budget review', s: 14, e: 15 }, { t: 'Call Mom', s: 16.5, e: 17 }, { t: 'Dinner with Sarah', s: 18, e: 19 }];
  }
  var thu = sky.day([2026, 7, 30], P.newport), NOW = 8 + 55 / 60, live = {};
  function dial(id, o) { return new WZ.Dial($(id), o); }

  /* ---- the sea */
  var scene = new WZ.Scene($('sea')), aimed = '', root = document.documentElement;
  function lum(c) { var l = c.map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; }
  function look() {                                                /* which open section is in view, and what hour is it there */
    var best = null, most = 0;
    document.querySelectorAll('[data-scene]').forEach(function (s) { var b = s.getBoundingClientRect(), v = Math.min(innerHeight, b.bottom) - Math.max(0, b.top); if (v > most) { most = v; best = s.getAttribute('data-scene'); } });
    if (!best) return false;
    var v = best === 'end' ? { d: thu, h: 21.7 } : { d: live[best].d, h: live[best].h }, key = best + v.h.toFixed(3) + v.d.date + v.d.place.name + innerWidth;
    if (key !== aimed) {
      aimed = key; var s = WZ.sceneState(v.d, v.h);
      if (best !== 'end') { var b = live[best].host.getBoundingClientRect(); s.arc = [(b.left + b.width / 2) / innerWidth, Math.min(b.width * .57 / innerWidth, .46)]; }   /* the sun goes round the dial, where the hand points */
      scene.aim(s);
      var mid = s.zen.map(function (z, i) { return z + (s.hor[i] - z) * .5; });
      root.style.setProperty('--ink', lum(mid) > .19 ? '#06101c' : '#fff');
      root.style.setProperty('--zen', 'rgb(' + s.zen.map(Math.round) + ')'); root.style.setProperty('--hor', 'rgb(' + s.hor.map(Math.round) + ')');
    }
    return true;
  }

  /* ---- hero: the day plays by itself until you take the hand */
  var hero = live.hero = dial('dHero', { drag: 1, label: 'The wijzer dial for Thursday, July 30, 2026 in Newport' }).setDay(thu, thursday()).setTime(NOW);
  var playing = !calm, pb = $('play');
  function setPlay(v) { playing = v; pb.setAttribute('aria-pressed', v); pb.lastElementChild.textContent = v ? 'Pause the day' : 'Play the day'; }
  setPlay(playing);
  pb.addEventListener('click', function () { setPlay(!playing); });
  hero.on('grab', function () { setPlay(false); });

  /* ---- building the dial */
  var build = dial('dBuild', { label: 'The dial, built up one layer at a time' }).setDay(thu, thursday()).setTime(12.87);
  var AT = [0, 12.87, 20.08, 14.5, NOW, 20.8], want = 12.87, steps = [].slice.call(document.querySelectorAll('.steps li'));
  $('dBuild').setAttribute('data-step', 1);
  function step() {
    var y = innerHeight * (innerWidth > 900 ? .55 : .72), n = 1;
    steps.forEach(function (s, i) { if (s.getBoundingClientRect().top + (innerWidth > 900 ? s.offsetHeight * .3 : 0) < y) n = i + 1; });
    $('dBuild').setAttribute('data-step', n); want = AT[n];
    if (calm) build.setTime(want);
  }

  /* ---- move a meeting */
  var low = thu.tides.filter(function (x) { return !x.high && x.h > 12; })[0].h, move, won = false;
  function freeAt(ev) { return t.minus(t.light(thu), ev).filter(function (i) { return i[0] <= low - .5 && i[1] >= low + .5; })[0]; }
  function tell() {
    var ev = move.ev, f = freeAt(ev), hit = ev.filter(function (e) { return e.s < low + .5 && e.e > low - .5; })[0], span = f && t.dur(f[1] - f[0]);
    $('verdict').textContent = f ? 'The beach is yours from ' + t.clock(f[0]) + ' to ' + t.clock(f[1]) + '. Nothing was canceled.' : hit.t + ' has the beach from ' + t.clock(hit.s) + ' to ' + t.clock(hit.e) + '.';
    var rows = ev.map(function (e) { return { s: e.s, c: e.hot ? 'hot' : '', w: t.clock(e.s) + ' to ' + t.clock(e.e), n: e.t }; });
    rows.push(f ? { s: f[0], c: 'free', w: t.clock(f[0]) + ' to ' + t.clock(f[1]), n: 'Low tide, and you’re free' } : { s: low, c: 'sea', w: t.clock(low), n: 'Low tide' });
    var ul = $('agenda'); ul.textContent = '';
    rows.sort(function (a, b) { return a.s - b.s; }).forEach(function (r) { var li = document.createElement('li'); li.className = r.c; [r.w, r.n].forEach(function (x) { var s = document.createElement('span'); s.textContent = x; li.appendChild(s); }); ul.appendChild(li); });
    $('whereYou').textContent = f ? 'on the beach' : 'in ' + (hit.t === 'Budget review' ? 'the budget review' : hit.t === 'Dentist' ? 'the dentist’s chair' : 'a meeting');
    $('slip').classList.toggle('won', !!f); $('feet').classList.toggle('on', !!f); $('reset').hidden = ev.every(function (e, i) { return e.s === thursday()[i].s; });
  }
  function setMove() { var ev = thursday(); ev[2].hot = 1; move.setDay(thu, ev).setTime(low); tell(); }
  move = live.move = dial('dMove', { drag: 1, move: 1, label: 'Drag a red block to move a meeting' }); setMove();
  move.on('move', tell); $('reset').addEventListener('click', setMove);
  (function () {                                                   /* footprints, walking away towards the water */
    var h = '';
    for (var i = 0; i < 15; i++) { var k = Math.pow(.86, i), y = 290 - (1 - k) * 215, x = 400 + (1 - k) * 260 + (i % 2 ? 26 : -26) * k; h += '<g style="--i:' + i + '"><ellipse cx="' + x + '" cy="' + y + '" rx="' + 11 * k + '" ry="' + 13 * k + '"/><ellipse cx="' + (x + 2 * k) + '" cy="' + (y + 17 * k) + '" rx="' + 8 * k + '" ry="' + 6 * k + '"/></g>'; }
    $('feet').innerHTML = h;
  })();

  /* ---- any day, by any sea */
  var where = live.where = dial('dWhere', { drag: 1, label: 'The dial for the place and day you picked' }), place = 'newport', doy, yr, cache = {}, going = false;
  function dateOf(n) { var x = new Date(Date.UTC(yr, 0, n)); return [x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()]; }
  function here() {
    var o = {}; new Intl.DateTimeFormat('en-US', { timeZone: P[place].tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date()).forEach(function (x) { o[x.type] = +x.value; });
    yr = o.year; doy = Math.round((Date.UTC(yr, o.month - 1, o.day) - Date.UTC(yr, 0, 0)) / 864e5); return o.hour + o.minute / 60;
  }
  function raster() {                                              /* the whole year: 365 columns, 144 rows of ten minutes, noon in the middle */
    var k = place + yr; if (cache[k]) return cache[k];
    var c = document.createElement('canvas'), W = c.width = 365, H = c.height = 144, x = c.getContext('2d'), im = x.createImageData(W, H), pl = P[place];
    for (var i = 0; i < W; i++) {
      var dt = dateOf(i + 1), off = (sky.off(dt, pl.tz)), t0 = Date.UTC(dt[0], dt[1] - 1, dt[2]) - off * 36e5, m = null;
      for (var j = 0; j < H; j++) {
        var ms = t0 + (j + .5) * 6e5, a = sky.sunAt(ms, pl).alt, q = a > -.833 ? [255, 198, 46] : a > -6 ? [185, 98, 127] : a > -12 ? [74, 64, 137] : a > -18 ? [29, 37, 96] : [11, 18, 56];
        if (a > 25) q = [255, 214, 96];
        if (a <= -.833) { if (j % 3 === 0 || !m) m = sky.moonAt(ms, pl); if (m.lift > 0) q = q.map(function (v, n) { return v + ([223, 230, 245][n] - v) * m.lit * .5; }); }
        var o = (j * W + i) * 4; im.data[o] = q[0]; im.data[o + 1] = q[1]; im.data[o + 2] = q[2]; im.data[o + 3] = 255;
      }
    }
    x.putImageData(im, 0, 0); return (cache[k] = c);
  }
  var yc = $('year'), yx = yc.getContext('2d');
  function drawYear() {
    yx.imageSmoothingEnabled = false; yx.drawImage(raster(), 0, 0, 730, 240);
    var x = (doy - .5) * 2; yx.fillStyle = '#070a17'; yx.fillRect(x - 4, 0, 8, 240); yx.fillStyle = '#fff'; yx.fillRect(x - 2, 0, 4, 240);
  }
  function hm(x) { var d = t.dur(x); return d[0] + ' h ' + +d[1] + ' m'; }
  function phaseName(a) { return ['new moon', 'waxing crescent', 'first quarter', 'waxing moon', 'full moon', 'waning moon', 'last quarter', 'waning crescent'][Math.round(a / 45) % 8]; }
  function showDay() {
    var dt = dateOf(doy), d = sky.day(dt, P[place]), txt = MON[dt[1] - 1] + ' ' + dt[2] + ', ' + dt[0];
    where.setDay(d, []); drawYear();
    $('whenTxt').textContent = txt; yc.setAttribute('aria-valuenow', doy); yc.setAttribute('aria-valuetext', txt);
    var L = t.total(t.light(d)), tides = d.tides.map(function (x) { return (x.high ? 'high ' : 'low ') + t.clock(x.h) + (x.h < 12 ? ' AM' : ' PM'); });
    var F = [['Light', d.sun.always === 'up' ? 'All 24 hours. The sun doesn’t set.' : d.sun.always === 'down' ? 'None. The sun doesn’t come up.' : hm(L)],
      ['Sun', d.sun.always ? 'highest at ' + t.ampm(d.noon) : [d.sun.rise != null && 'up ' + t.ampm(d.sun.rise), d.sun.set != null && 'down ' + t.ampm(d.sun.set)].filter(Boolean).join(', ')],
      ['Moon', phaseName(d.moon.age) + ', ' + Math.round(d.moon.lit * 100) + '% lit'],
      ['Tide', tides.join(', ')]];
    $('facts').textContent = ''; F.forEach(function (f) { ['dt', 'dd'].forEach(function (n, i) { var e = document.createElement(n); e.textContent = f[i]; $('facts').appendChild(e); }); });
  }
  Object.keys(P).forEach(function (k) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = P[k].name; b.setAttribute('aria-pressed', k === place);
    b.addEventListener('click', function () { place = k; [].forEach.call($('chips').children, function (c) { c.setAttribute('aria-pressed', c === b); }); showDay(); });
    $('chips').appendChild(b);
  });
  document.querySelector('.months').innerHTML = MON.map(function (m) { return '<span>' + m[0] + '</span>'; }).join('');
  where.h = here();
  function setGo(v) { going = v; $('playYear').textContent = v ? 'Stop' : 'Play the year'; $('playYear').setAttribute('aria-pressed', v); }
  function setDoy(n) { n = Math.max(1, Math.min(365, n)); if (n !== doy) { doy = n; showDay(); } }
  function pick(e) { setGo(false); var b = yc.getBoundingClientRect(); setDoy(Math.ceil((e.clientX - b.left) / b.width * 365)); }
  yc.addEventListener('pointerdown', function (e) { yc.setPointerCapture(e.pointerId); pick(e); });
  yc.addEventListener('pointermove', function (e) { if (yc.hasPointerCapture(e.pointerId)) pick(e); });
  yc.addEventListener('keydown', function (e) { var s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 30, PageDown: -30 }[e.key]; if (s) { e.preventDefault(); setGo(false); setDoy(doy + s); } });
  $('playYear').addEventListener('click', function () { setGo(!going); });
  $('today').addEventListener('click', function () { setGo(false); where.h = here(); showDay(); });

  /* ---- on the wrist */
  var wrist = dial('dWrist', { cls: 'small', label: 'The dial at the size of a watch' }).setDay(thu, thursday()).setTime(NOW);
  dial('dDim', { cls: 'small', label: 'The dial dimmed to outlines' }).setDay(thu, thursday()).setTime(NOW);
  dial('dTint', { cls: 'small', label: 'The dial in one green tint' }).setDay(thu, thursday()).setTime(NOW);
  var crown = $('crown'), ahead = 0, touched = 0, cy = null;
  function turn(dh) { ahead = Math.max(NOW * -1, Math.min(23.99 - NOW, ahead + dh)); touched = performance.now(); crownShow(); }
  function crownShow() {
    var h = NOW + ahead; wrist.setTime(h); wrist.svg.classList.toggle('look', ahead !== 0 || cy != null); crown.firstElementChild.style.setProperty('--t', (ahead * 9 % 3) + 'px');
    crown.setAttribute('aria-valuenow', Math.round(h * 60)); crown.setAttribute('aria-valuetext', t.ampm(h));
    var n = wrist.ev.filter(function (e) { return e.e > h; })[0], out = $('next');
    out.textContent = !n ? (h < 20.8 ? 'Moon up at 8:48' : 'Nothing else today') : (n.s > h ? t.clock(n.s) : 'Now') + ' ' + n.t;
  }
  crownShow();
  crown.addEventListener('wheel', function (e) { e.preventDefault(); turn(e.deltaY / 160); }, { passive: false });
  crown.addEventListener('pointerdown', function (e) { cy = e.clientY; crown.setPointerCapture(e.pointerId); crownShow(); });
  crown.addEventListener('pointermove', function (e) { if (cy != null) { turn((cy - e.clientY) / 14); cy = e.clientY; } });
  ['pointerup', 'pointercancel'].forEach(function (k) { crown.addEventListener(k, function () { cy = null; touched = performance.now(); crownShow(); }); });
  crown.addEventListener('keydown', function (e) { var s = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (s) { e.preventDefault(); turn(s * .25); } });

  /* ---- one clock for everything */
  var last = performance.now(), slow = 0, seen = 0, yearT = 0, seaT = 40, shown = false;
  function near(id) { var b = $(id).getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; }
  function frame(now) {
    var raw = (now - last) / 1000, dt = Math.min(.1, raw); last = now;
    if (playing && near('dHero')) hero.setTime(hero.h + dt * 24 / 48);
    if (!calm && near('dBuild')) { var g = want - build.h; if (Math.abs(g) > .004) build.setTime(build.h + g * (1 - Math.exp(-dt * 4))); }
    if (going && near('dWhere')) { yearT += dt; if (yearT > .06) { yearT = 0; doy >= 365 ? setGo(false) : setDoy(doy + 1); } }
    if (ahead && cy == null && now - touched > 1600) { ahead *= Math.exp(-dt * 5); if (Math.abs(ahead) < .01) ahead = 0; crownShow(); }
    if (look()) {
      var far = scene.ease(calm ? 9 : dt);
      if (!calm) seaT += dt;
      if (!calm || far > .001 || !shown || scene.cv.width !== seen) { scene.draw(seaT); seen = scene.cv.width; shown = true; }
      if (raw > .034 && raw < .5) { if (++slow > 40 && scene.scale > .5) { scene.scale -= .2; slow = 0; } } else slow = Math.max(0, slow - .5);   /* slow graphics: draw the sea smaller */
    }
    requestAnimationFrame(frame);
  }
  addEventListener('scroll', step, { passive: true }); addEventListener('resize', step); step();
  var lazy = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { lazy.disconnect(); drawYear(); } }, { rootMargin: '600px' });
  var real = drawYear; drawYear = function () {}; showDay(); drawYear = real; lazy.observe(yc);
  requestAnimationFrame(frame);
})();
