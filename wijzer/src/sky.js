/* wijzer: the sun, the moon and the tide for any day, worked out in the browser.
   No network, no library. Checked against the US Naval Observatory and NOAA in ../check/. */
(function (root) {
  'use strict';
  var R = Math.PI / 180, sin = Math.sin, cos = Math.cos;
  function mod(x, m) { return ((x % m) + m) % m; }
  function S(d) { return sin(d * R); }
  function C(d) { return cos(d * R); }

  /* days and centuries since J2000, in terrestrial time (delta-T is about 69 s) */
  function T(ms) { return ((ms + 69200) / 86400000 + 2440587.5 - 2451545) / 36525; }
  function gmst(ms) { return mod(280.46061837 + 360.98564736629 * (ms / 86400000 + 2440587.5 - 2451545), 360); }

  function equatorial(lon, lat, t) {
    var e = 23.4392911 - 0.0130042 * t;
    return {
      ra: mod(Math.atan2(S(lon) * C(e) - Math.tan(lat * R) * S(e), C(lon)) / R, 360),
      dec: Math.asin(S(lat) * C(e) + C(lat) * S(e) * S(lon)) / R,
      lon: lon, lat: lat
    };
  }
  function sun(ms) {
    var t = T(ms), M = 357.52911 + 35999.05029 * t;
    var c = (1.914602 - 0.004817 * t) * S(M) + (0.019993 - 0.000101 * t) * S(2 * M) + 0.000289 * S(3 * M);
    return equatorial(mod(280.46646 + 36000.76983 * t + c - 0.00569 - 0.00478 * S(125.04 - 1934.136 * t), 360), 0, t);
  }
  /* The largest terms of the lunar theory in Meeus, "Astronomical Algorithms", chapter 47. */
  var LON = [[0,0,1,0,6.288774],[2,0,-1,0,1.274027],[2,0,0,0,.658314],[0,0,2,0,.213618],[0,1,0,0,-.185116],[0,0,0,2,-.114332],
    [2,0,-2,0,.058793],[2,-1,-1,0,.057066],[2,0,1,0,.053322],[2,-1,0,0,.045758],[0,1,-1,0,-.040923],[1,0,0,0,-.034720],
    [0,1,1,0,-.030383],[2,0,0,-2,.015327],[0,0,1,2,-.012528],[0,0,1,-2,.010980],[4,0,-1,0,.010675],[0,0,3,0,.010034],
    [4,0,-2,0,.008548],[2,1,-1,0,-.007888],[2,1,0,0,-.006766],[1,0,-1,0,-.005163],[1,1,0,0,.004987],[2,-1,1,0,.004036]];
  var LAT = [[0,0,0,1,5.128122],[0,0,1,1,.280602],[0,0,1,-1,.277693],[2,0,0,-1,.173237],[2,0,-1,1,.055413],[2,0,-1,-1,.046271],
    [2,0,0,1,.032573],[0,0,2,1,.017198],[2,0,1,-1,.009266],[0,0,2,-1,.008822],[2,-1,0,-1,.008216],[2,0,-2,-1,.004324],[2,0,1,1,.004200]];
  var DIST = [[0,0,1,0,-20905.355],[2,0,-1,0,-3699.111],[2,0,0,0,-2955.968],[0,0,2,0,-569.925],[2,0,-2,0,246.158],[2,-1,0,0,-204.586],
    [2,0,1,0,-170.733],[2,-1,-1,0,-152.138],[0,1,-1,0,-129.620],[1,0,0,0,108.743],[0,1,1,0,104.755]];
  function moon(ms) {
    var t = T(ms), L = 218.3164477 + 481267.88123421 * t, D = 297.8501921 + 445267.1114034 * t,
      M = 357.5291092 + 35999.0502909 * t, Q = 134.9633964 + 477198.8675055 * t, F = 93.2720950 + 483202.0175233 * t;
    function sum(k, fn) { return k.reduce(function (a, x) { return a + x[4] * fn(x[0] * D + x[1] * M + x[2] * Q + x[3] * F); }, 0); }
    var p = equatorial(mod(L + sum(LON, S) - .00478 * S(125.04 - 1934.136 * t), 360), sum(LAT, S), t);
    p.dist = 385000.56 + sum(DIST, C);
    p.par = Math.asin(6378.14 / p.dist) / R;
    return p;
  }
  function horizon(p, ms, lat, lng) {
    var H = gmst(ms) + lng - p.ra;
    var alt = Math.asin(S(lat) * S(p.dec) + C(lat) * C(p.dec) * C(H)) / R;
    var az = mod(Math.atan2(S(H), C(H) * S(lat) - Math.tan(p.dec * R) * C(lat)) / R + 180, 360);
    return { alt: alt, az: az, ha: mod(H + 180, 360) - 180 };       /* ha: degrees past its highest point */
  }
  function sunAt(ms, pl) { return horizon(sun(ms), ms, pl.lat, pl.lng); }
  function moonAt(ms, pl) {
    var m = moon(ms), h = horizon(m, ms, pl.lat, pl.lng), s = sun(ms);
    var el = Math.acos(C(m.lat) * C(m.lon - s.lon)) / R;           /* angle between moon and sun */
    h.lift = h.alt - (0.7275 * m.par - 0.5667);                    /* above 0 = up, by the almanac's rule */
    h.alt -= m.par * C(h.alt);
    h.lit = (1 - C(el)) / 2;
    h.age = mod(m.lon - s.lon, 360);                               /* 0 new, 90 first quarter, 180 full */
    return h;
  }

  /* ------------------------------------------------------------------ tides
     NOAA publishes how strongly each of 37 pulls (moon, sun, their orbits, shallow water) moves the water at a
     station. Adding them up gives the tide. V is where each pull is in its cycle; f and u are the 18.6-year wobble. */
  var V = {
    M2:[2,-2,2,0,0,0,'m'], S2:[2,0,0,0,0,0], N2:[2,-3,2,1,0,0,'m'], K1:[1,0,1,0,0,90,'k1'], O1:[1,-2,1,0,0,-90,'o1'],
    M4:[4,-4,4,0,0,0,'m',2], M6:[6,-6,6,0,0,0,'m',3], M8:[8,-8,8,0,0,0,'m',4], MK3:[3,-2,3,0,0,90,'m',1,'k1'], S4:[4,0,0,0,0,0], S6:[6,0,0,0,0,0],
    MN4:[4,-5,4,1,0,0,'m',2], NU2:[2,-3,4,-1,0,0,'m'], MU2:[2,-4,4,0,0,0,'m'], '2N2':[2,-4,2,2,0,0,'m'],
    OO1:[1,2,1,0,0,90,'oo'], LAM2:[2,-1,0,1,0,180,'m'], S1:[1,0,0,0,0,180], M1:[1,-1,1,1,0,90,'o1'], J1:[1,1,1,-1,0,90,'j1'],
    MM:[0,1,0,-1,0,0,'mm'], SSA:[0,0,2,0,0,0], SA:[0,0,1,0,0,0], MSF:[0,2,-2,0,0,0], MF:[0,2,0,0,0,0,'mf'], RHO:[1,-3,3,-1,0,-90,'o1'],
    Q1:[1,-3,1,1,0,-90,'o1'], T2:[2,0,-1,0,1,0], R2:[2,0,1,0,-1,180], '2Q1':[1,-4,1,2,0,-90,'o1'], P1:[1,0,-1,0,0,-90],
    '2SM2':[2,2,-2,0,0,0,'m',-1], M3:[3,-3,3,0,0,180,'m',1.5], L2:[2,-1,2,-1,0,180,'m'], '2MK3':[3,-4,3,0,0,-90,'m',2,'k1',-1],
    K2:[2,0,2,0,0,0,'k2'], MS4:[4,-2,2,0,0,0,'m']
  };
  function node(kind, N) {
    var c = C(N), s = S(N);
    switch (kind) {
      case 'm': return [1 - .037 * c, -2.1 * s];
      case 'k1': return [1.006 + .115 * c, -8.9 * s];
      case 'o1': return [1.009 + .187 * c, 10.8 * s - 1.3 * S(2 * N)];
      case 'k2': return [1.024 + .286 * c, -17.7 * s];
      case 'j1': return [1.013 + .198 * c, -12.9 * s];
      case 'oo': return [1.107 + .640 * c, -36.7 * s];
      case 'mm': return [1 - .130 * c, 0];
      case 'mf': return [1.043 + .414 * c, -23.7 * s];
    }
    return [1, 0];
  }
  function tideAt(ms, pl) {                                        /* feet above mean lower low water */
    var d = ms / 86400000 + 2440587.5 - 2451545, t = d / 36525, hr = mod(ms / 3600000, 24);
    var s = 218.3164477 + 481267.88123421 * t, h = 280.46646 + 36000.76983 * t, p = 83.3532465 + 4069.0137287 * t,
      N = 125.04452 - 1934.136261 * t, p1 = 282.93735 + 1.71946 * t, y = pl.msl;
    for (var k in pl.tide) {
      var v = V[k]; if (!v) continue;
      var f = 1, u = 0;
      if (v[6]) { var a = node(v[6], N), n = v[7] || 1; f = Math.pow(a[0], Math.abs(n)); u = a[1] * n; }
      if (v[8]) { var b = node(v[8], N); f *= b[0]; u += b[1] * (v[9] || 1); }
      y += f * pl.tide[k][0] * C(v[0] * 15 * hr + v[1] * s + v[2] * h + v[3] * p + v[4] * p1 + v[5] + u - pl.tide[k][1]);
    }
    return y;
  }

  /* ------------------------------------------------------------------ a whole day */
  function offset(date, tz) {                                      /* hours ahead of UTC at local noon */
    var ms = Date.UTC(date[0], date[1] - 1, date[2], 18), o = {};
    new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
      .formatToParts(new Date(ms)).forEach(function (x) { o[x.type] = +x.value; });
    return Math.round((Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute) - ms) / 900000) / 4;
  }
  function crossings(fn) {                                         /* hours at which fn changes sign, with direction */
    var out = [], a = fn(0);
    for (var h = .25; h <= 24.0001; h += .25) {
      var b = fn(h);
      if ((a < 0) !== (b < 0)) {
        var lo = h - .25, hi = h;
        for (var i = 0; i < 14; i++) { var m = (lo + hi) / 2; if ((fn(m) < 0) === (a < 0)) lo = m; else hi = m; }
        out.push({ h: (lo + hi) / 2, up: b > a });
      }
      a = b;
    }
    return out;
  }
  function day(date, pl) {
    var off = offset(date, pl.tz), t0 = Date.UTC(date[0], date[1] - 1, date[2]) - off * 3600000;
    var at = function (h) { return t0 + h * 3600000; };
    function sunX(deg) {
      var c = crossings(function (h) { return sunAt(at(h), pl).alt - deg; }), r = {};
      c.forEach(function (x) { if (x.up) { if (r.rise == null) r.rise = x.h; } else r.set = x.h; });
      r.always = c.length ? null : sunAt(at(12), pl).alt > deg ? 'up' : 'down';
      return r;
    }
    var d = { date: date, place: pl, off: off, at: at, sun: sunX(-.833), civil: sunX(-6), naut: sunX(-12), astro: sunX(-18) };
    d.noon = 12 - mod(gmst(at(12)) + pl.lng - sun(at(12)).ra + 180, 360) / 15 + 12;
    var m = crossings(function (h) { return moonAt(at(h), pl).lift; });
    d.moon = { x: m, upAtStart: moonAt(at(0), pl).lift > 0, lit: moonAt(at(12), pl).lit, age: moonAt(at(12), pl).age };
    d.tides = crossings(function (h) { return tideAt(at(h) + 60000, pl) - tideAt(at(h) - 60000, pl); })
      .map(function (x) { return { h: x.h, high: !x.up, ft: tideAt(at(x.h), pl) }; });
    return d;
  }
  root.WZ = root.WZ || {};
  root.WZ.sky = { day: day, off: offset, sunAt: sunAt, moonAt: moonAt, tideAt: tideAt, mod: mod };
})(typeof window === 'undefined' ? globalThis : window);
