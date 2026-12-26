const $ = id => document.getElementById(id);

// Shout: the same weights and lines as core/brain.gd in the game.
const crew = [
  {id: 'lead', name: 'Lead', bold: 5, loyal: 0},
  {id: 'medic', name: 'Medic', bold: -10, loyal: 10},
  {id: 'archer', name: 'Archer', bold: 10, loyal: -10},
];
const orders = [['focus', 'Attack'], ['hold', 'Hold here'], ['protect', 'Protect me'], ['fall_back', 'Fall back']];
let order = 'focus';
const fit = (u, type, weak) => ({
  focus: weak ? [-20 + u.bold, 'I can take the risk', "I'm too hurt to attack"] : [10, 'I can reach them', ''],
  fall_back: weak ? [20, "I'm badly hurt", ''] : [-5 - u.bold, 'Better safe', "I'm not running from this"],
  protect: weak ? [15, 'They need help', ''] : [-5, '', 'They look fine to me'],
  hold: [5 - u.bold, 'This is good ground', 'Standing still gets us killed'],
})[type];
function answer(u, type, trust, weak, backing) {
  const parts = [[trust, 'I trust you', "I don't trust you enough yet"]];
  parts.push(u.id === 'lead' ? [-10, '', "I'm the one leading here"] : [-5 - u.loyal, '', 'I already have my orders']);
  if (backing) parts.push([backing, 'The lead agrees with you', 'The lead is against it']);
  parts.push(fit(u, type, weak));
  let sum = 0, up = parts[0], down = parts[0];
  for (const p of parts) {
    sum += p[0];
    if (p[0] > up[0]) up = p;
    if (p[0] < down[0]) down = p;
  }
  return sum >= 20 ? ['yes', up[1]] : [sum >= 0 ? 'partly' : 'no', down[2]];
}
const SAY = {yes: 'Yes.', partly: 'I’ll try.', no: 'No.'};
function shout() {
  const trust = +$('trust').value, weak = $('hurt').checked;
  $('trustOut').textContent = trust > 0 ? '+' + trust : trust;
  let backing = 0;
  $('crew').innerHTML = crew.map(u => {
    const [a, why] = answer(u, order, trust, weak, backing);
    if (u.id === 'lead') backing = {yes: 15, partly: 0, no: -10}[a];
    return `<div class="mate ${a}"><div class="say"><strong>${SAY[a]}</strong>${why}.</div><div class="face"><img src="i/${u.id}.png" alt=""></div><h3>${u.name}</h3></div>`;
  }).join('');
  for (const b of $('orders').children) b.setAttribute('aria-pressed', b.dataset.o === order);
}
$('orders').innerHTML = orders.map(([o, t]) => `<button data-o="${o}">${t}</button>`).join('');
$('orders').onclick = e => { if (e.target.dataset.o) { order = e.target.dataset.o; shout(); } };
$('trust').oninput = $('hurt').onchange = shout;
shout();

// You, your team, the raid: one red figure among the others.
const body = (x, y, s, you) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${you ? '#d3142b' : '#170f20'}" stroke="#ffb9c9" stroke-width="3">
  <path d="M-24 0C-25-34-27-62-17-80Q0-92 17-80C27-62 25-34 24 0Z"/><circle cy="-101" r="17"/>${you ? '<path d="M14-84C34-92 42-74 62-84C54-66 38-60 14-70Z"/><path d="M-26-40L-58-6L-54-2L-20-32Z"/>' : ''}</g>`;
const crowd = {
  solo: ['0 0 170 200', body(80, 198, 1.62, 1)],
  team: ['0 0 250 200', body(38, 180, 1.1) + body(212, 180, 1.1) + body(90, 188, 1.25) + body(166, 188, 1.25) + body(126, 198, 1.62, 1)],
  raid: ['0 0 480 200', [...Array(4)].flatMap((_, r) => [...Array(9)].map((_, c) => {
    const x = 28 + c * 52 + (r % 2) * 14;
    return Math.abs(c - 4) + r > 7 || (r === 3 && c === 4) ? '' : body(x, 104 + r * 28, .62 + r * .1);
  })).join('') + body(250, 198, 1.62, 1)],
};
for (const d of document.querySelectorAll('[data-n]')) {
  const [box, inner] = crowd[d.dataset.n];
  d.innerHTML = `<svg viewBox="${box}" preserveAspectRatio="xMinYMax meet" aria-hidden="true">${inner}</svg>`;
}

// The clips. File names match rpg-engine/movies.
const clips = [
  ['6-battle-to-cut-scene', 'Battle into cut scene', 'A finishing blow is picked on the map, the fight cuts to the drawn scene, then drops back into play.', 'a s7'],
  ['7-cut-scene', 'First cut scene', 'Heavy Blow as a leap, from first look to last step, with its score.', 'a s5'],
  ['5-your-turn', 'Your turn', 'Pick a target and an attack, commit, and watch the round play out.', 'a s5'],
  ['12-second-cut-scene', 'Second cut scene', 'The same blow, told another way: a held breath, a charge and one pass with the blade. The two take turns.', 'a s7 whole'],
  ['9-dungeon', 'Into the crypt', 'First person. The lead says to stay behind. You go first.', 'a s7'],
  ['10-shout', 'The shout', 'You call a target and the team answers out loud.', 'a s5'],
  ['8-map-movement', 'Crossing the map', 'Choosing squares and climbing the ruins.', 's4'],
  ['11-bow-sling-staff', 'Bow, sling and staff', 'The rest of the field at work.', 's4'],
  ['13-clothes', 'Clothes that move', 'Four people run in, stop and strike, and what they wear follows.', 's4'],
  ['2-faces', 'Faces', 'The team up close, each through a few moods, and the masks they fight.', 's4'],
  ['15-voices', 'Old voices, new voices', 'The same lines spoken by the first voices and by the ones in the game now.', 's4'],
  ['3-strike', 'The strike', 'One sword blow, start to finish.', 's4'],
  ['4-run', 'The run', 'Weight, scarf and coat at full speed.', 's4'],
  ['14-new-face', 'The new face', 'The hero’s face and hair, redrawn: at rest, blinking and calling out.', 's4'],
  ['1-grip', 'The grip', 'Both hands on the sword, up close.', 's4'],
];
$('page').innerHTML = clips.map(([f, name, , cls], i) =>
  `<button class="shot ${cls}" data-i="${i}" aria-label="Play ${name}"><img src="i/${f}.jpg" alt="" loading="lazy"><span>${name}</span></button>`).join('');
let now = 0;
function show(i) {
  now = (i + clips.length) % clips.length;
  const [f, name, text] = clips[now];
  $('pName').textContent = name;
  $('pText').textContent = text;
  $('pVideo').poster = `i/${f}.jpg`;
  $('pVideo').src = `v/${f}.mp4`;
  if (!$('player').open) $('player').showModal();
  $('pVideo').play().catch(() => {});
}
$('page').onclick = e => { const b = e.target.closest('.shot'); if (b) show(+b.dataset.i); };
$('pPrev').onclick = () => show(now - 1);
$('pNext').onclick = () => show(now + 1);
$('pClose').onclick = () => $('player').close();
$('player').onclick = e => { if (e.target === $('player')) $('player').close(); };
$('player').onclose = () => { $('pVideo').pause(); $('pVideo').removeAttribute('src'); $('pVideo').load(); };

// .001 against .002.
const pairs = [
  ['Battle', 'ebb-battle.webp', 'battle.jpg', 'battle'],
  ['Dungeon', 'ebb-dungeon.webp', 'crypt.jpg', 'dungeon'],
  ['Cut scene', 'ebb-cut.webp', '7-cut-scene.jpg', 'cut scene'],
];
function pair(i) {
  const [, a, b, what] = pairs[i];
  $('cOld').src = 'i/' + a; $('cOld').alt = `The ${what} in The Long Ebb`;
  $('cNew').src = 'i/' + b; $('cNew').alt = `The ${what} in the new game`;
  [...$('tabs').children].forEach((t, k) => t.setAttribute('aria-pressed', k === i));
}
$('tabs').innerHTML = pairs.map((p, i) => `<button data-i="${i}">${p[0]}</button>`).join('');
$('tabs').onclick = e => { if (e.target.dataset.i) pair(+e.target.dataset.i); };
$('wipe').oninput = () => $('compare').style.setProperty('--x', $('wipe').value + '%');
pair(0);
