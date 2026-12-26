// The seven worlds of the front page. Each group under groups/ is drawn in a setting of its own:
//
//   foundations     a cut through the ground, one stratum per project, with a drill that follows the scroll
//   frameworks      a De Stijl composition, one panel per project, that can be recomposed
//   agent-tools     a night metro map and its departures board, one line per project
//   products        a vending machine
//   rewrites        six pixel campfires as tall as each version is fast (numbers from rewrites/data.json)
//   field-reports   stripes that bend
//   design-studies  a live 3D stage, a day on the coast, a gallery, and 960 messages settling
//
// build.mjs passes each group in. A project with no drawing here still appears, using its preview image; a new group
// falls back to plain(). The drawings and their motion
// are in drawings.mjs. Styles are in site/index.css and site/life.css, behaviour in site/index.js and site/life.js. No dependencies.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { badge, bent, calm, day, fossil, metroExtra, pack, panel, rubble, tiles } from './drawings.mjs';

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
  const foundations = g => `${open(g, 'strata')}
  <div class="sky"><div class="w">${title(g)}<p>${esc(g.line)}</p></div>
    <svg class="town" viewBox="0 0 1440 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#3d2413">${[[90, 54, 70], [150, 84, 46], [214, 38, 90], [560, 64, 60], [626, 104, 44], [676, 48, 84], [980, 92, 50], [1036, 58, 96], [1140, 118, 40], [1186, 44, 76]].map(([x, h, w]) => `<rect x="${x}" y="${150 - h}" width="${w}" height="${h}"/>`).join('')}</g><g fill="#ffd98a">${[[102, 108], [126, 108], [162, 80], [162, 104], [576, 98], [600, 98], [638, 60], [638, 86], [992, 70], [992, 96], [1050, 104], [1080, 104], [1150, 46], [1150, 74], [1200, 118]].map(([x, y]) => `<rect x="${x}" y="${y}" width="11" height="13"/>`).join('')}</g></svg></div>
  <div class="ground"><i class="shaft" aria-hidden="true"><b></b></i><i class="lamp" aria-hidden="true"></i>
  ${live(g).map((it, i) => {
    const f = fossil[it.slug];
    return `<article class="layer l${i % 5}" id="${it.slug}">${edge(i * 7 + 3)}<div class="w"><div class="say">${text(it, it.question)}</div>${f ? `<svg class="fossil f-${it.slug}" ${f[1]} viewBox="0 0 400 300" role="img" aria-label="${esc(it.name)}: ${f[0]}">${f[2]}</svg>` : preview(it)}</div></article>`;
  }).join('\n  ')}</div>
</section>`;

  /* ---------- frameworks: De Stijl ---------- */

  const frameworks = g => `${open(g, 'stijl')}
  <div class="house">
    <header class="p t">${title(g)}<p>${esc(g.line)}</p></header>
    ${live(g).map(it => { const p = panel[it.slug]; return `<article class="p ${p ? p[0] : 'n'}" id="${it.slug}">${p ? p[1].replace('<svg ', '<svg aria-hidden="true" ') : preview(it)}<div>${text(it)}</div></article>`; }).join('\n    ')}
    <i class="p x" aria-hidden="true"></i><i class="p y" aria-hidden="true"></i>
    <button type="button" class="p z" id="recompose"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M3 3H22V16H3ZM26 3H37V16H26ZM3 20H12V37H3ZM16 20H37V37H16Z"/></svg>Recompose</button>
  </div>
  ${gone(g).length ? `<div class="w rubble"><p>Demolished, foundations reused</p>${rubble}${gone(g).map(it => `<div id="${it.slug}"><h3>${name(it)}</h3><p>${esc(it.line)}</p>${meta(it)}</div>`).join('')}</div>` : ''}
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
        <circle class="end" cx="${l.end[0]}" cy="${l.end[1]}" r="17"/>${l.shut ? `<path class="no" d="M${l.end[0] - 8} ${l.end[1] - 8}l16 16m0-16l-16 16"/>` : it.slug === 'baton' ? '' : `<g class="train"><rect x="-34" y="-9" width="68" height="18" rx="6"/><path d="M-24 -3h12m6 0h12m6 0h12"/><animateMotion dur="${l.end[0] / 105}s" repeatCount="indefinite" rotate="auto" keyPoints="0;1;1;0;0" keyTimes="0;.42;.5;.92;1" calcMode="spline" keySplines=".4 0 .4 1;0 0 1 1;.4 0 .4 1;0 0 1 1"><mpath href="#ln-${it.slug}"/></animateMotion></g>`}
        ${metroExtra[it.slug] || ''}<text class="big" x="${l.end[0] - 14}" y="${l.end[1] - 32}" text-anchor="end">${esc(it.name)}</text></g>`;
      }).join('\n      ')}
    </svg></div>
    <ul class="board">
      ${[...live(g), ...gone(g)].map(it => `<li id="${it.slug}"${it.status === 'archived' ? ' class="shut"' : ''} style="--c:${(lines[it.slug] || { c: '#fff' }).c}"><h3>${name(it)}</h3><p>${esc(it.question)}</p><p class="meta"><span>${it.status === 'archived' ? 'Line closed' : 'In service'}${it.version ? ` ${esc(it.version)}` : ''}</span>${it.links.slice(1).map(l => `<a${linkAttrs(l.href)} aria-label="${esc(it.name)}: ${esc(l.label)}">${esc(l.label)}</a>`).join('')}</p></li>`).join('\n      ')}
    </ul></div>
</section>`;

  /* ---------- products: vending machine ---------- */

  const code = i => 'ABC'[Math.floor(i / 3)] + (i % 3 + 1);
  /* the product in use: one picture for each move, from build/shots.mjs. Kolom's moves play in its own demo instead. */
  const use = it => !it.moves ? '' : `<div class="use"><div class="screen">${it.slug === 'kolom' ? '<img class="on" src="previews/products/kolom-1.webp" alt="A Mac with a rail of app icons and three windows sharing a column" width="1360" height="850" loading="lazy"><div class="live" data-src="previews/kolom/index.html"></div>' : it.moves.map(([, say], n) => `<img${n ? '' : ' class="on"'} src="previews/products/${it.slug}-${n + 1}.webp" alt="${esc(say)}" width="1360" height="850" loading="lazy">`).join('')}</div>
      <div class="moves" role="group" aria-label="${esc(it.name)} in use">${it.moves.map(([label], n) => `<button type="button" aria-pressed="${!n}">${esc(label)}</button>`).join('')}</div><ol class="told">${it.moves.map(([, say], n) => `<li${n ? '' : ' class="on"'}>${esc(say)}</li>`).join('')}</ol></div>`;
  const products = g => `${open(g, 'shop')}
  <div class="w"><header>${title(g)}<p>${esc(g.line)}</p></header>
  <div class="vend">
    <div class="machine" data-live><div class="glass">${live(g).map((it, i) => `<a class="slot" href="#${it.slug}" data-pick="${it.slug}"><svg viewBox="0 0 120 170" aria-hidden="true">${pack[it.slug] || `<rect x="16" y="30" width="88" height="132" rx="8" fill="#fff"/><text x="60" y="100" font-size="13" fill="#111">${esc(it.name)}</text>`}</svg><b>${code(i)}</b><span class="vh">${esc(it.name)}</span></a>`).join('')}<span class="slot out${live(g).length % 3 ? '' : ' wide'}" aria-hidden="true"><b>${code(live(g).length)}</b><i>Next <br>weekend</i></span></div>
      <div class="side" aria-hidden="true"><output id="lcd">A1</output><div class="keys">${live(g).map((it, i) => `<i data-pick="${it.slug}">${code(i)}</i>`).join('')}</div></div>
      <div class="tray" aria-hidden="true"><svg id="dropped" viewBox="0 0 120 170"></svg><span>Push</span></div></div>
    <div class="tags">${live(g).map((it, i) => `<article class="tag${i ? '' : ' on'}" id="${it.slug}"><header><b>${code(i)}</b><h3>${name(it)}</h3></header>${use(it)}<p>${esc(it.question)}</p>${it.note ? `<p class="note">${esc(it.note)}</p>` : `<p class="note">${esc(it.body)}</p>`}<div class="buy"><a class="go"${linkAttrs((it.go || it.primary).href)}>${esc((it.go || it.primary).label)}</a>${meta(it.go ? { ...it, links: [null, ...it.links] } : it)}</div></article>`).join('\n    ')}</div>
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
  <div class="w chat">${live(g).map(it => `<article id="${it.slug}">${badge[it.slug] || '<i></i>'}<div>${text(it, it.question)}</div></article>`).join('\n    ')}
    ${g.page ? `<a class="go"${linkAttrs(g.page.href)}>${esc(g.page.label)}</a>` : ''}</div>
</section>`;
  };

  /* ---------- field reports: bend ---------- */

  const bend = g => `${open(g, 'bend')}
  <canvas id="stripes" aria-hidden="true"></canvas>
  <div class="w"><header><p class="word" aria-hidden="true">${[...'Bend'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</p>${title(g)}<p>${esc(g.line)}</p></header>
  <ol>${live(g).map(it => `<li id="${it.slug}">${bent[it.slug] || ''}${it.facts.length ? `<strong>${esc(it.facts.at(-1)[0])}<small>${esc(it.facts.at(-1)[1])}</small></strong>` : ''}<h3>${name(it)}</h3><p>${esc(it.question)}</p>${meta(it)}</li>`).join('\n  ')}</ol></div>
</section>`;

  /* ---------- design studies: stage and gallery ---------- */

  const scrub = (imgs, alt) => `<div class="scrub" data-live>${imgs.map((s, i) => `<img src="${s}" alt="${i ? '' : esc(alt)}" loading="lazy">`).join('')}</div>`;
  const art = {
    omegaClass: () => scrub(['closed', 'open-station', 'asado'].map(n => `3d/omegaClassGrills/assets/${n}.webp`), 'omegaClass closed; its roofs lift and its fire is lit'),
    folio: () => `<div class="scrub leaves" data-live>${[0, 1, 2].map(k => `<div style="--k:${k}">${['packed', 'open', 'split', 'deck'].map((n, i) => `<img src="3d/folio/renders/${n}.webp" alt="${i || k ? '' : 'FOLIO packed into a stack, then open as three screens'}" loading="lazy">`).join('')}</div>`).join('')}</div>`,
    'long-ebb': () => `<div class="twice" data-live><img src="rpg/001-the-long-ebb/renders/lineup.webp" width="1600" height="800" alt="Five heroes on a stone quay at sunset, changing from 3D models to an inked 2D drawing of the same moment" loading="lazy"><img src="rpg/001-the-long-ebb/renders/lineup-ink.webp" width="1600" height="800" alt="" loading="lazy"><i></i></div>`,
    uiExplorer: () => tiles(rng),
    rpg: () => {
      /* the game's own answers at a trust of 10, as worked out by rpg/002-you-are-only-you/page.js */
      const lead = 'I’m the one leading here', had = 'I already have my orders', SAY = ['No.', 'I’ll try.', 'Yes.'];
      const calls = [['Attack', [1, lead], [1, had], [2, 'I trust you']], ['Hold here', [1, lead], [1, had], [1, 'Standing still gets us killed']], ['Protect me', [0, lead], [0, had], [1, 'The lead is against it']], ['Fall back', [0, lead], [0, had], [0, 'I’m not running from this']]];
      return `<div class="yell"><div class="eyes"><img src="rpg/i/eyes.jpg" width="1280" height="592" alt="The hero’s eyes between two slashes of blue" loading="lazy"><p class="cry" aria-hidden="true">Attack!</p></div>
    <ul class="squad">${['Lead', 'Medic', 'Archer'].map((n, i) => { const [a, why] = calls[0][i + 1]; return `<li data-a="${a}"><p><b>${SAY[a]}</b> <span>${why}.</span></p><img src="rpg/002-you-are-only-you/i/${n.toLowerCase()}.png" width="320" height="320" alt="" loading="lazy"><strong>${n}</strong></li>`; }).join('')}</ul>
    <div class="calls" role="group" aria-label="Shout an order to your team">${calls.map(([c, ...a], i) => `<button type="button" aria-pressed="${!i}" data-says="${esc(JSON.stringify(a))}">${c}</button>`).join('')}</div></div>`;
    },
  };
  const studies = g => {
    const pull = slug => live(g).find(i => i.slug === slug), lead = pull('stowork'), coast = pull('wijzer'), hush = pull('overlook'), rest = live(g).filter(i => ![lead, coast, hush].includes(i));
    const order = ['rpg', 'long-ebb', 'omegaClass', 'folio', 'uiExplorer'], at = i => (order.indexOf(i.slug) + 1 || 99);
    rest.sort((a, b) => at(a) - at(b));
    return `${open(g, 'studio')}
  <header class="w">${title(g)}<p>${esc(g.line)}</p></header>
  ${lead ? `<div class="run" id="${lead.slug}"><div class="stage"><img src="3d/portable-office/renders/stage-5.webp" alt="STOWORK open on a hotel desk, three screens up" width="1600" height="800" loading="lazy"><canvas aria-hidden="true"></canvas><p class="step" aria-hidden="true"><b></b><span></span></p><div class="say">${text(lead, lead.question)}</div></div></div>` : ''}
  ${coast ? `<div class="coast" id="${coast.slug}">${day(text(coast, coast.question))}</div>` : ''}
  <div class="gallery"><div class="w">${rest.map(it => `<article class="a-${it.slug}" id="${it.slug}">${art[it.slug] ? art[it.slug]() : preview(it)}<div>${text(it, it.question)}</div></article>`).join('\n  ')}</div></div>
  ${hush ? `<div class="calm" id="${hush.slug}">${calm(text(hush, hush.question))}</div>` : ''}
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
    products: `<rect width="200" height="400" fill="#ff5f9e"/>${[['kolom', 6, 14], ['aiCRO', 100, 14], ['nonprofitEventPlanner', 6, 146], ['customCMS', 100, 146], ['terminalHelper', 6, 262], ['rssWiki', 100, 268]].map(([k, x, y]) => `<g transform="translate(${x} ${y}) scale(.78)" font-family="Bagel Fat One" text-anchor="middle">${pack[k]}</g>`).join('')}<path d="M0 144H200M0 276H200" stroke="#a81250" stroke-width="7"/>`,
    rewrites: `<rect width="200" height="400" fill="#0b0b1e"/>${flameRow(4, 74, 130, '#2f7dff')}${flameRow(18, 44, 76, '#a6d4ff')}${flameRow(70, 124, 330, '#ff5a00')}${flameRow(92, 82, 230, '#ffae00')}${flameRow(110, 46, 130, '#fff3b0')}<g fill="#fff"><rect x="24" y="40" width="5" height="5"/><rect x="60" y="100" width="5" height="5"/><rect x="170" y="30" width="5" height="5"/><rect x="28" y="170" width="5" height="5"/></g>`,
    'field-reports': `<rect width="200" height="400" fill="#fff"/><g fill="none" stroke="#000" stroke-width="9">${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 18 - 6} 0C${i * 18 - 6} 90 ${i * 18 + 56 - i * 5} 130 ${i * 18 + 30 - i * 4} 200S${i * 18 - 46 + i * 3} 310 ${i * 18 - 6} 400"/>`).join('')}</g>`,
    'design-studies': '<image href="3d/portable-office/renders/stage-5.webp" x="-300" width="800" height="400" preserveAspectRatio="xMidYMid slice"/>',
  };
  const doors = groups.map(g => `<a class="door d-${g.slug}" href="#${g.slug}"><svg${g.slug === 'products' ? ' data-live' : ''} viewBox="0 0 200 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${door[g.slug] || `<rect width="200" height="400" fill="${g.accent}"/>`}</svg><span>${esc(g.door || g.nav || g.title)}</span></a>`).join('\n    ');

  const worlds = { foundations, frameworks, 'agent-tools': metro, products, rewrites: camp, 'field-reports': bend, 'design-studies': studies };
  return { doors, sections: groups.map(g => (worlds[g.slug] || plain)(g)).join('\n\n') };
}
