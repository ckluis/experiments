/* wijzer: the dial. One turn is one day, noon at the top, so the sun on the dial goes round with the real one. */
(function () {
  'use strict';
  var WZ = window.WZ, NS = 'http://www.w3.org/2000/svg', R = Math.PI / 180, uid = 0;
  var DISC = 308, RIN = 350, ROUT = 380, SEA = 398, SEAH = 62;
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
  /* the evening: sunset to midnight. Where the sun never comes up, the whole day */
  function evening(d) { var l = light(d); if (!l.length) return [[0, 24]]; var e = l[l.length - 1][1]; return e < 24 ? [[e, 24]] : []; }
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

  /* Where to put the figures so that they clear the horizon, a line hz below the middle with normal (nx, ny).
     rows: top, bottom and half width of each line of text. Moves as little as it can, above the line or below it,
     and only when neither has room does it make them smaller. Returns the move and the size. */
  function clear(rows, hz, nx, ny, gap, lo, hi) {
    var top = rows[0][0], end = rows[rows.length - 1][1], mid = (top + end) / 2, k, up, dn, best;
    for (k = 1; k > .69; k -= .05) {
      up = 1e9; dn = -1e9;
      rows.forEach(function (r) {
        var w = Math.abs(nx) * r[2] * k;
        up = Math.min(up, (hz - gap - w) / ny - (mid + (r[1] - mid) * k - 500)); dn = Math.max(dn, (hz + gap + w) / ny - (mid + (r[0] - mid) * k - 500));
      });
      if (up >= 0 || dn <= 0) return [0, k];
      var room = (end - top) / 2 * (1 - k), okU = up >= lo - room, okD = dn <= hi + room;
      if (okU || okD) return [okU && (!okD || -up < dn) ? up : dn, k];
      best = [lo - room - up < dn - hi - room ? lo - room : hi + room, k];
    }
    return best;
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
    var g = this.svg, id = this.id, o = this.o, i;
    var focus = g.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null;
    this.d = d; this.ev = ev || [];
    g.textContent = '';
    var defs = el('defs', {}, g), small = o.cls === 'small', url = function (n) { return 'url(#' + id + n + ')'; };
    this.rin = small ? 344 : RIN; this.rout = small ? 386 : ROUT;
    function grad(n, stops, at, radial) { var a = { id: id + n, gradientUnits: 'userSpaceOnUse' }, k; for (k in at) a[k] = at[k]; var x = el(radial ? 'radialGradient' : 'linearGradient', a, defs); stops.forEach(function (c) { el('stop', { offset: c[0], 'stop-color': c[1], 'stop-opacity': c[2] == null ? 1 : c[2] }, x); }); }
    
    /* black glass, a little lighter where it catches the light, with a fine polished edge */
    grad('glass', [[0, '#10131c'], [.6, '#080a11'], [1, '#030408']], { cx: 420, cy: 300, r: 720 }, 1);
    grad('edge', [[0, '#fff', .55], [.35, '#fff', .1], [.7, '#fff', .05], [1, '#fff', .3]], { x1: 220, y1: 60, x2: 780, y2: 940 });
    el('circle', { cx: 500, cy: 500, r: 494, fill: url('glass'), 'class': 'body' }, g);
    el('circle', { cx: 500, cy: 500, r: 492.5, fill: 'none', stroke: url('edge'), 'stroke-width': 3, 'class': 'edge' }, g);

    /* the water: a thin bright surface with depth fading in under it */
    grad('mid', [[.3, '#000'], [1, '#fff']], { cx: 500, cy: 940, r: 95 }, 1);    /* tomorrow starts at another height, so the two ends fade at midnight */
    el('rect', { width: 1000, height: 1000, fill: url('mid') }, el('mask', { id: id + 'm', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 1000, height: 1000 }, defs));
    var tide = el('g', { 'class': 'l-tide', mask: url('m') }, g), lo = 1e9, hi = -1e9, y = [];
    for (i = 0; i <= 288; i++) { y[i] = WZ.sky.tideAt(d.at(i / 12), d.place); lo = Math.min(lo, y[i]); hi = Math.max(hi, y[i]); }
    var span = Math.max(hi - lo, .6), top = '', P, R1 = SEA + 8 + SEAH;
    for (i = 0; i <= 288; i++) top += (i ? 'L' : 'M') + s(pt(SEA + 8 + (y[i] - lo) / span * SEAH, i / 12));
    P = top + 'L' + s(pt(SEA, 24)); for (i = 96; i >= 0; i--) P += 'L' + s(pt(SEA, i / 4));
    grad('sea', [[SEA / R1, '#2b7fd0', .05], [(SEA + 26) / R1, '#2f8fdc', .3], [1, '#5cc0ff', .78]], { cx: 500, cy: 500, r: R1 }, 1);
    el('path', { d: P + 'Z', fill: url('sea'), 'class': 'sea' }, tide);
    el('path', { d: top, 'class': 'surf' }, tide);
    d.tides.forEach(function (t) { var p = pt(SEA + 8 + (t.ft - lo) / span * SEAH, t.h); el('circle', { cx: p[0], cy: p[1], r: t.high ? 4.5 : 5.5, 'class': t.high ? 'hi' : 'lo' }, tide); });

    /* the disc: the sky above the horizon, dusk and night below it. One smooth gradient, square to the horizon */
    var disc = el('g', { 'class': 'l-disc' }, g), A = pt(DISC, d.sun.rise == null ? 6 : d.sun.rise), B = pt(DISC, d.sun.set == null ? 18 : d.sun.set);
    if (d.sun.always || A[0] > B[0] - 60) { A = [192, 500]; B = [808, 500]; }
    var L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L;
    function depth(x, n) {                                         /* how far below the middle a line sits: horizon, then the three ends of twilight */
      if (x.always) return x.always === 'up' ? DISC + 24 + n * 46 : -DISC - 70 + n * 24;
      var p = pt(DISC, x.rise == null ? 0 : x.rise), q = pt(DISC, x.set == null ? 24 : x.set);
      return ((p[0] + q[0]) / 2 - 500) * nx + ((p[1] + q[1]) / 2 - 500) * ny;
    }
    var z = [d.sun, d.civil, d.naut, d.astro].map(depth);
    for (i = 1; i < 4; i++) z[i] = Math.max(z[i], z[i - 1] + 20);
    var S0 = -720, S1 = 640, at = function (v) { return Math.max(0, Math.min(1, (v - S0) / (S1 - S0))); }, hz = z[0];
    grad('sky', [[at(hz - 560), '#07204a'], [at(hz - 330), '#0d3b78'], [at(hz - 170), '#1f66a8'], [at(hz - 74), '#4f8ab4'], [at(hz - 30), '#a58c80'], [at(hz - 3), '#f0a868'],
      [at(hz + 3), '#b9674f'], [at(hz + (z[1] - hz) * .55), '#6d4465'], [at(z[1]), '#3f3565'], [at(z[2]), '#1a2350'], [at(z[3]), '#0a1130'], [at(z[3] + 120), '#050818']],
      { x1: 500 + nx * S0, y1: 500 + ny * S0, x2: 500 + nx * S1, y2: 500 + ny * S1 });
    el('path', { d: full(DISC), 'class': 'n0' }, disc);
    var hor = el('g', { 'class': 'l-hor' }, disc);
    el('path', { d: full(DISC), fill: url('sky'), 'class': 'sky' }, hor);
    this.dusk = el('path', { d: cap(d.sun, DISC), 'class': 'dusk' }, hor);
    el('path', { d: full(DISC) }, el('clipPath', { id: id + 'c' }, defs));
    var lines = el('g', { 'clip-path': url('c') }, hor);
    grad('hl', [[0, '#ffe2b8', .1], [.5, '#fff1d8', .95], [1, '#ffe2b8', .1]], { x1: A[0], y1: A[1], x2: B[0], y2: B[1] + .01 });
    z.forEach(function (v, i) {
      if (Math.abs(v) > DISC) return;
      var w = Math.sqrt(DISC * DISC - v * v), cx = 500 + nx * v, cy = 500 + ny * v;
      el('path', { d: 'M' + s([cx - ny * w, cy + nx * w]) + 'L' + s([cx + ny * w, cy - nx * w]), 'class': i ? 'twi' : 'horizon', stroke: i ? '#fff' : url('hl') }, lines);
    });
    /* stars, only where it is properly dark */
    var st = el('g', { 'class': 'stars', 'clip-path': url('c') }, disc), q = 7;
    for (i = 0; i < 130; i++) {
      q = (q * 16807) % 2147483647; var sa = q % 3600 / 10 * R; q = (q * 16807) % 2147483647; var rr = Math.sqrt(q % 1000 / 1000) * 300, sx = rr * Math.cos(sa), sy = rr * Math.sin(sa), dk = (sx * nx + sy * ny - z[1]) / Math.max(40, z[3] - z[1]);
      if (dk > 0) el('circle', { cx: (500 + sx).toFixed(1), cy: (500 + sy).toFixed(1), r: (i % 9 ? .9 : 1.7), opacity: (Math.min(1, dk) * (i % 9 ? .55 : .9)).toFixed(2) }, st);
    }
    /* the disc sits below the glass: shaded at the rim, with a hairline round it */
    grad('well', [[0, '#000', 0], [.8, '#000', 0], [.94, '#000', .22], [1, '#000', .62]], { cx: 500, cy: 500, r: DISC }, 1);
    el('circle', { cx: 500, cy: 500, r: DISC, fill: url('well'), 'class': 'well' }, disc);
    el('circle', { cx: 500, cy: 500, r: DISC, 'class': 'rim' }, disc);

    /* the moon: a fine silver line for the hours it is up, and its shape where it rises */
    var mo = el('g', { 'class': 'l-moon' }, g), up = d.moon.upAtStart, from = 0, arcs = [];
    d.moon.x.forEach(function (x) { if (x.up) { up = true; from = x.h; } else { if (up) arcs.push([from, x.h]); up = false; } });
    if (up) arcs.push([from, 24]);
    arcs.forEach(function (a) { el('path', { d: band(small ? 323 : 326.5, small ? 330 : 329.5, a[0], a[1]), 'class': 'moonarc' }, mo); });
    var rise = d.moon.x.filter(function (x) { return x.up; })[0];
    if (rise) {
      var mp = pt(328, rise.h), mg = el('g', { transform: 'translate(' + s(mp) + ')' + (small ? ' scale(1.5)' : ''), 'class': 'moonrise' }, mo);
      grad('moon', [[0, '#fffdf6'], [.7, '#e4e3df'], [1, '#aeb3c0']], { cx: -4, cy: -4, r: 17 }, 1);
      el('circle', { r: 16.5, 'class': 'moongap' }, mg); el('circle', { r: 12, 'class': 'moonbk' }, mg);
      el('path', { d: phase(12, d.moon.age), fill: url('moon'), 'class': 'moonlit' }, mg);
    }

    /* hours, with a mark every ten minutes */
    this.num = [];
    var nu = el('g', { 'class': 'nums' }, g), fine = '', hour = '';
    for (i = 0; i < 144; i++) {
      var onH = i % 6 === 0, t0 = pt(onH ? 288 : 296, i / 6), t1 = pt(302, i / 6), seg = 'M' + s(t0) + 'L' + s(t1);
      if (onH) hour += seg; else fine += seg;
    }
    el('path', { d: fine, 'class': 'fine' }, nu); el('path', { d: hour, 'class': 'hour' }, nu);
    for (i = 0; i < 24; i += 3) { var big = i % 6 === 0, n = pt(small ? 252 : big ? 263 : 266, i); var ne = el('text', { x: n[0], y: n[1] + (small ? 17 : big ? 10 : 7), 'class': big ? 'big' : 'sm' }, nu); ne.textContent = i === 0 ? 24 : i; this.num.push([ne, i]); }

    /* the ring: gold is light nobody has booked, the slimmer silver-blue is free evening, red is booked */
    this.ring = el('g', { 'class': 'l-ring' }, g);
    grad('gold', [[0, '#fff0c9'], [.42, '#ffcf70'], [.8, '#ffae45'], [1, '#ff9d3a']], { x1: 500, y1: 120, x2: 500, y2: 700 });
    el('path', { d: band(this.rin, this.rout, 0, 24), 'class': 'track' }, this.ring);
    this.spent = el('path', { 'class': 'spent', fill: url('gold'), stroke: url('gold') }, this.ring);
    grad('eve', [[0, '#e6edff'], [1, '#93a9ea']], { x1: 760, y1: 500, x2: 500, y2: 900 });
    this.eveSpent = el('path', { 'class': 'spent', fill: url('eve'), stroke: url('eve') }, this.ring);
    this.gold = el('g', { 'class': 'gold' }, this.ring);
    this.eve = el('path', { 'class': 'eve', fill: url('eve'), stroke: url('eve') }, this.gold);
    this.glow = el('path', { 'class': 'glow', stroke: url('gold') }, this.gold);
    this.lit = el('path', { 'class': 'lit', fill: url('gold'), stroke: url('gold') }, this.gold);
    this.cal = el('g', { 'class': 'l-cal' }, this.ring);
    this.drawEvents(!!this.o.move);

    /* the time: the sun going round the dial, and a notch across the ring */
    this.hand = el('g', { 'class': 'l-hand' }, g);
    if (this.o.drag) {
      this.hand.setAttribute('tabindex', '0'); this.hand.setAttribute('role', 'slider'); this.hand.setAttribute('aria-label', 'Time of day');
      this.hand.setAttribute('aria-valuemin', 0); this.hand.setAttribute('aria-valuemax', 1440); this.hand.setAttribute('data-k', 'hand');
    }
    grad('bloom', [[0, '#fff6dc', .95], [.2, '#ffe3a3', .6], [.5, '#ffcf80', .18], [1, '#ffc060', 0]], { cx: 500, cy: 262, r: 74 }, 1);
    grad('sun', [[0, '#ffffff'], [.6, '#fff8e4'], [1, '#ffdf9c']], { cx: 500, cy: 262, r: 15 }, 1);
    var nw = small ? 11 : 6;
    el('rect', { x: 500 - nw / 2, y: 500 - this.rout - 7, width: nw, height: this.rout - this.rin + 14, rx: nw / 2, 'class': 'notch' }, this.hand);
    el('circle', { cx: 500, cy: 262, r: 64, 'class': 'grab' }, this.hand);
    this.bloom = el('circle', { cx: 500, cy: 262, r: 74, fill: url('bloom'), 'class': 'halo' }, this.hand);
    this.sunEl = el('g', {}, this.hand);
    el('circle', { cx: 500, cy: 262, r: small ? 22 : 15, fill: url('sun'), 'class': 'disc' }, this.sunEl);
    el('circle', { cx: 500, cy: 262, r: small ? 19 : 13, 'class': 'ghost' }, this.sunEl);

    /* the reading */
    var was = this.rd ? getComputedStyle(this.rd).transform : '', rd = el('g', { 'class': 'read' }, g);   /* a rebuild carries on from where the figures were */
    this.fit = Math.abs(hz) >= DISC ? [0, 1] : clear(small ? [[343, 404, 104], [446, 554, 214]] : [[366, 400, 62], [418, 510, 176], [532, 561, 130]], hz, nx, ny, small ? 12 : 14, small ? -62 : -100, 150);
    var mid = small ? 448.5 : 463.5, k = this.fit[1];
    if (this.rd && was !== 'none') { rd.style.transform = was; getComputedStyle(rd).transform; }
    this.rd = rd; rd.style.transform = 'matrix(' + [k, 0, 0, k, 500 * (1 - k), this.fit[0] + mid * (1 - k)].map(function (v) { return v.toFixed(3); }) + ')';
    grad('hush', [[0, '#040818', .34], [.55, '#040818', .2], [1, '#040818', 0]], { cx: 0, cy: 0, r: 1 }, 1);
    el('circle', { r: 1, fill: url('hush'), transform: 'translate(500 466) scale(235 150)', 'class': 'hush' }, rd);   /* a little quiet behind the figures */
    this.txt = [{ t: el('text', { x: 500, y: small ? 402 : 398, 'class': 'tm' }, rd), n: el('text', { x: 500, y: small ? 552 : 508, 'class': 'nn' }, rd), c: el('text', { x: 500, y: 553, 'class': 'cc' }, rd) }];

    /* the glass over it all */
    grad('shine', [[0, '#fff', .11], [.45, '#fff', .025], [.46, '#fff', 0], [1, '#fff', 0]], { x1: 300, y1: 40, x2: 560, y2: 760 });
    el('circle', { cx: 500, cy: 500, r: 490, fill: url('shine'), 'class': 'shine' }, g);
    this.setTime(this.h);
    if (focus) { var f = g.querySelector('[data-k="' + focus + '"]'); if (f) f.focus({ preventScroll: true }); }
    return this;
  };
  Dial.prototype.isDay = function (h) { return light(this.d).some(function (i) { return h >= i[0] && h <= i[1]; }); };
  /* a stretch of the ring, inset so that its round-jointed outline gives it soft corners */
  Dial.prototype.seg = function (a, b, slim) { var k = .062, q = slim ? 11 : 5; return b - a < 2 * k + .01 ? '' : band(this.rin + q, this.rout - q, a + k, b - k); };
  Dial.prototype.drawEvents = function (move) {
    var me = this;
    this.cal.textContent = '';
    this.evEl = this.ev.map(function (e, i) {
      var p = el('g', { 'class': 'ev' + (move ? ' mv' : '') + (e.hot ? ' hot' : ''), 'data-i': i }, me.cal);
      el('path', { 'class': 'evv' }, p);
      if (move) {
        el('path', { 'class': 'hit' }, p);
        p.setAttribute('tabindex', '0'); p.setAttribute('role', 'slider'); p.setAttribute('data-k', 'e' + i); p.setAttribute('aria-label', e.t + ', start time');
        p.setAttribute('aria-valuemin', 360); p.setAttribute('aria-valuemax', 1320);
      }
      me.place(p, e); return p;
    });
  };
  Dial.prototype.place = function (p, e) {
    p.firstChild.setAttribute('d', this.seg(e.s, e.e));
    if (p.childNodes[1]) { p.childNodes[1].setAttribute('d', band(316, 432, e.s - .15, e.e + .15)); p.setAttribute('aria-valuenow', e.s * 60); p.setAttribute('aria-valuetext', ampm(e.s) + ' to ' + ampm(e.e)); }
  };
  Dial.prototype.moveEvent = function (i, start) {
    var e = this.ev[i], w = e.e - e.s, o = this.ev;
    start = Math.min(22 - w, Math.max(6, Math.round(start * 4) / 4));
    if (start === e.s || o.some(function (x, j) { return j !== i && start < x.e && start + w > x.s; })) return;
    e.s = start; e.e = start + w;
    this.place(this.evEl[i], e);
    this.setTime(this.h); this.fire('move', e, i);
  };
  Dial.prototype.setTime = function (h) {
    if (h >= 24) h -= 24; if (h < 0) h += 24;
    this.h = h;
    var li = minus(light(this.d), this.ev), a = after(li, h), r = reading(this.d, this.ev, h), n = dur(r.left);
    var me = this, path = function (l, slim) { return l.map(function (i) { return me.seg(i[0], i[1], slim); }).join('') || 'M0 0'; }, now = path(a);
    this.spent.setAttribute('d', path(li)); this.lit.setAttribute('d', now); this.glow.setAttribute('d', now);
    var ev = minus(evening(this.d), this.ev);
    this.eveSpent.setAttribute('d', path(ev, 1)); this.eve.setAttribute('d', path(after(ev, h), 1));
    this.num.forEach(function (n) { var far = Math.abs(WZ.sky.mod(h - n[1] + 12, 24) - 12) * 15 * R * 262; n[0].setAttribute('opacity', Math.max(0, Math.min(1, (far - 34) / 26)).toFixed(2)); });   /* a number steps aside for the sun */
    this.evEl.forEach(function (p, i) { p.classList.toggle('past', me.ev[i].e <= h); });
    var alt = WZ.sky.sunAt(this.d.at(h), this.d.place).alt, dark = Math.max(0, Math.min(1, (4 - alt) / 16));
    this.dusk.setAttribute('opacity', (dark * .62).toFixed(3)); this.bloom.setAttribute('opacity', (1 - dark * .86).toFixed(3));   /* the sky on the dial dims with the real one */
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
      var p = hour(e), m = e.target.closest('.mv'), i = m ? +m.getAttribute('data-i') : null;
      if (i != null) { mode = i; off = p.h - me.ev[i].s; m.focus({ preventScroll: true }); g.classList.add('pull'); }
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
  WZ.t = { clock: clock, ampm: ampm, dur: dur, light: light, minus: minus, after: after, total: total, reading: reading, clear: clear };
})();
