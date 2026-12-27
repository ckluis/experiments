const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Real results from the game's listener (speech model, then core/meaning.gd) on synthetic speech, 2026-12-26.
// Redo them if either model changes. wave is the loudness of a/<id>.m4a in 48 steps.
const lines = [
  {"id": "two", "say": "Archer, shoot the brute! Medic, stay here!", "heard": "archer shoot the brute medic stay here", "orders": [["archer", "Attack the brute"], ["medic", "Hold here"]], "result": "right", "note": "Two orders in one breath, one for each of them.", "wave": [3, 95, 99, 58, 8, 28, 37, 56, 47, 23, 21, 23, 53, 40, 1, 50, 20, 29, 59, 58, 46, 19, 6, 3, 1, 0, 24, 52, 73, 78, 46, 59, 7, 13, 16, 10, 51, 66, 50, 38, 18, 29, 37, 25, 13, 9, 1, 0]},
  {"id": "doc", "say": "Doc, patch up the captain!", "heard": "dog patch up the captain", "orders": [["medic", "Look after the lead"]], "result": "right", "note": "It heard “dog” and still knew you meant the medic. “The captain” is the lead.", "wave": [0, 61, 99, 82, 77, 75, 64, 50, 5, 3, 7, 1, 7, 13, 42, 51, 61, 64, 34, 7, 35, 33, 78, 22, 6, 4, 57, 35, 5, 8, 44, 50, 42, 43, 30, 1, 2, 14, 35, 40, 29, 26, 24, 19, 11, 1, 0, 0]},
  {"id": "arrow", "say": "Put an arrow in the big one!", "heard": "put an arrow in the big one", "orders": [["archer", "Attack the brute"]], "result": "right", "note": "You named nobody, but only one of them has arrows.", "wave": [0, 3, 8, 99, 42, 68, 66, 49, 21, 3, 26, 60, 59, 56, 55, 63, 68, 69, 69, 63, 55, 52, 50, 50, 48, 55, 38, 18, 4, 68, 82, 67, 22, 4, 2, 26, 43, 40, 27, 21, 13, 11, 13, 6, 1, 0, 0, 0]},
  {"id": "club", "say": "Let’s gang up on the one with the club!", "heard": "let’s gang up on the one with the club", "orders": [["all", "Attack the brute"]], "result": "right", "note": "It knows who carries the club.", "wave": [0, 32, 98, 99, 66, 2, 20, 36, 2, 12, 83, 78, 68, 67, 65, 66, 56, 52, 21, 1, 15, 33, 50, 58, 56, 48, 46, 58, 52, 48, 49, 38, 1, 30, 38, 4, 9, 6, 55, 50, 39, 25, 17, 8, 5, 2, 0, 0]},
  {"id": "out", "say": "Get out of there, archer!", "heard": "get out of their archer", "orders": [["archer", "Fall back"]], "result": "right", "note": "One word came back wrong. It didn’t matter.", "wave": [0, 5, 80, 99, 43, 64, 77, 68, 66, 68, 71, 44, 22, 21, 7, 58, 82, 64, 55, 49, 38, 12, 4, 24, 46, 53, 54, 52, 43, 11, 2, 24, 36, 30, 21, 30, 37, 35, 28, 20, 15, 19, 16, 4, 1, 0, 0, 0]},
  {"id": "bleeding", "say": "Healer, I’m bleeding over here!", "heard": "healer i’m bleeding over here", "orders": [["medic", "Look after you"]], "result": "right", "note": "You never said “heal”. It got there anyway.", "wave": [1, 5, 6, 72, 87, 99, 72, 93, 70, 55, 35, 13, 1, 0, 6, 73, 69, 65, 62, 45, 14, 24, 42, 70, 66, 76, 35, 75, 58, 50, 52, 60, 55, 12, 22, 40, 23, 9, 6, 34, 39, 26, 14, 5, 4, 1, 0, 0]},
  {"id": "sorry", "say": "Sorry, boss. I’m not doing that.", "heard": "sorry boss i’m not doing that", "orders": [], "result": "refuse", "note": "The lead gave you an order, and this turns it down. They will remember.", "wave": [0, 10, 18, 58, 99, 86, 83, 85, 62, 61, 31, 7, 92, 86, 61, 53, 38, 26, 23, 18, 4, 1, 34, 69, 76, 71, 80, 65, 26, 8, 17, 66, 73, 63, 59, 56, 48, 48, 49, 36, 29, 18, 4, 1, 10, 1, 0, 0]},
  {"id": "oven", "say": "I think I left the oven on.", "heard": "i think i left the ovenon", "orders": [], "result": "ignored", "note": "Not an order, so nobody moves.", "wave": [5, 68, 92, 71, 3, 4, 67, 74, 72, 25, 46, 75, 79, 99, 89, 49, 51, 84, 79, 62, 24, 6, 7, 2, 36, 43, 16, 25, 63, 83, 51, 21, 55, 69, 55, 60, 52, 46, 37, 32, 25, 18, 13, 13, 6, 1, 0, 0]},
  {"id": "shot", "say": "Archer, take the shot on the brute!", "heard": "archer take the shot on the brute", "orders": [["archer", "Attack the brute"]], "result": "again", "note": "It guessed right but was less than half sure, so a teammate asks: “Say that again?”", "wave": [9, 89, 99, 83, 22, 16, 35, 23, 64, 73, 64, 53, 33, 13, 1, 3, 14, 62, 69, 12, 2, 52, 37, 28, 24, 52, 58, 63, 59, 38, 50, 51, 49, 53, 49, 25, 8, 44, 58, 59, 41, 23, 12, 1, 11, 4, 1, 0]},
  {"id": "ugly", "say": "Smash the ugly one!", "heard": "smash the ugly one", "orders": [["all", "Attack the farthest enemy"]], "result": "wrong", "note": "Wrong, and sure of itself. It sends everyone after the enemy farthest away. “Ugly” isn’t a word it knows.", "wave": [0, 5, 11, 20, 10, 51, 85, 99, 83, 72, 61, 49, 34, 36, 12, 1, 21, 55, 33, 24, 24, 69, 87, 77, 27, 12, 42, 69, 81, 69, 55, 36, 33, 46, 47, 44, 44, 33, 24, 23, 16, 16, 12, 7, 1, 0, 0, 0]},
];
const RESULT = {right: 'Understood', refuse: 'You refuse', ignored: 'Left alone', again: 'Not sure', wrong: 'Got it wrong'};
const NAME = {lead: 'Lead', medic: 'Medic', archer: 'Archer', all: 'Everyone'};
const faces = to => (to === 'all' ? ['lead', 'medic', 'archer'] : [to]).map(w => `<img src="../002-you-are-only-you/i/${w}.png" alt="">`).join('');
const sound = new Audio();
let now = lines[0], tick = 0;
function pick(line) {
  now = line;
  $('heard').innerHTML = `<div class="wave" aria-hidden="true">${line.wave.map(h => `<i style="height:${Math.max(5, h)}%"></i>`).join('')}</div>
    <p class="words"><span>It heard</span>“${line.heard}”</p>
    <div class="got ${line.result}"><b class="mark">${RESULT[line.result]}</b>${line.orders.map(([to, what]) => `<div class="order"><div class="who">${faces(to)}</div><div><span>${NAME[to]}</span><strong>${what}</strong></div></div>`).join('')}</div>
    <p class="why">${line.note}</p>`;
  for (const b of $('lines').children) b.setAttribute('aria-pressed', b.dataset.id === line.id);
}
function follow() {
  cancelAnimationFrame(tick);
  const bars = $('heard').querySelectorAll('.wave i'), at = sound.ended ? 1 : sound.currentTime / (sound.duration || 1);
  bars.forEach((b, i) => b.classList.toggle('on', i / bars.length < at));
  $('heard').classList.toggle('hearing', !sound.paused && !sound.ended && !calm.matches);
  if (!sound.paused && !sound.ended) tick = requestAnimationFrame(follow);
}
sound.onplaying = sound.onended = sound.onpause = follow;
$('lines').innerHTML = lines.map(l => `<button data-id="${l.id}">${l.say}</button>`).join('');
$('lines').onclick = e => {
  const line = lines.find(l => l.id === e.target.dataset.id);
  if (!line) return;
  sound.pause();
  pick(line);
  sound.src = `a/${line.id}.m4a`;
  sound.play().catch(() => {});
};
pick(lines[0]);

// The models by file size: areas are to scale.
const sizes = [[640, '640 MB', 'The largest language model we tried'], [290, '290 MB', 'The smallest we tried'], [14, '14 MB', 'Ours: hears the words', 1], [.3, '0.3 MB', 'Ours: works out the order', 1]];
$('sizes').innerHTML = sizes.map(([mb, big, what, ours]) => `<div${ours ? ' class="ours"' : ''}><i style="width:${(Math.sqrt(mb / 640) * 100).toFixed(2)}%"></i><p><strong>${big}</strong>${what}</p></div>`).join('');

// 464 test recordings, played to the current listener: 399 right, 64 not acted on, 1 wrong.
$('tally').innerHTML = [...Array(464)].map((_, i) => `<i class="${i < 399 ? 'ok' : i < 463 ? 'huh' : 'bad'}"></i>`).join('');

// The clips. File names match rpg-engine/voice.
const clips = [
  ['1-two-orders-one-breath', 'Two orders, one breath', '“Archer, shoot the slinger on the left! Medic, stay close to me!” The archer agrees. The medic will try, but already has orders.', 'a s7'],
  ['2-the-lead-says-no', 'The lead says no', '“Lead, fall back!” Heard perfectly, and turned down.', 'a s5'],
  ['3-say-that-again', '“Say that again?”', 'A mumbled order. The archer asks, three guesses appear and you tap one.', 'a s5'],
  ['4-refuse-an-order', 'You refuse an order', '“Sorry captain, I have a better plan.” The order is marked refused, and the lead shakes his head.', 'a s7'],
];
$('page').innerHTML = clips.map(([f, name, , cls], i) =>
  `<button class="shot ${cls}" data-i="${i}" aria-label="Play ${name}"><img src="i/${f}.jpg" alt="" loading="lazy"><span>${name}</span></button>`).join('');
let at = 0;
function show(i) {
  at = (i + clips.length) % clips.length;
  const [f, name, text] = clips[at];
  sound.pause();
  $('pName').textContent = name;
  $('pText').textContent = text;
  $('pVideo').poster = `i/${f}.jpg`;
  $('pVideo').src = `v/${f}.mp4`;
  if (!$('player').open) $('player').showModal();
  $('pVideo').play().catch(() => {});
}
$('page').onclick = e => { const b = e.target.closest('.shot'); if (b) show(+b.dataset.i); };
$('pPrev').onclick = () => show(at - 1);
$('pNext').onclick = () => show(at + 1);
$('pClose').onclick = () => $('player').close();
$('player').onclick = e => { if (e.target === $('player')) $('player').close(); };
$('player').onclose = () => { $('pVideo').pause(); $('pVideo').removeAttribute('src'); $('pVideo').load(); };
