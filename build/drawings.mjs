// The moving drawings of the front page, one idea per project. worlds.mjs places them, site/life.css moves the ones
// that loop or step, and site/life.js runs the rest. Each one reads as a still picture with no script or motion.
//
//   data-live            motion pauses while the drawing is off screen
//   data-beats="3"       life.js counts data-s 0, 1, 2 and round again, every data-ms; life.css draws each state

const r1 = n => Math.round(n * 10) / 10;
const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const beats = (n, ms, from = 0) => `data-live data-beats="${n}" data-ms="${ms}" data-s="${from}"`;

/* ---------- foundations ---------- */

/* streng: the sea is npm, and the dike holds */
const SEA = ['tslib minimatch ms', 'semver ansi-regex qs', '@babel/runtime uuid', 'inherits glob debug', 'webpack rimraf once', 'lru-cache yallist ip', 'postcss is-number', 'chalk react-is acorn', 'picomatch bytes etag', 'eslint-scope vary ws'];
const dike = () => {
  let q = 11; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
  return `<svg width="232" height="300"><path class="swell" d="M-60 96q15 -14 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0V300H-60Z" fill="#17439c"/><g class="names">${SEA.map((t, i) => `<text x="${-8 - i % 3 * 12}" y="${122 + i * 19}" opacity="${r1(1 - i * .07)}">${t} ${SEA[(i + 3) % 10]}</text>`).join('')}</g></svg><path d="M196 300L214 84H240L262 300Z" fill="#ffc918"/><path d="M262 292H400V300H262Z" fill="#ffc918"/><path d="M300 292V262L322 244L344 262V292Z" fill="#fff"/><path d="M294 264L322 240L350 264" fill="none" stroke="#e0452b" stroke-width="7"/><path d="M317 292V274H328V292Z" fill="#17439c"/><path d="M220 84L223 48H231L234 84Z" fill="#fff"/><g class="sails" fill="#ffc918" stroke="#fff" stroke-width="2.500"><path d="M227 46V8H238V38ZM229 48H267V59H237ZM227 50V88H216V58ZM225 48H187V37H217Z"/></g>
  ${['lodash-es', 'left-pad', 'express', 'zod'].map((t, i) => `<g class="wave" data-i="${i}">${[...t].map((c, k) => `<text style="--x:${r1(-10 - rnd() * 75)}px;--y:${r1(-50 - rnd() * 70)}px;--r:${r1(rnd() * 500 - 250)}deg" x="${r1(206 - (t.length - k) * 14)}" y="106">${c}</text>`).join('')}</g>`).join('')}`;
};
const shell = () => list(64, i => {
  const a = i * 0.33, r = 9 * Math.exp(0.0445 * i);
  return `<text font-size="${r1(10 + r * 0.62)}" transform="translate(${r1(200 + Math.cos(a) * r)} ${r1(156 + Math.sin(a) * r)}) rotate(${r1(a * 57.3 + 180)})" text-anchor="middle" dominant-baseline="central">(</text>`;
});
const tree = () => {
  let s = '', n = '', id = 0;
  const go = (x, y, a, l, d, up) => {
    const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l, me = id++;
    s += `<path data-n="${me}" data-up="${up}" d="M${r1(x)} ${r1(y)}Q${r1(x + Math.cos(a) * l * .3)} ${r1(y + l * .6)} ${r1(x2)} ${r1(y2)}" stroke-width="${d * 2.1}"/>`;
    n += `<circle data-n="${me}"${d === 1 ? ' data-leaf' : ''} cx="${r1(x2)}" cy="${r1(y2)}" r="${3 + d * 1.6}"/>`;
    if (d > 1) for (const t of d === 4 ? [-.72, 0, .72] : [-.42, .42]) go(x2, y2, Math.PI / 2 + (a - Math.PI / 2) * .8 + t, l * .84, d - 1, me);
  };
  go(200, 14, Math.PI / 2, 74, 4, -1);
  return `<g class="line">${s}</g><g class="fill">${n}</g>`;
};
const rowX = [34, 52, 26, 44, 36];
export const fossil = {
  regel: ['a wall of dated rows; deploying adds one, rolling back lights an older one', beats(3, 2100),
    list(5, i => `<g class="row r${i}"><g transform="translate(${rowX[i]} ${22 + i * 53})"><rect width="318" height="44" rx="5" class="stone"/><text x="16" y="28" class="mono">v${5 - i}  sha256 ${['c93b…', '7e0d…', 'a41c…', '5d20…', '18fe…'][i]}</text></g></g>`)
    + '<g class="glow"><rect width="318" height="44" rx="5" class="hot"/><text x="302" y="28" text-anchor="end" class="mono on">live</text></g>'
    + list(3, i => `<text class="mono on now n${i}" x="${rowX[i] + 16}" y="${50 + i * 53}">v${5 - i}  sha256 ${['c93b…', '7e0d…', 'a41c…'][i]}</text>`)],
  kern: ['an ammonite made of parentheses, growing without end', 'data-live data-run="shell"', `<g class="fill" font-family="Georgia,serif">${shell()}</g>`],
  eigen: ['a single crystal that splits one beam into three: app, desktop and API', 'data-live data-run="gem"',
    `<g fill="none" stroke-linecap="round"><path class="ray in" d="M-60 40L170 140" stroke="#fff" stroke-width="7"/>${['#7fd6cf', '#ffd36b', '#ff9d7a'].map((c, i) => `<path class="ray" style="--i:${i}" d="M200 150L326 ${70 + i * 80}" stroke="${c}" stroke-width="7"/>`).join('')}</g>`
    + ['app', 'desktop', 'API'].map((t, i) => `<text x="338" y="${77 + i * 80}" font-size="21" font-weight="700" fill="${['#a3ece2', '#ffd36b', '#ffb59a'][i]}">${t}</text>`).join('')
    + '<g class="gem"><path d="M190 14 268 92 242 246 190 288 138 246 112 92Z" fill="#7fd6cf"/><path d="M190 14 268 92 190 118Z" fill="#c9fbf3"/><path d="M190 14 112 92 190 118Z" fill="#a3ece2"/><path d="M268 92 242 246 190 118Z" fill="#4aa7a5"/><path d="M112 92 138 246 190 118Z" fill="#65c3bd"/><path d="M190 118 242 246 190 288Z" fill="#2f7f83"/><path d="M190 118 138 246 190 288Z" fill="#3c9396"/></g>'],
  taal: ['a root system shaped like a supervision tree; when a process dies, its parent grows it back', 'data-live data-run="tree"', tree()],
  streng: ['a dike with a windmill holding back a sea of npm package names, with a dry house behind it', `${beats(4, 2600)} data-dike`,
    dike()],
};

/* ---------- frameworks ---------- */

const head = (x, y, a, b) => `<rect x="${x}" y="${y}" width="58" height="58" fill="${a}"/><circle cx="${x + 29}" cy="${y + 23}" r="12" fill="${b}"/><path d="M${x + 8} ${y + 58}a21 19 0 0 1 42 0Z" fill="${b}"/>`;
const dots = (x, y, n) => list(n, i => `<circle cx="${x + i * 21}" cy="${y}" r="7"/>`);
const people = [['Ana Reyes', '#f5c400', '#111'], ['Tom Okoro', '#d9281e', '#f7f5ef'], ['Mia Lindqvist', '#123f9c', '#f5c400'], ['Raj Patel', '#111', '#f7f5ef']];
const shapes = '<rect class="s0" x="-15" y="-15" width="30" height="30"/><circle class="s1" r="17"/><path class="s2" d="M0 -18L19 15H-19Z"/>';
const staff = (y, w) => list(5, i => `<path d="M0 ${y + i * 14}H${w}"/>`);
const note = (x, y, c = 'currentColor') => `<ellipse cx="${x}" cy="${y}" rx="10" ry="7.5" transform="rotate(-20 ${x} ${y})" fill="${c}"/><path d="M${x + 9} ${y}V${y - 46}" stroke="${c}" stroke-width="3"/>`;
const play = (tune, label) => `<button type="button" class="play" data-tune="${tune}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3L21 12L6 21Z"/></svg></button>`;

export const panel = {
  samen: ['s', `<svg ${beats(4, 2200, 2)} class="mask" viewBox="0 0 560 400" preserveAspectRatio="xMidYMid meet">
    ${people.map(([n, a, b], i) => `<g transform="translate(24 ${16 + i * 94})"><path d="M0 76H512" stroke="#111" stroke-width="5"/><g class="who${i === 1 ? ' asked' : ''}"><g class="hid"><rect width="58" height="58" fill="#d9d6cd"/><g fill="#111">${dots(92, 30, i === 2 ? 11 : 8)}</g></g><g class="seen">${head(0, 0, a, b)}<text x="82" y="40" font-size="32" font-weight="700">${n}</text></g></g></g>`).join('')}
    <g class="key k1"><rect x="372" y="118" width="80" height="44" fill="#d9281e"/><text x="412" y="146" font-size="17" font-weight="700" fill="#fff" text-anchor="middle">Ask</text></g>
    <g class="key k2"><rect x="456" y="118" width="80" height="44" fill="#123f9c"/><text x="496" y="146" font-size="17" font-weight="700" fill="#fff" text-anchor="middle">Allow</text></g>
    <rect class="time" x="24" y="183" width="512" height="6" fill="#d9281e"/></svg>`],
  binnenkern: ['b', `<svg ${beats(3, 2300)} class="defs" viewBox="0 0 300 170"><g stroke="#fff" stroke-width="6" fill="none"><path d="M96 85H150M150 21V149M150 24H176M150 65H176M150 106H176M150 146H176"/></g><g class="pulse" stroke="#f5c400" stroke-width="6" fill="none">${[24, 65, 106, 146].map(y => `<path pathLength="100" d="M96 85H150V${y}H176"/>`).join('')}</g><rect x="24" y="49" width="72" height="72" fill="#f5c400"/><g fill="#111" transform="translate(60 85) scale(1.35)">${shapes}</g>${['Button', 'API', 'Help', 'Agent tool'].map((t, i) => `<g style="--i:${i}" transform="translate(190 ${24 + i * 41})"><g transform="scale(.62)" fill="#fff">${shapes}</g></g><text x="210" y="${30 + i * 41}" fill="#fff" font-size="17" font-weight="700">${t}</text>`).join('')}</svg>`],
  'binnenkern-erp': ['e', `<svg data-live class="stairs" viewBox="0 -42 560 192">${['Deal', 'Order', 'Delivery', 'Invoice', 'Paid'].map((t, i) => `<g style="--i:${i}"><rect x="${i * 112}" y="${112 - i * 22}" width="112" height="${60 + i * 22}" fill="${['#111', '#fff', '#123f9c', '#fff', '#d9281e'][i]}"/><text x="${i * 112 + 12}" y="${138 - i * 22}" font-size="20" font-weight="700" fill="${['#fff', '#111', '#fff', '#111', '#fff'][i]}">${t}</text></g>`).join('')}<g class="hop"><rect x="41" y="82" width="30" height="30" fill="#111"/></g></svg>`],
  tinker: ['k', `<svg ${beats(4, 1900, 2)} class="vault" viewBox="0 0 300 170"><rect x="10" y="30" width="280" height="56" fill="#111"/><g class="hid" fill="#fff">${list(7, i => `<circle style="--i:${i}" cx="${38 + i * 27}" cy="58" r="7"/>`)}</g><text class="val" x="28" y="66" font-size="21" font-weight="700" fill="#fff">ana@acme.test</text><g class="lock" fill="#d9281e">${[[234, 30], [262, 30], [234, 58], [262, 58]].map(([x, y], i) => `<rect style="--x:${[-46, 40, -30, 52][i]}px;--y:${[70, 88, 96, 62][i]}px;--r:${[-50, 70, 40, -80][i]}deg" x="${x}" y="${y}" width="28.500" height="28.500"/>`).join('')}</g><path class="hole" d="M262 48a7 7 0 0 1 4 12l3 13h-14l3-13a7 7 0 0 1 4-12Z" fill="#fff"/><circle class="one" cx="82" cy="132" r="26" fill="#123f9c"/><circle class="two" cx="218" cy="132" r="26" fill="#f5c400"/></svg>`],
  chord: ['c', `<svg data-run="knobs" viewBox="0 0 180 146"><g class="knobs">${list(40, i => `<g transform="translate(${r1(13 + i % 8 * 22)} ${12 + (i / 8 | 0) * 23})"><circle r="9"/><path d="M0 -2V-7.500"/></g>`)}</g><g class="key"><rect x="4" y="128" width="172" height="15" fill="#8f2f0c"/><rect class="cap" x="4" y="122" width="172" height="15" fill="#ff5a1f"/></g><g class="made"><rect x="22" y="14" width="136" height="92" rx="5" fill="#fff"/><path d="M22 28V19a5 5 0 0 1 5 -5H153a5 5 0 0 1 5 5V28Z" fill="#111"/><path d="M29 21h1M36 21h1M43 21h1" stroke="#c9cdcc" stroke-width="4" stroke-linecap="round"/><path d="M32 40h48" stroke="#111" stroke-width="6"/><path d="M32 56h70M32 70h84M32 84h58" stroke="#c9cdcc" stroke-width="5"/><rect x="122" y="36" width="26" height="10" rx="2" fill="#ff5a1f"/><path d="M130 56h18M130 70h18M130 84h18" stroke="#ff5a1f" stroke-width="5"/></g></svg>${play('chord', 'Press the key and play the chord')}`],
  fugue: ['f', `<svg ${beats(6, 1900)} class="servers" viewBox="0 0 560 150" preserveAspectRatio="xMinYMid">${[0, 1, 2].map(k => `<g class="server" data-k="${k}" transform="translate(0 ${k * 50})"><path class="lane" d="M66 12H906M66 25H906M66 38H906"/><rect x="26" y="10" width="34" height="30" rx="3"/><circle class="led" cx="51" cy="18" r="3"/><g class="plug"><path d="M-20 25H8" stroke-width="4"/><path d="M8 17h8v4h7M16 29h7M8 17v16h8v-4" stroke-width="4"/></g></g>`).join('')}<svg x="66" width="840" height="150">${[['#dd3418', [0, 6, 3, 8, 4]], ['#123f9c', [5, 1, 4, 0, 3]], ['#b87400', [2, 7, 5, 1, 6]], ['#8a1c7c', [6, 3, 0, 4, 8]]].map(([c, m], v) => `<g class="voice v${v}"><g class="roll" style="--v:${v}">${list(21, i => { const x = i * 56 + v * 13, y = m[i % 5]; return `<path d="M${x} ${y}h${[30, 18, 40, 22, 26][i % 5]}" stroke="${c}" stroke-width="3" opacity=".45"/><ellipse cx="${x}" cy="${y}" rx="6.500" ry="4.800" transform="rotate(-20 ${x} ${y})" fill="${c}"/>`; })}</g></g>`).join('')}</svg><path d="M400 2V148" stroke="#111" stroke-width="3"/></svg>${play('fugue', 'Play the voices')}`],
  realbook: ['r', `<svg ${beats(6, 2100)} class="audition" viewBox="0 0 400 170"><g class="disc"><circle cx="96" cy="86" r="80" fill="#111"/>${[72, 64, 56, 48, 40].map(r => `<circle cx="96" cy="86" r="${r}" fill="none" stroke="#fff" stroke-opacity=".16"/>`).join('')}${[[72, 10, 90], [64, 150, 60], [56, 230, 100], [48, 40, 70]].map(([r, a, l], i) => `<circle class="cut" style="--l:${l};--i:${i}" cx="96" cy="86" r="${r}" pathLength="360" transform="rotate(${a} 96 86)" fill="none" stroke="#fff" stroke-width="3"/>`).join('')}<path class="scar" d="M126 27L139 36L122 47L140 58L128 70" fill="none" stroke="#ff5a1f" stroke-width="8" stroke-linejoin="round"/><circle class="label" cx="96" cy="86" r="27"/><path d="M96 65v9" stroke="#fff" stroke-width="4"/><circle cx="96" cy="86" r="4" fill="#fff"/></g><g class="arm"><path d="M194 18V74L158 112" fill="none" stroke="#111" stroke-width="5"/><rect x="148" y="106" width="17" height="11" transform="rotate(-46 156 111)" fill="#111"/><circle cx="194" cy="18" r="10" fill="#111"/></g>${[['#fff', '<circle cx="15" cy="26" r="11" fill="#111"/><circle cx="26" cy="26" r="11" fill="#0a46c9"/><circle cx="37" cy="26" r="11" fill="#ffc81a"/>'], ['#ff5a1f', '<path d="M9 15h34v23H9z" fill="#fff"/><path d="M9 15l17 13l17 -13" fill="none" stroke="#ff5a1f" stroke-width="3"/>'], ['#111', '<path d="M8 44L30 8M20 44L42 8" stroke="#fff" stroke-width="6"/>']].map(([c, art], i) => `<g transform="translate(${222 + i * 60} 60)"><g class="sleeve" data-i="${i}"><rect width="52" height="52" fill="${c}"/>${art}</g>${i === 1 ? '<path class="mark" data-i="1" d="M18 66l16 16M34 66l-16 16" stroke="#ff5a1f"/>' : `<path class="mark" data-i="${i}" d="M16 74l8 8l14 -16" stroke="#fff"/>`}</g>`).join('')}</svg>${play('realbook', 'Play the tune')}`],
  lui: ['l', '<svg data-live class="lui" viewBox="0 0 300 130"><rect x="0" y="0" width="140" height="60" fill="#123f9c"/><rect x="150" y="0" width="150" height="60" fill="#f5c400"/><rect x="0" y="70" width="60" height="60" fill="#d9281e"/><rect x="70" y="70" width="230" height="60" fill="#111"/></svg>'],
};
/* two towers come down and their blocks become a floor */
export const rubble = `<svg ${beats(2, 3400)} class="fall2" viewBox="0 0 300 120" aria-hidden="true">${list(10, i => { const t = i < 5 ? 0 : 1, k = i % 5, x = t ? 196 : 74, y = 92 - k * 22; return `<rect style="--x:${i * 30 - x}px;--y:${92 - y}px;--r:${(k % 2 ? -1 : 1) * 90 * (k > 1 ? 2 : 1)}deg;--i:${4 - k}" x="${x}" y="${y}" width="28" height="20" fill="${['#d9281e', '#f7f5ef', '#123f9c', '#f5c400', '#f7f5ef'][(i + t) % 5]}"/>`; })}</svg>`;

/* ---------- agent tools ---------- */

export const metroExtra = {
  baton: `<g class="cars" data-run="cars">${list(7, j => `<g transform="translate(${590 - j * 27} 110)"><rect x="-12" y="-9" width="24" height="18" rx="5"/><path d="M-5 -3h10"/></g>`)}</g>`,
  workflowForge: `<g class="page" data-live><rect x="1046" y="200" width="142" height="160" rx="8"/><g class="ink"><path pathLength="1" d="M1072 222V338"/><path pathLength="1" d="M1072 252H1116V292"/><path pathLength="1" d="M1116 252H1160V292"/></g><g class="nodes">${[[1072, 222], [1072, 252], [1072, 295], [1072, 338], [1116, 292], [1160, 292]].map(([x, y], i) => `<rect style="--i:${i}" x="${x - 13}" y="${y - 8}" width="26" height="16" rx="${i > 3 ? 8 : 2}"/>`).join('')}</g></g>`,
  luminaryTeam: `<g class="lights" data-live>${list(40, i => `<circle style="--i:${i * 17 % 40}" cx="${900 + i % 10 * 15}" cy="${368 + Math.floor(i / 10) * 15}" r="4.500"/>`)}</g>`,
  senkani: `<g class="squash" data-live>${list(9, i => `<rect style="--i:${i}" x="738" y="${456 + i * 11}" width="${[96, 74, 110, 60, 88, 104, 52, 92, 70][i]}" height="6" rx="3"/>`)}</g>`,
};

/* ---------- products: the packs on the shelf ---------- */

export const pack = {
  kolom: `<path d="M14 26 24 12H116L106 26Z" fill="#b9e600"/><path d="M106 26 116 12V150L106 164Z" fill="#7ba300"/><rect x="14" y="26" width="92" height="138" fill="#d4ff1f"/><svg x="22" y="68" width="76" height="74" viewBox="0 0 76 74"><g class="pk-strip" fill="#10210a">${list(2, k => `<rect x="${k * 108}" y="2" width="22" height="70" rx="3"/><rect x="${k * 108 + 27}" y="2" width="22" height="33" rx="3"/><rect x="${k * 108 + 27}" y="39" width="22" height="33" rx="3"/><rect x="${k * 108 + 54}" y="2" width="22" height="70" rx="3"/><rect x="${k * 108 + 81}" y="2" width="22" height="21" rx="3"/><rect x="${k * 108 + 81}" y="26.500" width="22" height="21" rx="3"/><rect x="${k * 108 + 81}" y="51" width="22" height="21" rx="3"/>`)}</g></svg><text x="60" y="54" font-size="25" fill="#10210a">Kolom</text><text x="60" y="156" font-size="9.500" fill="#10210a">Contains: columns</text>`,
  aiCRO: `<path d="M18 32V148C18 158 102 158 102 148V32Z" fill="#ff5a1f"/><path d="M18 32V148C18 152 30 155 42 156V36Z" fill="#c73a08"/><ellipse cx="60" cy="32" rx="42" ry="11" fill="#e9e9ee"/><ellipse cx="60" cy="32" rx="34" ry="7.500" fill="#bfc0ca"/><path d="M18 66C30 74 90 74 102 66V126C90 134 30 134 18 126Z" fill="#fff4de"/><svg x="18" y="72" width="84" height="56" viewBox="0 0 84 56"><g class="pk-spin"><text x="42" y="26" font-size="24" fill="#c73a08">aiCRO</text><text x="42" y="42" font-size="7.600" fill="#3b1503">Right customer first</text><g fill="#3b1503">${[112, 140, 154].map((x, i) => `<g class="${i ? 'pk-no' : 'pk-yes'}" transform="translate(${i === 0 ? 126 : i === 1 ? 104 : 148} 0)"><circle cy="20" r="6"/><path d="M-10 40a10 11 0 0 1 20 0Z"/></g>`).join('')}</g><circle class="pk-ring" cx="126" cy="28" r="18" fill="none" stroke="#ff5a1f" stroke-width="4"/><text x="210" y="26" font-size="24" fill="#c73a08">aiCRO</text><text x="210" y="42" font-size="7.600" fill="#3b1503">Right customer first</text></g></svg>`,
  rssWiki: '<path d="M20 50C20 42 28 40 30 36H90C92 40 100 42 100 50V150Q100 162 88 162H32Q20 162 20 150Z" fill="#12a06f"/><path d="M20 50C20 42 28 40 30 36H42C38 42 34 44 34 54V162H32Q20 162 20 150Z" fill="#0a7a53"/><g class="pk-lid"><rect x="24" y="14" width="72" height="22" rx="5" fill="#ffd23f"/><path d="M34 14V36M46 14V36M58 14V36M70 14V36M82 14V36" stroke="#e09a00" stroke-width="3"/></g><g class="pk-feed" fill="none" stroke="#e6f5c8" stroke-width="6" stroke-linecap="round"><path d="M49 60A14 14 0 0 1 63 74"/><path d="M49 47A27 27 0 0 1 76 74"/></g><circle cx="50" cy="73" r="5" fill="#e6f5c8"/><rect x="20" y="86" width="80" height="54" fill="#f1fadc"/><text x="60" y="112" font-size="19" fill="#00463c">rssWiki</text><text x="60" y="129" font-size="8.600" fill="#00463c">Preserved feeds</text>',
  terminalHelper: `<g class="pk-bag"><path d="M10 58 16 52 22 58 28 52 34 58 40 52 46 58 52 52 58 58 64 52 70 58 76 52 82 58 88 52 94 58 100 52 110 58V150L104 156 98 150 92 156 86 150 80 156 74 150 68 156 62 150 56 156 50 150 44 156 38 150 32 156 26 150 20 156 10 150Z" fill="#1c1740"/><rect x="10" y="76" width="100" height="54" fill="#3a2fd0"/><text x="60" y="99" font-size="15" fill="#fff">terminal</text><text x="55" y="119" font-size="17" fill="#7dffb0">Helper</text><rect class="pk-cur" x="88" y="106" width="8" height="15" fill="#7dffb0"/><g class="pk-cmd" fill="#a99bd6">${['find . -name', 'git log -1', 'du -sh'].map((t, i) => `<text style="--i:${i}" x="60" y="144" font-size="9.500">${t}</text>`).join('')}</g></g>`,
  nonprofitEventPlanner: '<path d="M78 40 84 8 100 4" stroke="#fff" stroke-width="6" fill="none"/><path class="pk-straw" d="M78 40 84 8 100 4" stroke="#ff4d8d" stroke-width="6" stroke-dasharray="6 7" fill="none"/><path d="M20 40H92L104 30H32Z" fill="#8fe3ff"/><path d="M92 40 104 30V152L92 162Z" fill="#1787b8"/><rect x="20" y="40" width="72" height="122" fill="#2db7ee"/><circle cx="56" cy="88" r="25" fill="#ffe14a"/><path class="pk-road" d="M34 107H78" stroke="#10335c" stroke-width="2.500" stroke-dasharray="7 5"/><g class="pk-bus"><g fill="#10335c"><rect x="37" y="78" width="38" height="20" rx="4"/><circle cx="46" cy="101" r="4.500"/><circle cx="66" cy="101" r="4.500"/></g><g fill="#fff"><rect x="41" y="82" width="8" height="7"/><rect x="52" y="82" width="8" height="7"/><rect x="63" y="82" width="8" height="7"/></g></g><text x="56" y="134" font-size="13" fill="#fff">Youth trip</text><text x="56" y="150" font-size="10" fill="#fff">Rooms + rides</text>',
  customCMS: '<g class="pk-books"><g><rect x="14" y="40" width="22" height="122" fill="#7a2cf0"/><rect x="14" y="52" width="22" height="5" fill="#d9c2ff"/></g><g><rect x="38" y="24" width="26" height="138" fill="#ffb61e"/><text transform="translate(55.500 94) rotate(-90)" font-size="17" fill="#3b1503">customCMS</text></g><g><rect x="66" y="52" width="18" height="110" fill="#e4356b"/><rect x="66" y="64" width="18" height="4" fill="#ffd0de"/></g><g><rect x="86" y="34" width="22" height="128" fill="#0fae7a"/><rect x="86" y="146" width="22" height="5" fill="#c9f7e4"/></g></g>',
};

/* ---------- rewrites: pixel badges ---------- */

const FLAME = ['..#..', '.##..', '.###.', '#####', '#####', '.###.'];
const px = (x, y, w, h, c, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"${extra}/>`;
const flame = (x0, c, cls) => FLAME.flatMap((row, y) => [...row].map((k, x) => k === '#' ? px(x0 + x, 4 + y, 1, 1, c, cls ? ` class="${cls}" style="--i:${y * 5 + x}"` : '') : '')).join('');
export const badge = {
  'once-campfire-fSharp': `<svg data-live viewBox="0 0 14 14" aria-hidden="true">${px(0, 0, 14, 14, '#23182c')}${flame(1, '#6fb0ff')}${flame(8, '#4a3040')}${flame(8, '#ff8a1f', 'copy')}${px(6.5, 1, 1, 12, '#ffe9c4', ' class="scan"')}</svg>`,
  'once-campfire-fSharp-onCrack': `<svg data-live viewBox="0 0 14 14" aria-hidden="true">${px(0, 0, 14, 14, '#23182c')}<g class="dash">${[[0, 3, 5], [2, 5, 4], [0, 7, 6], [3, 9, 3], [1, 11, 5]].map(([x, y, w], i) => px(x, y, w, 1, '#ff5a00', ` style="--i:${i}"`)).join('')}</g><g class="rush">${flame(7, '#ffb000')}${px(8, 7, 3, 2, '#fff3b0')}</g></svg>`,
  'once-campfire-fSharp-dotNetWay': `<svg data-live viewBox="0 0 14 14" aria-hidden="true">${px(0, 0, 14, 14, '#23182c')}${list(5, i => px(2, 2 + i * 2, 10, 1.5, '#ff7a1a') + px(2, 2 + i * 2, 7, 1.5, '#b18cff', ` class="swap" style="--i:${i}"`))}</svg>`,
};

/* ---------- field reports ---------- */

export const bent = {
  bocht: '<svg data-live class="road" viewBox="0 0 300 130" aria-hidden="true"><g fill="none"><path d="M-20 30H190A34 34 0 0 1 190 100H-20" stroke="#000" stroke-width="44"/><path class="lane" d="M-20 30H190A34 34 0 0 1 190 100H-20" stroke="#e9ff1f" stroke-width="6" stroke-dasharray="26 18"/></g></svg>',
  bochtCMS: '<svg data-live class="curve" viewBox="0 0 300 130" aria-hidden="true"><path d="M8 4V122H296" fill="none" stroke="#000" stroke-width="6"/><path d="M8 118C130 116 214 112 270 6" fill="none" stroke="#000" stroke-width="14" stroke-linecap="round"><animate attributeName="d" dur="6s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.35;.45;.9;1" keySplines="0 0 1 1;.2 .9 .4 1;0 0 1 1;.6 0 .4 1" values="M8 118C130 116 214 112 270 6;M8 118C130 116 214 112 270 6;M8 118C100 116 190 114 284 112;M8 118C100 116 190 114 284 112;M8 118C130 116 214 112 270 6"/></path></svg>',
  shellOS: `<svg data-live class="pixels" viewBox="0 0 300 130" aria-hidden="true"><rect x="3" y="3" width="124" height="104" rx="10" fill="none" stroke="#000" stroke-width="6" stroke-dasharray="10 7"/><rect x="173" y="3" width="124" height="104" rx="10" fill="none" stroke="#000" stroke-width="6"/><g class="win">${list(60, i => { const x = i % 10, y = Math.floor(i / 10); return `<rect style="--i:${i}" x="${15 + x * 10}" y="${25 + y * 10}" width="${y && (y * 7 + x * 3) % 5 < 2 ? 4 : 9.500}" height="9.500" fill="${y ? (y * 3 + x) % 7 === 0 ? '#7a8a00' : '#000' : '#000'}"/>`; })}</g><g font-size="15" font-weight="700"><text x="6" y="127">Linux VM</text><text x="176" y="127">Mac</text></g></svg>`,
};

/* ---------- design studies ---------- */

export const tiles = rng => {
  const r = rng(11), c = ['#e4572e', '#2f6fde', '#f2b705', '#1f9d6b', '#1c1a16', '#d64a8b'];
  return `<svg data-live class="lab" viewBox="0 0 300 300" aria-hidden="true">${list(25, i => {
    const x = i % 5 * 60, y = Math.floor(i / 5) * 60, a = c[Math.floor(r() * 6)], b = c[Math.floor(r() * 6)], k = i % 6;
    return `<g transform="translate(${x + 4} ${y + 4})"><g class="tile t${k}" style="--d:${-(i * 37 % 25) / 7}s"><rect width="52" height="52" rx="8" fill="#fff"/>` + [`<circle cx="26" cy="26" r="15" fill="${a}"/>`, `<rect x="9" y="17" width="34" height="18" rx="9" fill="${a}"/><circle cx="34" cy="26" r="7" fill="#fff"/>`, `<g fill="${a}"><rect x="8" y="13" width="7" height="28"/><rect x="18" y="13" width="7" height="28"/><rect x="28" y="13" width="7" height="28"/><rect x="38" y="13" width="7" height="28"/></g>`, `<rect x="9" y="9" width="15" height="34" fill="${a}"/><rect x="28" y="9" width="15" height="15" fill="${b === a ? '#ccc' : b}"/><rect x="28" y="28" width="15" height="15" fill="#ddd"/>`, `<svg x="7" y="7" width="38" height="38" viewBox="0 0 38 38"><path d="M-38 19q9.500 -26 19 0t19 0t19 0t19 0t19 0t19 0" stroke="${a}" stroke-width="5" fill="none"/></svg>`, `<g fill="${a}"><rect x="10" y="13" width="32" height="6"/><rect x="10" y="23" width="24" height="6"/><rect x="10" y="33" width="28" height="6"/></g>`][k] + '</g></g>';
  })}</svg>`;
};

/* wijzer: a day on the coast at 41.49° N, 71.31° W. Times and sky are the ones wijzer's own page computed. */
/* wijzer: Thursday 30 July 2026 in Newport, Rhode Island. The hours and the half-hourly tide are what wijzer/src/sky.js computes. */
export const DAY = {
  sun: [5.636, 20.08], civil: [5.112, 20.602], naut: [4.461, 21.249], astro: [3.734, 21.972], moon: [20.807, 30.46],
  meetings: [[9, 9.5], [11, 11.75], [14, 15], [16.5, 17], [18, 19]], turns: [[2.739, 0], [9.041, 1], [14.563, 0], [21.266, 1]],
  tide: [1.55, 1.1, .73, .47, .3, .23, .23, .3, .43, .64, .92, 1.26, 1.65, 2.07, 2.48, 2.86, 3.16, 3.37, 3.44, 3.39, 3.2, 2.9, 2.5, 2.05, 1.58, 1.14, .77, .5, .33, .28, .31, .41, .58, .81, 1.09, 1.44, 1.83, 2.25, 2.67, 3.07, 3.42, 3.67, 3.81, 3.81, 3.68, 3.42, 3.05, 2.59, 2.1],
};
/* One turn is one day with noon at the top, so the hand points at the sun. */
export const dial = () => {
  const P = (h, r) => { const a = (h - 12) * 15 * Math.PI / 180; return `${r1(500 + Math.sin(a) * r)} ${r1(500 - Math.cos(a) * r)}`; };
  const arc = (a, b, r, attr) => `<path d="M${P(a, r)}A${r} ${r} 0 ${b - a > 12 ? 1 : 0} 1 ${P(b, r)}" fill="none" ${attr}/>`;
  const cap = ([a, b]) => `M${P(a, 306)}A306 306 0 1 1 ${P(b, 306)}Z`, sea = v => 415 + (v - .2) / 3.63 * 72, at = h => { const i = Math.floor(h * 2), k = h * 2 - i; return DAY.tide[i] * (1 - k) + (DAY.tide[i + 1] ?? DAY.tide[i]) * k; };
  const xy = (h, r) => `cx="${P(h, r).replace(' ', '" cy="')}"`, water = Array.from({ length: 97 }, (_, i) => P(i / 4, sea(at(i / 4)))).join('L'), shore = Array.from({ length: 97 }, (_, i) => P(24 - i / 4, 408)).join('L');
  const say = k => `<g clip-path="url(#wz-${k})" fill="${k === 'day' ? '#06213a' : '#fff'}"><text x="500" y="520" font-size="112" font-weight="700" letter-spacing="-4"><tspan class="hh">7</tspan><tspan font-size="58"> h </tspan><tspan class="mm">25</tspan><tspan font-size="58"> m</tspan></text><text class="what" x="500" y="572" font-size="33" font-weight="500">of light, still yours</text></g>`;
  return `<svg class="dial" viewBox="0 0 1000 1000" role="img" aria-label="A 24-hour dial with noon at the top. The hand points at the sun, a straight horizon joins sunrise to sunset, gold is daylight nobody has booked, red is meetings, and the tide runs round the outside."><defs><linearGradient id="wz-sky" gradientUnits="userSpaceOnUse" x1="500" x2="500" y1="190" y2="594"><stop stop-color="#58b1e4"/><stop offset=".55" stop-color="#a5dbf0"/><stop offset=".86" stop-color="#ffe7b4"/><stop offset="1" stop-color="#ffcf87"/></linearGradient><clipPath id="wz-day"><path d="${cap(DAY.sun)}"/></clipPath><clipPath id="wz-night"><path d="M194 500a306 306 0 1 1 612 0a306 306 0 1 1 -612 0Z${cap(DAY.sun)}" clip-rule="evenodd"/></clipPath></defs>
  <circle cx="500" cy="500" r="496" fill="#070a17"/><path d="M${water}L${shore}Z" fill="#38a3e0"/>${DAY.turns.map(([h, high]) => `<circle ${xy(h, sea(at(h)))} r="${high ? 7 : 9}" ${high ? 'fill="#d5f0ff"' : 'fill="#070a17" stroke="#d5f0ff" stroke-width="3.500"'}/>`).join('')}
  <circle cx="500" cy="500" r="306" fill="#0b1238"/><path d="${cap(DAY.astro)}" fill="#1d2560"/><path d="${cap(DAY.naut)}" fill="#4a4089"/><path d="${cap(DAY.civil)}" fill="#b9627f"/><path d="${cap(DAY.sun)}" fill="url(#wz-sky)"/>
  ${arc(...DAY.moon, 322, 'stroke="#dfe6f5" stroke-width="9"')}<circle ${xy(DAY.moon[0], 322)} r="16" fill="#fffdf4" stroke="#070a17" stroke-width="5"/>
  ${list(24, i => { const big = i % 6 === 0, c = i > DAY.sun[0] && i < DAY.sun[1] ? '#06213a' : '#fff', [x, y] = P(i, 274).split(' '); return i % 3 ? `<path d="M${P(i, 291)}L${P(i, 302)}" stroke="${c}" stroke-width="3" opacity=".6"/>` : `<text x="${x}" y="${r1(+y + (big ? 11 : 8))}" font-size="${big ? 34 : 25}" font-weight="${big ? 700 : 500}" text-anchor="middle" fill="${c}">${i || 24}</text>`; })}
  <circle cx="500" cy="500" r="366" fill="none" stroke="#1a2036" stroke-width="52"/>${arc(...DAY.sun, 366, 'stroke="#ffc62e" stroke-width="52"')}<circle class="spent" cx="500" cy="500" r="366" pathLength="1440" transform="rotate(90 500 500)" fill="none" stroke="#1a2036" stroke-opacity=".8" stroke-width="52" stroke-dasharray="535 1440"/>
  ${DAY.meetings.map(([a, b]) => arc(a, b, 366, 'stroke="#070a17" stroke-width="54"') + arc(a + .03, b - .03, 366, 'class="meet" stroke="#a52a1c" stroke-width="52"')).join('')}
  <g text-anchor="middle">${say('night')}${say('day')}</g>
  <g class="hand" style="transform:rotate(-46.250deg)"><path d="M500 268V104" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="500" cy="268" r="40" fill="#fff3c4" opacity=".4"/><circle class="orb" cx="500" cy="268" r="25" fill="#fffbe6" stroke="#ffb300" stroke-width="7"/></g></svg>`;
};
export const day = say => `<canvas data-tide="${DAY.tide.join(' ')}" aria-hidden="true"></canvas>
  <div class="w"><div class="say">${say}</div>
    <div class="face">${dial()}</div>
    <div class="told"><b class="clock">8:55</b><p class="left"><strong>Yours until 9:00: Standup</strong></p>
      <label class="turn"><span class="vh">Turn the day</span><input type="range" min="0" max="1439" step="5" value="535" aria-valuetext="8:55"></label></div></div>`;

/* Overlook: one working day of ten agents, 960 messages, seven of them a question for you. The titles are from its demo. */
const ASKS = [['Quill', 'Approve hero copy v3'], ['Sable', 'Allow a 24-hour TTL on contacts staging'], ['Ledger', 'Lock the Team tier: $24 or $29?'], ['Relay', 'Sign the Bramble renewal'], ['Forge', 'Promote preview to production'], ['Scout', 'Add Dana to #launch-ops'], ['Harbor', 'Quarantine 2 flaky tests']];
export const calm = say => `<div class="hush"><img class="still" src="previews/featured/overlook.webp" alt="Overlook’s columns, with three decisions waiting" loading="lazy" width="1200" height="750"><canvas aria-hidden="true"></canvas>
  <div class="say">${say}</div><p class="tally" aria-hidden="true"><b>960</b><span>messages in one working day</span></p>
  <ul class="asks" aria-label="Needs you">${ASKS.map(([who, t]) => `<li><i aria-hidden="true"></i><span><b>${who}</b>${t}</span><button type="button" aria-label="Decide: ${t}">Decide</button></li>`).join('')}</ul></div>`;
