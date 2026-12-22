// Compares wijzer's own sky with the official tables: the US Naval Observatory for sun and moon, NOAA for tides.
// node wijzer/check/check.mjs   (needs the network; prints the differences in minutes and feet)
import '../src/sky.js'; import '../src/places.js';
const { sky, places } = globalThis.WZ, pad = n => String(n).padStart(2, '0');
const dates = [[2026, 3, 20], [2026, 7, 30], [2026, 10, 25], [2026, 12, 21], [2027, 6, 21]];
const all = { sun: [], moon: [], tide: [], ft: [] }; let missing = 0;
const near = (list, h) => list.length ? list.reduce((a, b) => Math.abs(b.h - h) < Math.abs(a.h - h) ? b : a) : null;
for (const pl of Object.values(places)) for (const date of dates) {
  const d = sky.day(date, pl), [y, m, q] = date, hm = t => +t.slice(0, 2) + t.slice(3, 5) / 60;
  const u = await (await fetch(`https://aa.usno.navy.mil/api/rstt/oneday?date=${y}-${pad(m)}-${pad(q)}&coords=${pl.lat},${pl.lng}&tz=${d.off}`)).json();
  const mine = { Rise: d.sun.rise, Set: d.sun.set };
  for (const e of u.properties.data.sundata) if (mine[e.phen] !== undefined && /^\d/.test(e.time)) all.sun.push([(mine[e.phen] - hm(e.time)) * 60, pl.name, date, e.phen]);
  for (const e of u.properties.data.moondata) if (e.phen === 'Rise' || e.phen === 'Set') {
    const x = near(d.moon.x.filter(z => z.up === (e.phen === 'Rise')), hm(e.time)); if (x) all.moon.push([(x.h - hm(e.time)) * 60, pl.name, date, e.phen]); else missing++;
  }
  const n = await (await fetch(`https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=predictions&begin_date=${y}${pad(m)}${pad(q)}&end_date=${y}${pad(m)}${pad(q)}&datum=MLLW&station=${pl.station}&time_zone=lst_ldt&units=english&interval=hilo&format=json`)).json();
  for (const e of n.predictions || []) {
    const h = hm(e.t.slice(11)), x = near(d.tides.filter(z => z.high === (e.type === 'H')), h);
    if (x) { all.tide.push([(x.h - h) * 60, pl.name, date, e.type]); all.ft.push([x.ft - e.v, pl.name, date, e.type]); } else missing++;
  }
}
for (const [k, v] of Object.entries(all)) {
  const a = v.map(x => Math.abs(x[0])).sort((p, q) => p - q), w = v.reduce((p, q) => Math.abs(q[0]) > Math.abs(p[0]) ? q : p);
  console.log(k.padEnd(5), `n=${a.length}`, `median=${a[a.length >> 1].toFixed(2)}`, `90%=${a[Math.floor(a.length * .9)].toFixed(2)}`, `max=${a.at(-1).toFixed(2)}`, 'worst:', JSON.stringify(w.slice(1)));
  if (process.argv.includes('-v')) for (const x of v) if (Math.abs(x[0]) > (k === 'ft' ? .3 : 4)) console.log('   ', x[0].toFixed(2), x.slice(1).join(' '));
}
console.log('events with no partner:', missing);
