// The seven worlds of the front page. Each group under groups/ is drawn in a setting of its own:
//
//   foundations     a cut through the ground, one stratum per project, with a drill that follows the scroll
//   frameworks      a De Stijl composition, one panel per project, that can be recomposed
//   agent-tools     a night metro map and its departures board, one line per project
//   products        a vending machine
//   rewrites        six pixel campfires as tall as each version is fast (numbers from rewrites/data.json)
//   field-reports   stripes that bend
//   design-studies  a live 3D stage, then a gallery
//
// build.mjs passes each group in. A project with no drawing here still appears, using its preview image; a new group
// falls back to plain(). Styles are in site/index.css, behaviour in site/index.js. No dependencies.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const r1 = n => Math.round(n * 10) / 10;
const rng = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

export function makeWorlds({ esc, linkAttrs, STATUS, groups }) {
  const name = it => `<a${linkAttrs(it.primary.href)}>${esc(it.name)}</a>`;
  const meta = it => `<p class="meta"><span>${STATUS[it.status].label}${it.version ? ` ${esc(it.version)}` : ''}</span>${it.links.slice(1).map(l => `<a${linkAttrs(l.href)} aria-label="${esc(it.name)}: ${esc(l.label)}">${esc(l.label)}</a>`).join('')}</p>`;
  const text = (it, p = it.line) => `<h3>${name(it)}</h3><p>${esc(p)}</p>${meta(it)}`;
  const live = g => g.items.filter(i => i.status !== 'archived');
  const gone = g => g.items.filter(i => i.status === 'archived');
  const aliases = g => g.aliases.map(a => `<span id="${esc(a)}" class="alias"></span>`).join('');
  const open = (g, cls) => `<section class="world ${cls}" id="${g.slug}" aria-labelledby="t-${g.slug}">${aliases(g)}`;
  const title = g => `<h2 id="t-${g.slug}">${esc(g.title)}</h2>`;
  const preview = it => `<img src="${esc(it.previewPath)}" alt="" loading="lazy" width="640" height="400">`;

  /* ---------- foundations: strata ---------- */

  const edge = seed => {
    const r = rng(seed), p = [];
    for (let x = 0; x <= 1440; x += 80) p.push([x, 34 + Math.sin(x / 190 + seed) * 16 + (r() - 0.5) * 26]);
    return `<svg class="edge" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 81V${r1(p[0][1])}${p.slice(1).map(([x, y], i) => `Q${p[i][0] + 40} ${r1(p[i][1])} ${x} ${r1(y)}`).join('')}V81Z"/></svg>`;
  };
  const ammonite = () => {
    let s = '';
    for (let i = 0; i < 64; i++) {
      const a = i * 0.33, r = 9 * Math.exp(0.0445 * i), x = 200 + Math.cos(a) * r, y = 156 + Math.sin(a) * r;
      s += `<text x="0" y="0" font-size="${r1(10 + r * 0.62)}" transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a * 57.3 + 180)})" text-anchor="middle" dominant-baseline="central">(</text>`;
    }
    return `<g class="fill" font-family="Georgia,serif">${s}</g>`;
  };
  const roots = () => {
    let s = '', n = '';
    const go = (x, y, a, l, d) => {
      const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
      s += `<path d="M${r1(x)} ${r1(y)}Q${r1(x + Math.cos(a) * l * .3)} ${r1(y + l * .6)} ${r1(x2)} ${r1(y2)}" stroke-width="${d * 2.1}"/>`;
      n += `<circle cx="${r1(x2)}" cy="${r1(y2)}" r="${3 + d * 1.6}"/>`;
      if (d > 1) for (const t of d === 4 ? [-.72, 0, .72] : [-.42, .42]) go(x2, y2, Math.PI / 2 + (a - Math.PI / 2) * .8 + t, l * .84, d - 1);
    };
    go(200, 14, Math.PI / 2, 74, 4);
    return `<g class="line">${s}</g><g class="fill">${n}</g>`;
  };
  const fossil = {
    regel: ['a wall of dated rows, one of them live', [0, 1, 2, 3, 4].map(i => `<g transform="translate(${[34, 52, 26, 44, 36][i]} ${22 + i * 53})"><rect width="318" height="44" rx="5" class="${i === 1 ? 'hot' : 'stone'}"/><text x="16" y="28" class="mono${i === 1 ? ' on' : ''}">v${5 - i}  sha256 ${['c93b…', '7e0d…', 'a41c…', '5d20…', '18fe…'][i]}</text><text x="302" y="28" text-anchor="end" class="mono${i === 1 ? ' on' : ''}">${i === 1 ? 'live' : i ? 'past' : 'next'}</text></g>`).join('')],
    kern: ['an ammonite made of parentheses', ammonite()],
    eigen: ['a single crystal', '<g class="gem"><path d="M200 14 292 92 262 246 200 288 138 246 108 92Z" fill="#7fd6cf"/><path d="M200 14 292 92 200 118Z" fill="#c9fbf3"/><path d="M200 14 108 92 200 118Z" fill="#a3ece2"/><path d="M292 92 262 246 200 118Z" fill="#4aa7a5"/><path d="M108 92 138 246 200 118Z" fill="#65c3bd"/><path d="M200 118 262 246 200 288Z" fill="#2f7f83"/><path d="M200 118 138 246 200 288Z" fill="#3c9396"/><path d="M322 176 352 206 338 266 312 282 300 230Z" fill="#4aa7a5"/><path d="M322 176 352 206 318 214Z" fill="#a3ece2"/><path d="M80 190 100 222 92 270 66 280 56 226Z" fill="#3c9396"/><path d="M80 190 100 222 74 228Z" fill="#7fd6cf"/></g>'],
    taal: ['a root system shaped like a supervision tree', roots()],
    streng: ['an insect sealed in amber', '<defs><radialGradient id="amber" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#ffe08a"/><stop offset=".45" stop-color="#f39a1f"/><stop offset="1" stop-color="#8a3406"/></radialGradient></defs><path d="M196 20C296 12 356 84 344 168 334 250 262 292 180 282 92 274 44 214 58 134 70 66 122 26 196 20Z" fill="url(#amber)"/><path d="M112 96C130 62 168 46 206 46" stroke="#fff3c9" stroke-width="9" stroke-linecap="round" fill="none" opacity=".75"/><g stroke="#3b1503" stroke-width="4" fill="none" stroke-linecap="round"><path d="M176 150 132 122 112 146M178 162 126 166 106 194M182 174 146 208 142 238M222 150 262 118 286 138M222 162 274 162 296 188M216 176 254 208 260 236"/><path d="M196 122 180 92M206 122 222 92"/></g><g fill="#3b1503"><ellipse cx="200" cy="184" rx="17" ry="38"/><circle cx="200" cy="138" r="17"/></g><g fill="#fff3c9" opacity=".5"><path d="M190 146C150 176 132 214 146 236 176 226 192 186 194 154ZM210 146C250 176 268 214 254 236 224 226 208 186 206 154Z"/></g>'],
  };
  const foundations = g => `${open(g, 'strata')}
  <div class="sky"><div class="w">${title(g)}<p>${esc(g.line)}</p></div>
    <svg class="town" viewBox="0 0 1440 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#3d2413">${[[90, 54, 70], [150, 84, 46], [214, 38, 90], [560, 64, 60], [626, 104, 44], [676, 48, 84], [980, 92, 50], [1036, 58, 96], [1140, 118, 40], [1186, 44, 76]].map(([x, h, w]) => `<rect x="${x}" y="${150 - h}" width="${w}" height="${h}"/>`).join('')}</g><g fill="#ffd98a">${[[102, 108], [126, 108], [162, 80], [162, 104], [576, 98], [600, 98], [638, 60], [638, 86], [992, 70], [992, 96], [1050, 104], [1080, 104], [1150, 46], [1150, 74], [1200, 118]].map(([x, y]) => `<rect x="${x}" y="${y}" width="11" height="13"/>`).join('')}</g></svg></div>
  <div class="ground"><i class="shaft" aria-hidden="true"><b></b></i><i class="lamp" aria-hidden="true"></i>
  ${live(g).map((it, i) => {
    const f = fossil[it.slug];
    return `<article class="layer l${i % 5}" id="${it.slug}">${edge(i * 7 + 3)}<div class="w"><div class="say">${text(it, it.question)}</div>${f ? `<svg class="fossil" viewBox="0 0 400 300" role="img" aria-label="${esc(it.name)}: ${f[0]}">${f[1]}</svg>` : preview(it)}</div></article>`;
  }).join('\n  ')}</div>
</section>`;

  /* ---------- frameworks: De Stijl ---------- */

  const staff = (y, x1 = 0, x2 = 300) => [0, 1, 2, 3, 4].map(i => `<path d="M${x1} ${y + i * 14}H${x2}"/>`).join('');
  const note = (x, y, c = 'currentColor', up = 1) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="7.5" transform="rotate(-20 ${x} ${y})" fill="${c}"/><path d="M${x + (up ? 9 : -9)} ${y}V${y - (up ? 46 : -46)}" stroke="${c}" stroke-width="3"/>`;
  const panel = {
    samen: ['s', '<img src="previews/featured/samen.webp" alt="Samen’s front page: customers see faces and names, staff see dots" loading="lazy" width="1200" height="750">'],
    binnenkern: ['b', '<svg viewBox="0 0 300 170"><g stroke="#fff" stroke-width="6" fill="none"><path d="M96 85H150M150 21V149M150 24H190M150 65H190M150 106H190M150 146H190"/></g><rect x="24" y="49" width="72" height="72" fill="#f5c400"/><g fill="#fff" font-size="17" font-weight="700"><text x="200" y="30">Button</text><text x="200" y="71">API</text><text x="200" y="112">Help</text><text x="200" y="152">Agent tool</text></g></svg>'],
    'binnenkern-erp': ['e', `<svg viewBox="0 0 400 170">${['Deal', 'Order', 'Delivery', 'Invoice', 'Paid'].map((t, i) => `<rect x="${i * 80}" y="${132 - i * 27}" width="80" height="${38 + i * 27}" fill="${['#111', '#fff', '#123f9c', '#fff', '#d9281e'][i]}"/><text x="${i * 80 + 9}" y="${125 - i * 27}" font-size="15" font-weight="700">${t}</text>`).join('')}</svg>`],
    tinker: ['k', '<svg viewBox="0 0 300 170"><rect x="10" y="30" width="280" height="56" fill="#111"/><g fill="#fff">' + [0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${38 + i * 27}" cy="58" r="7"/>`).join('') + '</g><rect x="234" y="30" width="56" height="56" fill="#d9281e"/><circle cx="82" cy="132" r="26" fill="#123f9c"/><circle cx="218" cy="132" r="26" fill="#f5c400"/><path d="M108 132H192M150 86V132" stroke="#111" stroke-width="6"/></svg>'],
    chord: ['c', `<svg viewBox="0 0 180 130"><g stroke="currentColor" stroke-width="2">${staff(40, 0, 180)}</g>${note(90, 96)}${note(90, 82)}${note(90, 68)}</svg>`],
    fugue: ['f', `<svg viewBox="0 0 560 130"><g stroke="currentColor" stroke-width="2">${staff(36, 0, 560)}</g>${['#d9281e', '#123f9c', '#111'].map((c, i) => [0, 1, 2, 3].map(j => note(44 + i * 178 + j * 38, 92 - i * 14 - [0, 14, 7, 21][j], c)).join('')).join('')}</svg>`],
    realbook: ['r', `<svg viewBox="0 0 400 130"><g stroke="currentColor" stroke-width="2">${staff(36, 0, 400)}</g>${note(50, 78)}${note(110, 64)}${note(170, 85)}<rect x="226" y="14" width="16" height="102" fill="#d9281e"/>${note(290, 71)}${note(350, 57)}</svg>`],
    lui: ['l', '<svg class="lui" viewBox="0 0 300 130"><rect x="0" y="0" width="140" height="60" fill="#123f9c"/><rect x="150" y="0" width="150" height="60" fill="#f5c400"/><rect x="0" y="70" width="60" height="60" fill="#d9281e"/><rect x="70" y="70" width="230" height="60" fill="#111"/></svg>'],
  };
  const frameworks = g => `${open(g, 'stijl')}
  <div class="house">
    <header class="p t">${title(g)}<p>${esc(g.line)}</p></header>
    ${live(g).map(it => { const p = panel[it.slug]; return `<article class="p ${p ? p[0] : 'n'}" id="${it.slug}">${p ? p[1].replace('<svg ', '<svg aria-hidden="true" ') : preview(it)}<div>${text(it)}</div></article>`; }).join('\n    ')}
    <i class="p x" aria-hidden="true"></i><i class="p y" aria-hidden="true"></i>
    <button type="button" class="p z" id="recompose"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M3 3H22V16H3ZM26 3H37V16H26ZM3 20H12V37H3ZM16 20H37V37H16Z"/></svg>Recompose</button>
  </div>
  ${gone(g).length ? `<div class="w rubble"><p>Demolished, foundations reused</p>${gone(g).map(it => `<div id="${it.slug}"><h3>${name(it)}</h3><p>${esc(it.line)}</p>${meta(it)}</div>`).join('')}</div>` : ''}
</section>`;

  /* ---------- agent tools: metro ---------- */

  const lines = {
    baton: { c: '#ffd23f', d: 'M50 110H610L670 170H1130', stops: [[50, 'v1'], [140, 'v2'], [230, 'v3'], [320, 'v4'], [410, 'v5'], [500, 'v6'], [590, 'v7']], end: [1130, 170] },
    workflowForge: { c: '#3ce6a8', d: 'M50 220H500L560 280H1010', stops: [[50, 'Describe it'], [215, 'Any model writes JSON'], [440, 'The page draws it']], end: [1010, 280] },
    luminaryTeam: { c: '#ff7d9c', d: 'M50 330H390L450 390H860', stops: [0, 1, 2, 3, 4, 5, 6].map(i => [50 + i * 54, i ? String(i + 1) : '1']), end: [860, 390], shut: 1 },
    senkani: { c: '#7fb2ff', d: 'M50 440H280L340 500H700', stops: [[50, 'File read'], [190, 'Local index']], end: [700, 500], shut: 1 },
  };
  const metro = g => `${open(g, 'metro')}
  <div class="w"><header>${title(g)}<p>${esc(g.line)}</p></header>
    <div class="map scroll" tabindex="0" role="group" aria-label="Map, scrolls sideways"><svg viewBox="0 0 1200 560" role="img" aria-label="A metro map. Each project is a line and no two lines cross. ${gone(g).map(i => i.name).join(' and ')} are closed.">
      ${g.items.filter(it => lines[it.slug]).map(it => {
        const l = lines[it.slug], y0 = +l.d.match(/ (\d+)H/)[1];
        return `<g class="ln${l.shut ? ' shut' : ''}" style="--c:${l.c}"><path id="ln-${it.slug}" d="${l.d}"/>${l.stops.map(([x, t]) => `<circle cx="${x}" cy="${y0}" r="8"/><text x="${x - 8}" y="${y0 - 22}">${esc(t)}</text>`).join('')}
        <circle class="end" cx="${l.end[0]}" cy="${l.end[1]}" r="17"/>${l.shut ? `<path class="no" d="M${l.end[0] - 8} ${l.end[1] - 8}l16 16m0-16l-16 16"/>` : `<g class="train"><rect x="-34" y="-9" width="68" height="18" rx="6"/><path d="M-24 -3h12m6 0h12m6 0h12"/><animateMotion dur="${l.end[0] / 105}s" repeatCount="indefinite" rotate="auto" keyPoints="0;1;1;0;0" keyTimes="0;.42;.5;.92;1" calcMode="spline" keySplines=".4 0 .4 1;0 0 1 1;.4 0 .4 1;0 0 1 1"><mpath href="#ln-${it.slug}"/></animateMotion></g>`}
        <text class="big" x="${l.end[0] - 14}" y="${l.end[1] - 32}" text-anchor="end">${esc(it.name)}</text></g>`;
      }).join('\n      ')}
    </svg></div>
    <ul class="board">
      ${[...live(g), ...gone(g)].map(it => `<li id="${it.slug}"${it.status === 'archived' ? ' class="shut"' : ''} style="--c:${(lines[it.slug] || { c: '#fff' }).c}"><h3>${name(it)}</h3><p>${esc(it.question)}</p><p class="meta"><span>${it.status === 'archived' ? 'Line closed' : 'In service'}${it.version ? ` ${esc(it.version)}` : ''}</span>${it.links.slice(1).map(l => `<a${linkAttrs(l.href)} aria-label="${esc(it.name)}: ${esc(l.label)}">${esc(l.label)}</a>`).join('')}</p></li>`).join('\n      ')}
    </ul></div>
</section>`;

  /* ---------- products: vending machine ---------- */

  const pack = {
    kolom: '<path d="M14 26 24 12H116L106 26Z" fill="#b9e600"/><path d="M106 26 116 12V150L106 164Z" fill="#7ba300"/><rect x="14" y="26" width="92" height="138" fill="#d4ff1f"/><g fill="#10210a"><rect x="22" y="70" width="22" height="70" rx="3"/><rect x="49" y="70" width="22" height="33" rx="3"/><rect x="49" y="107" width="22" height="33" rx="3"/><rect x="76" y="70" width="22" height="70" rx="3"/></g><text x="60" y="54" font-size="25" fill="#10210a">Kolom</text><text x="60" y="156" font-size="9.5" fill="#10210a">Contains: columns</text>',
    aiCRO: '<path d="M18 32V148C18 158 102 158 102 148V32Z" fill="#ff5a1f"/><path d="M18 32V148C18 152 30 155 42 156V36Z" fill="#c73a08"/><ellipse cx="60" cy="32" rx="42" ry="11" fill="#e9e9ee"/><ellipse cx="60" cy="32" rx="34" ry="7.5" fill="#bfc0ca"/><path d="M18 66C30 74 90 74 102 66V126C90 134 30 134 18 126Z" fill="#fff4de"/><text x="60" y="98" font-size="24" fill="#c73a08">aiCRO</text><text x="60" y="114" font-size="7.6" fill="#3b1503">Right customer first</text>',
    terminalHelper: '<path d="M10 58 16 52 22 58 28 52 34 58 40 52 46 58 52 52 58 58 64 52 70 58 76 52 82 58 88 52 94 58 100 52 110 58V150L104 156 98 150 92 156 86 150 80 156 74 150 68 156 62 150 56 156 50 150 44 156 38 150 32 156 26 150 20 156 10 150Z" fill="#1c1740"/><rect x="10" y="76" width="100" height="54" fill="#3a2fd0"/><text x="60" y="100" font-size="15" fill="#fff">terminal</text><text x="60" y="119" font-size="17" fill="#7dffb0">Helper</text>',
    nonprofitEventPlanner: '<path d="M78 40 84 8 100 4" stroke="#fff" stroke-width="6" fill="none"/><path d="M78 40 84 8 100 4" stroke="#ff4d8d" stroke-width="6" stroke-dasharray="6 7" fill="none"/><path d="M20 40H92L104 30H32Z" fill="#8fe3ff"/><path d="M92 40 104 30V152L92 162Z" fill="#1787b8"/><rect x="20" y="40" width="72" height="122" fill="#2db7ee"/><circle cx="56" cy="88" r="25" fill="#ffe14a"/><g fill="#10335c"><rect x="37" y="78" width="38" height="20" rx="4"/><circle cx="46" cy="101" r="4.5"/><circle cx="66" cy="101" r="4.5"/></g><g fill="#fff"><rect x="41" y="82" width="8" height="7"/><rect x="52" y="82" width="8" height="7"/><rect x="63" y="82" width="8" height="7"/></g><text x="56" y="134" font-size="13" fill="#fff">Youth trip</text><text x="56" y="150" font-size="10" fill="#fff">Rooms + rides</text>',
    customCMS: '<rect x="14" y="40" width="22" height="122" fill="#7a2cf0"/><rect x="38" y="24" width="26" height="138" fill="#ffb61e"/><rect x="66" y="52" width="18" height="110" fill="#e4356b"/><rect x="86" y="34" width="22" height="128" fill="#0fae7a"/><g fill="#fff" opacity=".85"><rect x="14" y="52" width="22" height="5"/><rect x="66" y="64" width="18" height="4"/><rect x="86" y="146" width="22" height="5"/></g><text transform="translate(55.500 94) rotate(-90)" font-size="17" fill="#3b1503">customCMS</text>',
    rsswiki: '<path d="M24 14H88L100 22V34H24Z" fill="#0a6a5b"/><path d="M14 52 24 30H88L92 52Z" fill="#0f7f6d"/><path d="M92 52 88 30 100 30 106 46V154L92 164Z" fill="#002b25"/><rect x="14" y="52" width="78" height="112" fill="#00463c"/><rect x="20" y="86" width="66" height="54" rx="5" fill="#e6f5c8"/><g fill="none" stroke="#00463c" stroke-width="3" stroke-linecap="round"><path d="M26 97H36C46 97 46 113 55 113"/><path d="M26 113H55"/><path d="M26 129H36C46 129 46 113 55 113"/></g><rect x="56" y="94" width="24" height="38" rx="3" fill="#00463c"/><g fill="#e6f5c8"><rect x="60" y="100" width="16" height="5"/><rect x="60" y="109" width="16" height="3"/><rect x="60" y="115" width="16" height="3"/><rect x="60" y="121" width="10" height="3"/></g><text x="53" y="76" font-size="18" fill="#e6f5c8">rssWiki</text><text x="53" y="155" font-size="9.5" fill="#e6f5c8">Made from feeds</text>',
  };
  const code = i => 'ABC'[Math.floor(i / 3)] + (i % 3 + 1);
  const products = g => `${open(g, 'shop')}
  <div class="w"><header>${title(g)}<p>${esc(g.line)}</p></header>
  <div class="vend">
    <div class="machine"><div class="glass">${live(g).map((it, i) => `<a class="slot" href="#${it.slug}" data-pick="${it.slug}"><svg viewBox="0 0 120 170" aria-hidden="true">${pack[it.slug] || `<rect x="16" y="30" width="88" height="132" rx="8" fill="#fff"/><text x="60" y="100" font-size="13" fill="#111">${esc(it.name)}</text>`}</svg><b>${code(i)}</b><span class="vh">${esc(it.name)}</span></a>`).join('')}<span class="slot out" aria-hidden="true"><b>${code(live(g).length)}</b><i>Next<br>weekend</i></span></div>
      <div class="side" aria-hidden="true"><output id="lcd">A1</output><div class="keys">${live(g).map((it, i) => `<i data-pick="${it.slug}">${code(i)}</i>`).join('')}</div><i class="coin"></i></div>
      <div class="tray" aria-hidden="true"><svg id="dropped" viewBox="0 0 120 170"></svg><span>Push</span></div></div>
    <div class="tags">${live(g).map((it, i) => `<article class="tag${i ? '' : ' on'}" id="${it.slug}"><b>${code(i)}</b><h3>${name(it)}</h3><p>${esc(it.question)}</p><p class="more">${esc(it.body)}</p>${meta(it)}<a class="go"${linkAttrs(it.primary.href)}>${esc(it.primary.label)}</a></article>`).join('\n    ')}</div>
  </div></div>
</section>`;

  /* ---------- rewrites: campfires ---------- */

  const camp = g => {
    const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'rewrites', 'data.json'), 'utf8'));
    const m = D.rows.find(r => r.group.startsWith('Each route alone') && r.key === 'room_show').median;
    const apps = [...D.apps].sort((a, b) => m[a.id] - m[b.id]);
    return `${open(g, 'camp')}
  <div class="w"><header>${title(g)}<p>${esc(g.line)}</p></header></div>
  <figure><canvas id="fires" aria-hidden="true"></canvas>
    <ol class="w">${apps.map(a => `<li data-v="${Math.round(m[a.id])}" data-own="${a.rewrite ? 1 : 0}"${a.rewrite ? ' class="own"' : ''}><b>${esc(a.name.replace(/([a-z])([A-Z])/g, '$1\u200b$2'))}</b><span>${Math.round(m[a.id]).toLocaleString('en-US')}</span></li>`).join('')}</ol>
    <figcaption class="w">Six versions of Basecamp’s Campfire. Each fire is as tall as that version is fast: room pages served a second, on one harness. Orange fires are the rewrites here, blue ones are Basecamp’s own.</figcaption></figure>
  <div class="w chat">${live(g).map(it => `<article id="${it.slug}"><i aria-hidden="true">${esc(it.name.replace('the', '')[0].toUpperCase())}</i><div>${text(it, it.question)}</div></article>`).join('\n    ')}
    ${g.page ? `<a class="go"${linkAttrs(g.page.href)}>${esc(g.page.label)}</a>` : ''}</div>
</section>`;
  };

  /* ---------- field reports: bend ---------- */

  const bend = g => `${open(g, 'bend')}
  <canvas id="stripes" aria-hidden="true"></canvas>
  <div class="w"><header><p class="word" aria-hidden="true">${[...'Bend'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</p>${title(g)}<p>${esc(g.line)}</p></header>
  <ol>${live(g).map(it => `<li id="${it.slug}">${it.facts.length ? `<strong>${esc(it.facts.at(-1)[0])}<small>${esc(it.facts.at(-1)[1])}</small></strong>` : ''}<h3>${name(it)}</h3><p>${esc(it.question)}</p>${meta(it)}</li>`).join('\n  ')}</ol></div>
</section>`;

  /* ---------- design studies: stage and gallery ---------- */

  const dial = () => {
    let t = '';
    for (let h = 0; h < 48; h++) { const a = h * 7.5 * Math.PI / 180, k = h % 12 ? (h % 2 ? 122 : 116) : 106; t += `<path d="M${r1(150 + Math.sin(a) * 128)} ${r1(150 - Math.cos(a) * 128)}L${r1(150 + Math.sin(a) * k)} ${r1(150 - Math.cos(a) * k)}"/>`; }
    const arc = (h1, h2, r, c) => { const p = h => { const a = (h - 12) * 15 * Math.PI / 180; return `${r1(150 + Math.sin(a) * r)} ${r1(150 - Math.cos(a) * r)}`; }; return `<path d="M${p(h1)}A${r} ${r} 0 0 1 ${p(h2)}" stroke="${c}" stroke-width="9" stroke-linecap="round"/>`; };
    return `<svg viewBox="0 0 300 300" role="img" aria-label="A 24-hour dial showing the time now, noon at the top"><circle cx="150" cy="150" r="140" fill="#fbf8f1"/><path d="M10 150A140 140 0 0 0 290 150Z" fill="#1b2140"/><g stroke="#8d8676" stroke-width="2" fill="none">${t}</g><g fill="none">${arc(9, 10, 90, '#e4572e')}${arc(10.4, 11.2, 90, '#2f6fde')}${arc(14, 15, 90, '#1f9d6b')}</g><g font-size="17" text-anchor="middle"><text x="150" y="66" fill="#1c1a16">12</text><text x="150" y="246" fill="#fff">24</text></g><g id="hand" style="transform-origin:150px 150px"><path d="M150 168V40" stroke="#c0162c" stroke-width="5" stroke-linecap="round"/><circle cx="150" cy="150" r="9" fill="#c0162c"/></g></svg>`;
  };
  const tiles = () => {
    const r = rng(11), c = ['#e4572e', '#2f6fde', '#f2b705', '#1f9d6b', '#1c1a16', '#d64a8b'];
    let s = '';
    for (let i = 0; i < 25; i++) {
      const x = i % 5 * 60, y = Math.floor(i / 5) * 60, a = c[Math.floor(r() * 6)], b = c[Math.floor(r() * 6)], k = i % 6;
      s += `<g transform="translate(${x + 4} ${y + 4})"><rect width="52" height="52" rx="8" fill="#fff"/>` + [`<circle cx="26" cy="26" r="15" fill="${a}"/>`, `<rect x="9" y="17" width="34" height="18" rx="9" fill="${a}"/><circle cx="34" cy="26" r="7" fill="#fff"/>`, `<path d="M11 41V27M21 41V13M31 41V21M41 41V31" stroke="${a}" stroke-width="7"/>`, `<rect x="9" y="9" width="15" height="34" fill="${a}"/><rect x="28" y="9" width="15" height="15" fill="${b === a ? '#ccc' : b}"/><rect x="28" y="28" width="15" height="15" fill="#ddd"/>`, `<path d="M9 36Q18 8 27 28T43 14" stroke="${a}" stroke-width="5" fill="none"/>`, `<path d="M10 16H42M10 26H34M10 36H38" stroke="${a}" stroke-width="6"/>`][k] + '</g>';
    }
    return `<svg viewBox="0 0 300 300" aria-hidden="true">${s}</svg>`;
  };
  const scrub = (imgs, alt) => `<div class="scrub">${imgs.map((s, i) => `<img src="${s}" alt="${i ? '' : esc(alt)}" loading="lazy">`).join('')}</div>`;
  const art = {
    omegaClass: () => scrub(['asado', 'closed', 'open-station'].map(n => `3d/omegaClassGrills/assets/${n}.webp`), 'omegaClass with its roofs open and its fire lit'),
    folio: () => scrub(['open', 'packed', 'deck'].map(n => `3d/folio/renders/${n}.webp`), 'FOLIO open on a desk, three screens in a row'),
    overlook: () => '<img src="previews/featured/overlook.webp" alt="Overlook’s columns, with three decisions waiting" loading="lazy" width="1200" height="750">',
    wijzer: dial, uiExplorer: tiles,
  };
  const studies = g => {
    const lead = live(g).find(i => i.slug === 'stowork'), rest = live(g).filter(i => i !== lead);
    const order = ['omegaClass', 'folio', 'wijzer', 'overlook', 'uiExplorer'], at = i => (order.indexOf(i.slug) + 1 || 99);
    rest.sort((a, b) => at(a) - at(b));
    return `${open(g, 'studio')}
  <header class="w">${title(g)}<p>${esc(g.line)}</p></header>
  ${lead ? `<div class="run" id="${lead.slug}"><div class="stage"><img src="3d/portable-office/renders/stage-5.webp" alt="STOWORK open on a hotel desk, three screens up" width="1600" height="800" loading="lazy"><canvas aria-hidden="true"></canvas><p class="step" aria-hidden="true"><b></b><span></span></p><div class="say">${text(lead, lead.question)}</div></div></div>` : ''}
  <div class="gallery"><div class="w">${rest.map(it => `<article class="a-${it.slug}" id="${it.slug}">${art[it.slug] ? art[it.slug]() : preview(it)}<div>${text(it, it.question)}</div></article>`).join('\n  ')}</div></div>
</section>`;
  };

  /* ---------- a group with no world yet ---------- */

  const plain = g => `${open(g, 'plain')}<div class="w"><header>${title(g)}<p>${esc(g.line)}</p></header><ul>${g.items.map(it => `<li id="${it.slug}">${preview(it)}${text(it)}</li>`).join('')}</ul></div></section>`;

  /* ---------- the doors at the top ---------- */

  const flameRow = (x, w, h, c) => `<path d="M${x} 400C${x - w * .2} ${400 - h * .5} ${x + w * .3} ${400 - h * .55} ${x + w * .45} ${400 - h}C${x + w * .75} ${400 - h * .6} ${x + w * 1.2} ${400 - h * .5} ${x + w} 400Z" fill="${c}"/>`;
  const door = {
    foundations: `<rect width="200" height="400" fill="#f3b64f"/>${['#6b3f22', '#b5532a', '#2f4a52', '#1f2d3a', '#140e16'].map((c, i) => `<path d="M0 ${130 + i * 58}Q50 ${108 + i * 60} 100 ${134 + i * 56}T200 ${126 + i * 60}V400H0Z" fill="${c}"/>`).join('')}<path d="M100 60V340" stroke="#fff2d6" stroke-width="7"/><path d="M88 336H112L100 366Z" fill="#fff2d6"/>`,
    frameworks: '<rect width="200" height="400" fill="#f7f5ef"/><rect width="124" height="150" fill="#d9281e"/><rect x="124" y="236" width="76" height="164" fill="#123f9c"/><rect y="300" width="60" height="100" fill="#f5c400"/><path d="M124 0V400M0 150H200M124 236H200M0 300H124M60 300V400" stroke="#111" stroke-width="11"/>',
    'agent-tools': '<rect width="200" height="400" fill="#0c1a33"/><g fill="none" stroke-width="13"><path d="M30 0V150L90 210V400" stroke="#ffd23f"/><path d="M80 0V110L140 170V400" stroke="#3ce6a8"/><path d="M-10 190 40 240V400" stroke="#ff7d9c"/></g><g fill="#0c1a33" stroke="#fff" stroke-width="6"><circle cx="30" cy="80" r="11"/><circle cx="140" cy="250" r="11"/><circle cx="90" cy="300" r="11"/><circle cx="80" cy="50" r="11"/></g>',
    products: `<rect width="200" height="400" fill="#ff5f9e"/>${[['kolom', 6, 14], ['aiCRO', 100, 14], ['nonprofitEventPlanner', 6, 146], ['customCMS', 100, 146], ['terminalHelper', 6, 262]].map(([k, x, y]) => `<g transform="translate(${x} ${y}) scale(.78)" font-family="Bagel Fat One" text-anchor="middle">${pack[k]}</g>`).join('')}<path d="M0 144H200M0 276H200" stroke="#a81250" stroke-width="7"/>`,
    rewrites: `<rect width="200" height="400" fill="#0b0b1e"/>${flameRow(4, 74, 130, '#2f7dff')}${flameRow(18, 44, 76, '#a6d4ff')}${flameRow(70, 124, 330, '#ff5a00')}${flameRow(92, 82, 230, '#ffae00')}${flameRow(110, 46, 130, '#fff3b0')}<g fill="#fff"><rect x="24" y="40" width="5" height="5"/><rect x="60" y="100" width="5" height="5"/><rect x="170" y="30" width="5" height="5"/><rect x="28" y="170" width="5" height="5"/></g>`,
    'field-reports': `<rect width="200" height="400" fill="#fff"/><g fill="none" stroke="#000" stroke-width="9">${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 18 - 6} 0C${i * 18 - 6} 90 ${i * 18 + 56 - i * 5} 130 ${i * 18 + 30 - i * 4} 200S${i * 18 - 46 + i * 3} 310 ${i * 18 - 6} 400"/>`).join('')}</g>`,
    'design-studies': '<image href="3d/portable-office/renders/stage-5.webp" x="-300" width="800" height="400" preserveAspectRatio="xMidYMid slice"/>',
  };
  const doors = groups.map(g => `<a class="door d-${g.slug}" href="#${g.slug}"><svg viewBox="0 0 200 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${door[g.slug] || `<rect width="200" height="400" fill="${g.accent}"/>`}</svg><span>${esc(g.door || g.nav || g.title)}</span></a>`).join('\n    ');

  const worlds = { foundations, frameworks, 'agent-tools': metro, products, rewrites: camp, 'field-reports': bend, 'design-studies': studies };
  return { doors, sections: groups.map(g => (worlds[g.slug] || plain)(g)).join('\n\n') };
}
