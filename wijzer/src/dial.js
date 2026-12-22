/* wijzer: the dial. One turn is one day, noon at the top, so the hand points at the sun. */
(function () {
  'use strict';
  var WZ = window.WZ, NS = 'http://www.w3.org/2000/svg', R = Math.PI / 180, uid = 0;
  var DISC = 306, RIN = 340, ROUT = 392, SEA = 408, SEAH = 72;
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function deg(h) { return (h - 12) * 15; }
  function pt(r, h) { var a = deg(h) * R; return [500 + r * Math.sin(a), 500 - r * Math.cos(a)]; }
  function s(p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
  function band(r0, r1, a, b) {
    if (b - a >= 23.999) b = a + 23.999;
    var L = b - a > 12 ? 1 : 0;
    return 'M' + s(pt(r1, a)) + 'A' + r1 + ' ' + r1 + ' 0 ' + L + ' 1 ' + s(pt(r1, b)) + 'L' + s(pt(r0, b)) + 'A' + r0 + ' ' + r0 + ' 0 ' + L + ' 0 ' + s(pt(r0, a)) + 'Z';
  }
  function full(r) { return 'M' + (500 - r) + ' 500a' + r + ' ' + r + ' 0 1 1 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 1 ' + -2 * r + ' 0Z'; }
  /* The part of the disc where the sun is above a given height: the arc from rise to set, closed by a straight line. */
  function cap(x, r) {
    if (x.always) return x.always === 'up' ? full(r) : 'M0 0';
    var a = x.rise == null ? 0 : x.rise, b = x.set == null ? 24 : x.set, w = (b - a + 24) % 24 || 24;
    return 'M' + s(pt(r, a)) + 'A' + r + ' ' + r + ' 0 ' + (w > 12 ? 1 : 0) + ' 1 ' + s(pt(r, a + w)) + 'Z';
  }
  function light(d) {
    var x = d.sun;
    if (x.always) return x.always === 'up' ? [[0, 24]] : [];
    if (x.rise == null) return [[0, x.set]];
    if (x.set == null) return [[x.rise, 24]];
    return x.set < x.rise ? [[0, x.set], [x.rise, 24]] : [[x.rise, x.set]];
  }
  function minus(list, ev) {
    ev.forEach(function (e) {
      list = list.reduce(function (o, i) {
        if (e.s >= i[1] || e.e <= i[0]) return o.concat([i]);
        if (e.s > i[0]) o.push([i[0], e.s]);
        if (e.e < i[1]) o.push([e.e, i[1]]);
        return o;
      }, []);
    });
    return list;
  }
  function after(list, h) { return list.filter(function (i) { return i[1] > h; }).map(function (i) { return [Math.max(i[0], h), i[1]]; }); }
  function total(list) { return list.reduce(function (a, i) { return a + i[1] - i[0]; }, 0); }
  function clock(h) { var m = Math.round(h * 60) % 1440, H = Math.floor(m / 60); return (H % 12 || 12) + ':' + ('0' + m % 60).slice(-2); }
  function ampm(h) { return clock(h) + (Math.round(h * 60) % 1440 < 720 ? ' AM' : ' PM'); }
  function dur(x) { var m = Math.max(0, Math.round(x * 60)); return [Math.floor(m / 60), ('0' + m % 60).slice(-2)]; }
  /* what the middle of the dial says at hour h */
  function reading(d, ev, h) {
    var li = minus(light(d), ev), left = total(after(li, h));
    if (left > .008) {
      var first = light(d)[0][0];
      return { left: left, light: true, say: h < first && first > 0 ? 'of light ahead, yours' : 'of light, still yours' };
    }
    return { left: total(after(minus([[0, 24]], ev), h)), light: false, say: light(d).length ? 'of evening, still yours' : 'of night, still yours' };
  }

  /* moon phase as a path: lit part of a disc of radius r. age 0 new, 180 full */
  function phase(r, age) {
    var k = Math.cos(age * R), wax = age < 180, rx = Math.abs(k) * r;
    return 'M0 ' + -r + 'A' + r + ' ' + r + ' 0 0 ' + (wax ? 1 : 0) + ' 0 ' + r + 'A' + rx.toFixed(2) + ' ' + r + ' 0 0 ' + ((k > 0) === wax ? 0 : 1) + ' 0 ' + -r + 'Z';
  }

  function Dial(host, o) {
    o = o || {};
    this.host = host; this.o = o; this.id = 'wz' + (++uid); this.h = 12; this.cb = {};
    host.textContent = '';
    this.svg = el('svg', { viewBox: '0 0 1000 1000', 'class': 'dial' + (o.cls ? ' ' + o.cls : '') }, host);
    if (o.label) { this.svg.setAttribute('role', o.drag ? 'group' : 'img'); this.svg.setAttribute('aria-label', o.label); } else this.svg.setAttribute('aria-hidden', 'true');
    if (o.drag) this.bind();
  }
  Dial.prototype.on = function (k, f) { this.cb[k] = f; return this; };
  Dial.prototype.fire = function (k, a, b) { if (this.cb[k]) this.cb[k](a, b); };
  Dial.prototype.setDay = function (d, ev) {
    var g = this.svg, id = this.id, me = this, i;
    var focus = g.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null;
    this.d = d; this.ev = ev || [];
    g.textContent = '';
    var defs = el('defs', {}, g), hy = d.sun.always ? 806 : (pt(DISC, d.sun.rise == null ? 0 : d.sun.rise)[1] + pt(DISC, d.sun.set == null ? 24 : d.sun.set)[1]) / 2;
    var lg = el('linearGradient', { id: id + 'day', gradientUnits: 'userSpaceOnUse', x1: 500, x2: 500, y1: Math.min(190, hy - 60), y2: hy }, defs);
    [[0, '#58b1e4'], [.55, '#a5dbf0'], [.86, '#ffe7b4'], [1, '#ffcf87']].forEach(function (c) { el('stop', { offset: c[0], 'stop-color': c[1] }, lg); });
    var dayP = cap(d.sun, DISC);
    el('path', { d: dayP }, el('clipPath', { id: id + 'in' }, defs));
    el('path', { d: full(DISC) + dayP, 'clip-rule': 'evenodd' }, el('clipPath', { id: id + 'out' }, defs));

    el('circle', { cx: 500, cy: 500, r: 494, 'class': 'body' }, g);

    /* the water, drawn once round the outside */
    var tide = el('g', { 'class': 'l-tide' }, g), lo = 1e9, hi = -1e9, y = [];
    for (i = 0; i <= 288; i++) { y[i] = WZ.sky.tideAt(d.at(i / 12), d.place); lo = Math.min(lo, y[i]); hi = Math.max(hi, y[i]); }
    var span = Math.max(hi - lo, .6), P = '';
    for (i = 0; i <= 288; i++) P += (i ? 'L' : 'M') + s(pt(SEA + 7 + (y[i] - lo) / span * SEAH, i / 12));
    P += 'L' + s(pt(SEA, 24));
    for (i = 96; i >= 0; i--) P += 'L' + s(pt(SEA, i / 4));
    el('path', { d: P + 'Z', 'class': 'sea' }, tide);
    d.tides.forEach(function (t) { var p = pt(SEA + 7 + (t.ft - lo) / span * SEAH, t.h); el('circle', { cx: p[0], cy: p[1], r: t.high ? 6.5 : 9, 'class': t.high ? 'hi' : 'lo', 'data-h': t.h }, tide); });

    /* the disc: a picture of the day, cut by the horizon */
    var disc = el('g', { 'class': 'l-disc' }, g);
    el('path', { d: full(DISC), 'class': 'n0' }, disc);
    var st = el('g', { 'class': 'stars' }, disc), q = 7;
    for (i = 0; i < 90; i++) { q = (q * 16807) % 2147483647; var a = q % 3600 / 10 * R; q = (q * 16807) % 2147483647; var rr = 60 + Math.sqrt(q % 1000 / 1000) * 235; el('circle', { cx: (500 + rr * Math.cos(a)).toFixed(1), cy: (500 + rr * Math.sin(a)).toFixed(1), r: i % 7 ? 1.3 : 2.3 }, st); }
    var tw = el('g', { 'class': 'l-hor' }, disc);
    el('path', { d: cap(d.astro, DISC), 'class': 'n1' }, tw);
    el('path', { d: cap(d.naut, DISC), 'class': 'n2' }, tw);
    el('path', { d: cap(d.civil, DISC), 'class': 'n3' }, tw);
    el('path', { d: dayP, fill: 'url(#' + id + 'day)', 'class': 'day' }, tw);

    /* moonlight: a silver arc for the hours the moon is up, with its shape at the start */
    var mo = el('g', { 'class': 'l-moon' }, g), up = d.moon.upAtStart, from = 0, arcs = [];
    d.moon.x.forEach(function (x) { if (x.up) { up = true; from = x.h; } else { if (up) arcs.push([from, x.h]); up = false; } });
    if (up) arcs.push([from, 24]);
    arcs.forEach(function (a) { el('path', { d: band(318, 327, a[0], a[1]), 'class': 'moonarc' }, mo); });
    var rise = d.moon.x.filter(function (x) { return x.up; })[0];
    if (rise) {
      var mp = pt(322.5, rise.h), mg = el('g', { transform: 'translate(' + s(mp) + ')', 'class': 'moonrise' }, mo);
      el('circle', { r: 19, 'class': 'moonbk' }, mg);
      el('path', { d: phase(16, d.moon.age), 'class': 'moonlit' }, mg);
    }

    /* hours */
    var nu = el('g', { 'class': 'nums' }, g);
    for (i = 0; i < 24; i++) {
      var big = i % 6 === 0, sky = this.isDay(i);
      if (i % 3 === 0) { var n = pt(big ? 276 : 280, i); el('text', { x: n[0], y: n[1] + (big ? 11 : 8), 'class': (big ? 'big ' : '') + (sky ? 'dk' : 'lt') }, nu).textContent = i === 0 ? 24 : i; }
      else { var t0 = pt(292, i), t1 = pt(302, i); el('line', { x1: t0[0], y1: t0[1], x2: t1[0], y2: t1[1], 'class': sky ? 'dk' : 'lt' }, nu); }
    }

    /* the ring: gold is light nobody has booked, red is booked */
    this.ring = el('g', { 'class': 'l-ring' }, g);
    el('path', { d: band(RIN, ROUT, 0, 24), 'class': 'track' }, this.ring);
    this.spent = el('g', { 'class': 'spent' }, this.ring);
    this.gold = el('g', { 'class': 'gold' }, this.ring);
    this.cal = el('g', { 'class': 'l-cal' }, this.ring);
    this.drawEvents(o_(this.o.move));

    /* the hand */
    this.hand = el('g', { 'class': 'l-hand' }, g);
    if (this.o.drag) {
      this.hand.setAttribute('tabindex', '0'); this.hand.setAttribute('role', 'slider'); this.hand.setAttribute('aria-label', 'Time of day');
      this.hand.setAttribute('aria-valuemin', 0); this.hand.setAttribute('aria-valuemax', 1440); this.hand.setAttribute('data-k', 'hand');
    }
    el('line', { x1: 500, x2: 500, y1: 268, y2: 100, 'class': 'arm' }, this.hand);
    el('circle', { cx: 500, cy: 268, r: 58, 'class': 'grab' }, this.hand);
    el('circle', { cx: 500, cy: 268, r: 38, 'class': 'halo' }, this.hand);
    this.sunEl = el('circle', { cx: 500, cy: 268, r: 24, 'class': 'sun' }, this.hand);

    /* the reading, dark on the day side of the horizon and pale on the night side */
    this.txt = ['out', 'in'].map(function (k) {
      var t = el('g', { 'clip-path': 'url(#' + id + k + ')', 'class': 'read ' + k }, g);
      return { t: el('text', { x: 500, y: 418, 'class': 'tm' }, t), n: el('text', { x: 500, y: 526, 'class': 'nn' }, t), c: el('text', { x: 500, y: 574, 'class': 'cc' }, t) };
    });
    this.setTime(this.h);
    if (focus) { var f = g.querySelector('[data-k="' + focus + '"]'); if (f) f.focus({ preventScroll: true }); }
    return this;
    function o_(x) { return !!x; }
  };
  Dial.prototype.isDay = function (h) { return light(this.d).some(function (i) { return h >= i[0] && h <= i[1]; }); };
  Dial.prototype.drawEvents = function (move) {
    var me = this;
    this.cal.textContent = '';
    this.evEl = this.ev.map(function (e, i) {
      var p = el('path', { d: band(RIN, ROUT, e.s + .03, e.e - .03), 'class': 'ev' + (move ? ' mv' : '') + (e.hot ? ' hot' : ''), 'data-i': i }, me.cal);
      if (move) {
        p.setAttribute('tabindex', '0'); p.setAttribute('role', 'slider'); p.setAttribute('data-k', 'e' + i); p.setAttribute('aria-label', e.t + ', start time');
        p.setAttribute('aria-valuemin', 360); p.setAttribute('aria-valuemax', 1320); p.setAttribute('aria-valuenow', e.s * 60); p.setAttribute('aria-valuetext', ampm(e.s) + ' to ' + ampm(e.e));
      }
      return p;
    });
  };
  Dial.prototype.moveEvent = function (i, start) {
    var e = this.ev[i], w = e.e - e.s, o = this.ev;
    start = Math.min(22 - w, Math.max(6, Math.round(start * 4) / 4));
    if (start === e.s || o.some(function (x, j) { return j !== i && start < x.e && start + w > x.s; })) return;
    e.s = start; e.e = start + w;
    var p = this.evEl[i];
    p.setAttribute('d', band(RIN, ROUT, e.s + .03, e.e - .03)); p.setAttribute('aria-valuenow', e.s * 60); p.setAttribute('aria-valuetext', ampm(e.s) + ' to ' + ampm(e.e));
    this.setTime(this.h); this.fire('move', e, i);
  };
  Dial.prototype.setTime = function (h) {
    if (h >= 24) h -= 24; if (h < 0) h += 24;
    this.h = h;
    var li = minus(light(this.d), this.ev), a = after(li, h), r = reading(this.d, this.ev, h), n = dur(r.left);
    function put(g, l) { var x = l.map(function (i) { return band(RIN, ROUT, i[0], i[1]); }).join(''); if (g._x !== x) { g._x = x; g.textContent = ''; el('path', { d: x || 'M0 0' }, g); } }
    put(this.spent, li); put(this.gold, a);
    this.hand.setAttribute('transform', 'rotate(' + deg(h).toFixed(2) + ' 500 500)');
    this.sunEl.setAttribute('class', this.isDay(h) ? 'sun' : 'sun set');
    this.hand.setAttribute('aria-valuenow', Math.round(h * 60)); this.hand.setAttribute('aria-valuetext', ampm(h));
    this.txt.forEach(function (t) {
      t.t.textContent = clock(h);
      if (t.n._k !== n.join()) { t.n._k = n.join(); t.n.textContent = ''; [[n[0], ''], ['h', 'u'], [' ' + n[1], ''], ['m', 'u']].forEach(function (q) { el('tspan', { 'class': q[1] }, t.n).textContent = q[0]; }); }
      t.c.textContent = r.say;
    });
    this.r = r;
    return this;
  };
  Dial.prototype.bind = function () {
    var me = this, g = this.svg, mode = null, off = 0;
    function hour(e) {
      var b = g.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
      return { h: WZ.sky.mod(Math.atan2(x, -y) / R / 15 + 12, 24), r: Math.hypot(x, y) / b.width * 1000 };
    }
    g.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      var p = hour(e), i = e.target.getAttribute && e.target.classList.contains('mv') ? +e.target.getAttribute('data-i') : null;
      if (i != null) { mode = i; off = p.h - me.ev[i].s; e.target.focus({ preventScroll: true }); g.classList.add('pull'); }
      else if (e.target.closest('.l-hand') || (p.r > 150 && p.r < 490 && e.pointerType === 'mouse')) { mode = 'hand'; me.fire('grab'); me.setTime(p.h); me.fire('time', me.h); g.classList.add('pull'); }
      else return;
      g.setPointerCapture(e.pointerId); e.preventDefault();
    });
    g.addEventListener('pointermove', function (e) {
      if (mode == null) return;
      var p = hour(e);
      if (mode === 'hand') { me.setTime(p.h); me.fire('time', me.h); } else me.moveEvent(mode, p.h - off);
    });
    function end() { if (mode != null) { mode = null; g.classList.remove('pull'); me.fire('drop'); } }
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
    g.addEventListener('keydown', function (e) {
      var s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], k = e.target.getAttribute('data-k');
      if (!s || !k) return;
      e.preventDefault();
      if (k === 'hand') { me.fire('grab'); me.setTime(me.h + s * (e.shiftKey ? 1 : .25)); me.fire('time', me.h); }
      else { var i = +k.slice(1); me.moveEvent(i, me.ev[i].s + s * .25); }
    });
  };
  WZ.Dial = Dial;
  WZ.t = { clock: clock, ampm: ampm, dur: dur, light: light, minus: minus, after: after, total: total, reading: reading };
})();
