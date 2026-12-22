/* The words: chapters, conversations, decisions, and where the camera stands for each. */
(function () {
  const M = window.Overlook, $ = s => document.querySelector(s), root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, q = new URLSearchParams(location.search);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), name = k => M.people[k].n;
  const small = () => innerWidth <= 820;
  let V; try { V = window.Valley($('#view'), M, { still, small: small(), keep: q.has('keep') }); } catch (e) { root.classList.add('flat'); return; }
  const v3 = a => new THREE.Vector3(...a);

  /* ---------- what's true right now ---------- */
  const S = { open: { copy: 1, ttl: 1, sign: 1 }, retry: 3, recall: 'idle', left: new Set(), future: null, try: null, price: true, keeper: false, ttlN: 1, passed: 0, launch: 'Oct 14',
    unread: { launch: 3, website: 2, forge: 1, fleet: 4, qbr: 2, tickets: 3, onboard: 2, halcyon: 1, pricing: 1, design: 1 }, said: { launch: 1, qbr: 1, onboard: 1 }, log: [], place: null, walk: null, map: false, stop: 'hero', clock: 172 };
  const talk = JSON.parse(JSON.stringify(M.talk));
  for (const k in M.mains) talk[k] = M.mains[k].map(([f, t, x]) => ({ f, t, x }));
  for (const k in M.routine) talk[k].unshift(...M.routine[k].map(([f, t, x]) => ({ f, t, x, r: 1 })));
  const time = () => { S.clock += 1; return Math.floor(S.clock / 60) + ':' + String(S.clock % 60).padStart(2, '0'); };
  const note = x => { S.log.unshift([time(), x]); if (!$('#log').hidden) drawLog(); };
  S.log = [['2:47', 'Marcus confirmed: Stripe retries failed payments for 3 days'], ['2:38', 'Forge’s notes say Oct 21. The launch plan says Oct 14.'], ['Tue', 'Forge filed: Stripe retries failed payments for 3 days']];
  const fill = (x, place) => { const n = place && S.left.has(place) ? 3 : S.retry; return x.replace('{retry}', ({ 3: 'three', 5: 'five' })[n]).replace('{hours}', n * 24).replace('{launch}', S.launch).replace('{plan}', M.springs.plan.says).replace('{tier}', S.future ? '$' + M.futures[S.future].price : 'not decided yet'); };
  const says = k => fill(M.springs[k].says);
  const plain = x => x.replace(/[[\]]/g, '');
  let desk = null;
  const post = (k, f, x, light, more) => { if (f !== 'you' && light !== false && !(more && more.r)) S.said[k] = 1; talk[k].push(Object.assign({ f, t: time(), x, fresh: true }, more)); if (S.place === k) drawPlace(); else if (S.stop === 'app' && desk && desk.at() === k) desk.draw(); else if (light !== false) S.unread[k] = Math.min(5, (S.unread[k] || 0) + 1); };

  const fires = () => {
    const l = Object.keys(S.open).filter(k => S.open[k]).map(k => ({ id: k, at: M.decisions[k].at }));
    if (S.price && !S.future) l.push({ id: 'price', at: 'pricing' }); if (S.recall === 'ready') l.push({ id: 'recall', at: 'stripe' }); return l;
  };
  function light() {
    const f = fires(), at = new Set(f.map(x => x.at)); [...Object.keys(M.places), 'stripe'].forEach(k => V.fire(k, at.has(k)));
    $('#fires span').textContent = f.length ? f.length + (f.length > 1 ? ' fires' : ' fire') : 'No fires'; $('#fires').classList.toggle('none', !f.length);
    V.state.lights = S.unread; evening(); if (desk) desk.draw();
  }

  /* ---------- decisions ---------- */
  const askText = id => { const d = M.decisions[id]; return id === 'ttl' && S.ttlN > 1 ? Object.assign({}, d, { ask: `Let ${['billing', 'support', 'contact'][(S.ttlN - 2) % 3]} emails wait here for 24 hours?`, why: 'Same bucket, same rule, different table. This is the question you answered a minute ago.' }) : d; };
  const askHTML = id => { const d = askText(id); return `<div class="ask"><b>${d.ask}</b><p>${d.why}</p><p class="undo">${name(d.by)} is asking. ${d.undo ? 'You can undo this.' : 'You can’t undo this.'}</p><div class="acts"><button class="btn main" data-do="yes" data-id="${id}">${d.yes}</button>${d.always ? `<button class="btn" data-do="always" data-id="${id}">${d.always}</button>` : ''}${d.no ? `<button class="btn" data-do="no" data-id="${id}">${d.no}</button>` : ''}</div></div>`; };
  const boats = {}; const dock = k => boats[k] = V.boat(k);
  const launch = k => { const b = boats[k]; if (b) { b.hold = null; b.go = 9; boats[k] = null; } };
  function decide(id, how) {
    const d = askText(id); S.open[id] = 0; let said = how === 'no' ? d.didNo : d.did;
    if (id === 'ttl' && S.ttlN > 1) said = 'Allowed a 24-hour limit again';
    if (how === 'always') { S.keeper = true; V.keeper('halcyon', 1); said = 'Posted a keeper at Halcyon’s gate, for 30 days'; }
    if (how === 'no') { S.launch = 'Oct 21'; M.springs.plan.says = 'We launch on Oct 21'; post('qbr', 'relay', 'Slide 9 now says the new pricing goes live on Oct 21.'); }
    if (id === 'copy' && how !== 'no') post('forge', 'forge', 'Starting the edge cache early so we can hold Oct 14.');
    note(said); post(d.at, d.by, { copy: 'Thanks. It’s on its way.', ttl: how === 'always' ? 'Thanks. I won’t ask about this one again.' : 'Thanks. Copying again.', sign: 'Sent. Bramble has it.', margin: 'Noted. I’ll check it again next quarter.' }[id], false);
    launch(d.at); redraw();
  }
  function nextBoat(btn) {
    if (btn) btn.disabled = true; S.ttlN++; S.coming = true; const b = V.boat('halcyon', 7, 0.02), g = V.gates.halcyon.u;
    if (S.keeper) { b.go = 9; setTimeout(() => { S.coming = false; S.passed++; S.unread.halcyon = Math.min(5, (S.unread.halcyon || 0) + 1); note('The keeper let the next copy through at Halcyon'); talk.halcyon.push({ f: 'sable', t: time(), x: 'Same request as before. The keeper allowed it.' }); redraw(); }, still ? 50 : 3200); }
    else { b.hold = g - .13; b.then = () => { S.coming = false; boats.halcyon = b; S.open.ttl = 1; redraw(); }; }
    once();
  }
  function once() {
    const el = $('#once'); let h;
    if (S.open.ttl) h = askHTML('ttl');
    else if (S.coming) h = '<div class="note">Another boat is coming down to the same gate…</div>';
    else if (S.keeper) h = `<div class="note">${S.passed ? `The keeper has let <b>${S.passed}</b> ${S.passed > 1 ? 'boats' : 'boat'} through. No fire, just a light to say it happened.` : 'There’s a keeper at the gate now. Send another boat and watch what doesn’t happen.'}</div><div class="acts"><button class="btn main" data-do="boat">Send the next one</button><button class="btn" data-do="dismiss">Send the keeper home</button></div>`;
    else h = '<div class="note">Allowed, this once. Send the next one and see if you get asked again.</div><div class="acts"><button class="btn main" data-do="boat">Send the next one</button></div>';
    if (el.innerHTML !== h) el.innerHTML = h;
  }

  /* ---------- a wrong fact ---------- */
  const reach = M.downstream(M.recall.fact), fixes = M.recall.fixes, FN = reach.places.length, words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
  const ticked = el => [...el.querySelectorAll('.fixes input')].filter(i => i.checked).map(i => i.value);
  function recall() {
    const el = $('#recall'); let h;
    if (S.recall === 'idle') h = '<div class="note"><span class="quote"><small>Marcus, in launch-ops</small>Heads up: Stripe now retries for five days, not three.</span></div><div class="acts"><button class="btn main" data-do="flood">Send the correction down</button></div>';
    else if (S.recall === 'running') h = `<div class="note">Following the water. <b class="hit">0</b> of ${FN} conversations so far.</div>`;
    else if (S.recall === 'ready') h = `<div class="ask"><b>${words[FN]} things were built on it</b><p>The agents have redone each one. Untick any you want left alone.</p><ul class="fixes">${reach.places.map(k => { const f = fixes[k]; return `<li><label><input type="checkbox" value="${k}" checked><span><b>${f.what}</b><br><s>${f.was}</s> ${f.now}</span></label></li>`; }).join('')}</ul><div class="acts"><button class="btn main" data-do="fix">Approve all ${FN}</button></div></div>`;
    else { const n = FN - S.left.size; h = `<div class="note">${n ? `One yes fixed ${n === FN ? 'all ' + words[FN].toLowerCase() : n}.` : 'You left everything as it was.'} ${S.left.has('tickets') ? '' : 'You can’t unsend a reply, so a correction is sailing after it.'} ${S.left.size ? `${S.left.size} still ${S.left.size > 1 ? 'rest' : 'rests'} on the old fact, and the map says so.` : ''}</div><div class="acts"><button class="btn" data-do="again">Run it again</button></div>`; }
    el.innerHTML = h;
  }
  function flood(who) { const by = who === 'you' ? 'you' : 'marcus'; S.recall = 'running'; S.retry = 3; S.left = new Set(); V.dyeStart(); talk.launch.push({ f: by, t: time(), x: 'Heads up: Stripe now retries for five days, not three.' }); note((by === 'you' ? 'You' : 'Marcus') + ' corrected a fact: Stripe retries for 5 days, not 3'); recall(); if (still) { V.frame(.05, true); } }
  function fix(b) {
    const yes = new Set(ticked(b.closest('.ask,.today'))); S.left = new Set(reach.places.filter(k => !yes.has(k))); S.retry = 5; S.recall = 'done'; V.dyeClean();
    if (yes.has('tickets')) { V.boat('tickets', 9, .02); post('tickets', 'echo', 'Sent Northwind a correction on #4471 and #4475: retries now run for up to five days. Nothing changes for them.'); }
    note(`Approved ${yes.size} of ${FN} fixes for the Stripe correction`); redraw(); recall();
  }

  /* ---------- both futures ---------- */
  function fork() {
    const F = M.futures, k = S.future || S.try, seg = `<div class="seg" role="group" aria-label="Team tier price">${['a', 'b'].map(x => `<button type="button" data-do="try" data-id="${x}" aria-pressed="${k === x}" ${S.future ? 'disabled' : ''}>$${F[x].price}</button>`).join('')}</div>`;
    const nums = k ? `<dl class="nums">${F[k].nums.map(n => `<div><dt>${n[0]}</dt><dd>${n[1]}</dd></div>`).join('')}</dl>` : '<div class="note" style="margin-top:12px">Pick a price to see its future.</div>';
    const end = S.future ? `<div class="note" style="margin-top:12px">$${F[S.future].price} it is. The other course has run dry, but its forecast is kept, so you can check later who guessed well.${S.future === 'a' ? ' The Bramble fire it warned you about is lit.' : ''}</div><div class="acts"><button class="btn" data-do="unfork">Undo</button></div>` : k ? `<div class="acts"><button class="btn main" data-do="choose" data-id="${k}">Choose $${F[k].price}</button></div>` : '';
    $('#fork').innerHTML = seg + nums + end;
  }
  function choose(k) {
    S.future = k; S.try = null; V.state.ghost = null; V.state.wet = { a: +(k === 'a'), b: +(k === 'b') }; note(`Set the Team tier at $${M.futures[k].price}`);
    post('pricing', 'ledger', `Locked at $${M.futures[k].price}. I kept the other forecast.`); if (k === 'a') { S.open.margin = 1; if (!V.boatsAt('bramble').length) dock('bramble'); } fork(); redraw();
  }

  /* ---------- conversations ---------- */
  const panel = $('#panel'); let back = null;
  function drawPlace() {
    const k = S.place, P = M.places[k]; if (!k) return; const all = talk[k].map((m, i) => ({ m, i })).filter(o => !o.m.r); const ds = fires().filter(f => f.at === k);
    panel.innerHTML = `<div class="ph"><div><h2 id="pTitle" tabindex="-1">${P.n}</h2><p>${P.ch}. ${[...new Set(talk[k].map(m => m.f))].map(name).join(', ')}</p></div><button class="x" data-do="close">Close</button></div><div class="pb">${all.map(({ m, i }) => `<div class="msg${m.fresh ? ' new' : ''}"><span class="who"><b>${name(m.f)}</b>${M.people[m.f].job ? ', ' + M.people[m.f].job + ' agent' : ''} · ${m.t}</span>${esc(plain(fill(m.x, k)))}${m.fact ? `<br><button class="why" data-do="why" data-id="${i}">Why?</button>` : ''}</div>`).join('')}${ds.map(d => d.id === 'price' ? '<div class="ask"><b>$24 or $29 for the Team tier?</b><p>This one has two futures worth seeing first.</p><div class="acts"><button class="btn main" data-do="goto" data-id="fork">See both</button></div></div>' : askHTML(d.id)).join('')}</div><form class="say"><input aria-label="Message ${P.n}" placeholder="Write a message, or /why" autocomplete="off"><button class="btn">Send</button></form>`;
    talk[k].forEach(m => delete m.fresh); const b = panel.querySelector('.pb'); b.scrollTop = b.scrollHeight;
  }
  function openPlace(k, focus) { if (S.stop === 'app' && desk) { if (S.map) toggleMap(); return desk.open(k); } if (S.walk) S.walk = null; S.place = k; S.map = false; delete S.unread[k]; delete S.said[k]; closeLog(); panel.hidden = false; back = back || document.activeElement; drawPlace(); light(); aim(); if (focus !== false) panel.querySelector('h2').focus({ preventScroll: true }); }
  function closePanel() { S.place = S.walk = null; panel.hidden = true; if (back && back.isConnected) back.focus({ preventScroll: true }); back = null; aim(); }

  /* ---------- upstream ---------- */
  function trail(k, fact) { const from = {}; const Q = [fact], seen = new Set(Q); while (Q.length) { const a = Q.shift(); for (const s of M.streams) if (s.a === a && s.b !== 'sea' && !seen.has(s.b)) { seen.add(s.b); from[s.b] = s; Q.push(s.b); } } const pts = []; for (let at = k; from[at]; at = from[at].a) pts.push(...V.paths[from[at].id].pts.slice().reverse()); return pts; }
  function walk(k, i) { const m = talk[k][i]; S.map = false; S.place = null; back = back || document.activeElement; S.walk = { k, m, step: 0, pts: [...trail(k, m.fact), V.town[k].fire], u: 0, to: 0 }; closeLog(); panel.hidden = false; drawWalk(); aim(); }
  function drawWalk() {
    const w = S.walk, m = w.m, F = M.springs[m.fact], may = M.may[m.f], fixed = m.fact === 'stripe' && S.retry === 5 && !S.left.has(w.k);
    const steps = [
      `<h3>The line</h3><p class="quote">${esc(plain(fill(m.x, w.k)))}</p><p>${name(m.f)} wrote this in ${M.places[w.k].n}.</p>`,
      `<h3>The fact it rests on</h3><p class="quote">${says(m.fact)}</p><p>${name(m.f)} read it before writing. ${name(F.filed)} filed it${F.sure ? `, and ${name(F.sure)} confirmed it.` : '. Nobody has confirmed it yet.'}${fixed ? ' Marcus corrected it today and you approved the change.' : ''}</p>`,
      `<h3>Where the fact came from</h3>${F.from.concat(fixed ? [['marcus', 'Heads up: Stripe now retries for five days, not three.']] : []).map(x => `<div class="msg"><span class="who"><b>${name(x[0])}</b></span>${x[1]}</div>`).join('')}`,
      `<h3>What let ${name(m.f)} do it</h3><p class="quote">${may[0]}.</p><p>${may[1] === 'you' ? 'You' : may[1]} gave ${name(m.f)} that permission. This is where the trail ends: with a person.</p>`];
    panel.innerHTML = `<div class="ph"><h2 id="pTitle" tabindex="-1">Why does it say that?</h2><button class="x" data-do="close">Close</button></div><div class="pb"><div class="steps" aria-hidden="true">${steps.map((_, i) => `<i class="${i <= w.step ? 'on' : ''}"></i>`).join('')}</div><div class="step" aria-live="polite">${steps[w.step]}</div><div class="acts">${w.step < 3 ? '<button class="btn main" data-do="up">Further upstream</button>' : '<button class="btn main" data-do="close">Done</button>'}${w.step ? '<button class="btn" data-do="down">Back</button>' : ''}</div></div>`;
    w.to = w.step ? 1 : 0; if (still) w.u = w.to; const b = panel.querySelector('.acts .btn'); if (b) b.focus({ preventScroll: true });
  }

  /* ---------- the rest of the furniture ---------- */
  const logEl = $('#log');
  function drawLog() { logEl.innerHTML = `<div class="ph"><div><h2>Logbook</h2><p>What changed, not what was said.</p></div><button class="x" data-do="closelog">Close</button></div><ol>${S.log.map(l => `<li><time>${l[0]}</time><span>${l[1]}</span></li>`).join('')}</ol>`; }
  function closeLog() { logEl.hidden = true; $('#logBtn').setAttribute('aria-expanded', false); }
  function evening() {
    const n = fires().length, did = S.log.length - 3;
    $('#evening').innerHTML = n ? `<h2>${n > 1 ? words[n] + ' fires' : 'One fire'} still burning</h2><p>Everything else can wait until morning. ${n > 1 ? 'These' : 'This one'} can’t.</p><div class="acts"><button class="big" data-do="next">Go to ${n > 1 ? 'the nearest' : 'it'}</button></div>` : `<h2>Nothing needs you</h2><p>The agents are still working. You can tell by the lights. ${did === 1 ? 'Today’s one change is' : `Today’s ${did} changes are`} in the logbook.</p><p>Stay as long as you like.</p>`;
  }
  /** An agent answers from a fact on file, or says it doesn't have one. */
  function reply(k, x) {
    const ans = M.answers.find(a => a.on.test(x)); const by = ans ? ans.by : (talk[k].find(m => M.people[m.f].job) || { f: 'scout' }).f;
    setTimeout(() => post(k, by, ans ? ans.x + (M.springs[ans.fact].sure || ans.fact === 'price' ? '' : ' Nobody has confirmed that one yet.') : 'I don’t have a confirmed fact for that, so I won’t guess. I’ve asked Priya, and her answer will show up here.', true, ans ? { fact: ans.fact } : {}), still ? 200 : 1300);
  }
  function redraw() { light(); once(); if (S.place) drawPlace(); }
  let fireI = 0;
  function nextFire() { const f = fires(); if (S.stop === 'app' && desk) { if (S.map) toggleMap(); return desk.next(); } if (!f.length) return; const x = f[fireI++ % f.length]; if (x.id === 'recall') return go('downhill'); if (x.id === 'price' && S.stop !== 'fork') return go('fork'); openPlace(x.at); }
  function go(stop) { closePanel(); S.map = false; const el = $(`[data-stop=${stop}]`); scrollTo({ top: el.offsetTop + innerHeight * .3, behavior: still ? 'auto' : 'smooth' }); }

  /* ---------- where you stand ---------- */
  const HERO = [[-24, 47, 130], [8, 25, -30]];
  const STOPS = {
    hero: { c: HERO, mood: 'dusk', fires: 1 },
    app: { c: [[-26, 74, 156], [2, 2, -14]], mood: 'dusk', fires: 1 },
    chat: { c: [[-10, 104, 146], [-8, 0, -10]], mood: 'night', chat: 1 },
    quiet: { c: [[-10, 104, 146], [-8, 0, -10]], mood: 'night', day: 1 },
    map: { c: [[-34, 292, -22], [-34, 0, -22.01]], mood: 'day', map: 1, all: 1 },
    once: { c: [[8, 24, -26], [44, 3, -70]], mood: 'dawn', at: ['halcyon'] },
    downhill: { c: [[-20, 120, 96], [-16, 0, -24]], mood: 'day', at: ['launch', 'forge', 'fleet', 'qbr', 'tickets'], facts: ['stripe'] },
    fork: { c: [[-14, 118, 146], [-13, 0, 0]], mood: 'day', at: ['website', 'forge', 'fleet', 'qbr', 'tickets', 'bramble', 'pricing'] },
    upstream: { c: [[-52, 40, 52], [20, 0, -14]], mood: 'golden', at: ['tickets'], facts: ['stripe'] },
    evening: { c: [[-20, 45, 128], [22, 26, -40]], mood: 'night', fires: 1 }
  };
  let mx = 0, my = 0;
  function aim(first) {
    const s = STOPS[S.stop], W = V.want, T = V.state, tall = innerWidth / innerHeight < 1, near = S.place || S.walk, D = S.stop === 'app' && desk && !near && !S.map ? desk.view() : null, onMap = !near && (S.map || s.map); let p, t, fov = 34, wide = 0;
    if (S.walk) { const w = S.walk, P = w.pts, i = Math.min(P.length - 1, Math.floor(w.u * (P.length - 1))), a = P[i]; p = [a.x + 6 + 6 * w.u, a.y + 21 + 4 * w.u, a.z + 36]; t = [a.x, a.y + 2, a.z]; }
    else if (S.place) { const a = V.town[S.place], q = M.places[S.place].at; p = [q[0] - 9, a.y + 17, q[1] + 34]; t = [q[0], a.y + 2.5, q[1]]; }
    else if (D && (D.group || D.fire && D.smoke.length)) { const g = (D.group || [D.fire, ...D.smoke]).map(k => M.places[k].at), x = g.reduce((s, a) => s + a[0], 0) / g.length, z = g.reduce((s, a) => s + a[1], 0) / g.length, r = Math.max(20, ...g.map(a => Math.hypot(a[0] - x, a[1] - z))); p = [x - 8, 20 + r * (r > 45 ? 1.05 : 1.3), z + 30 + r * 1.9]; t = [x, 4, z - r * .32]; wide = Math.min(62, 44 + r * .3); }
    else if (D && D.at) { const a = V.town[D.at], q = M.places[D.at].at; p = [q[0] - 10, a.y + 20, q[1] + 46]; t = [q[0], a.y + 4, q[1]]; }
    else if (D && D.flood) [p, t] = STOPS.downhill.c;
    else [p, t] = (S.map ? STOPS.map : s).c;
    if (tall && onMap) { p = [-28, p[1], p[2]]; t = [-28, t[1], t[2]]; }
    if (tall) fov = near ? 46 : onMap ? 60 : s.fires || S.stop === 'once' ? 56 : 64;
    W.p.set(...p); W.t.set(...t); W.fov = fov;
    const card = S.stop !== 'hero' && S.stop !== 'app' && !S.map; W.ox = tall || small() ? 0 : near ? -.16 : S.map ? 0 : card ? .16 : 0; W.oy = tall || small() ? (near ? -.27 : card ? -.22 : S.stop === 'hero' && !S.map ? .1 : 0) : 0;
    if (D) { W.oy = D.mid - .5; W.fov = tall ? (D.at ? 50 : 66) : wide ? wide : D.at ? 40 : D.flood ? 50 : 54; }
    if (!onMap && !near) { W.p.x += mx * 3; W.p.y -= my * 1.5; }
    T.mood = near && S.stop === 'map' ? 'dawn' : D && D.clear ? 'golden' : s.mood; T.chat = near || S.map ? 0 : s.chat || 0; T.day = near || S.map ? 0 : s.day || 0; T.map = onMap ? 1 : 0;
    T.ghost = S.stop === 'fork' && !S.future ? S.try : null; if (!S.future) T.wet = { a: T.ghost === 'b' ? 0 : 1, b: T.ghost === 'a' ? 0 : 1 };
    if (first || still) V.snap();
  }

  /* ---------- signs ---------- */
  const signs = {}; const host = $('#signs'); let trailD = '';
  host.innerHTML = '<svg class="trails" aria-hidden="true"><path/></svg>'; const trailEl = host.querySelector('path');
  for (const k in M.places) { const b = document.createElement('button'); b.type = 'button'; b.className = 'sign'; b.innerHTML = '<span></span>'; b.onclick = () => openPlace(k); host.append(b); signs[k] = { el: b, sp: b.firstChild, w: {} }; }
  for (const k in M.springs) { const b = document.createElement('div'); b.className = 'sign fact'; b.innerHTML = '<span></span>'; host.append(b); signs[k] = { el: b, sp: b.firstChild, w: {} }; }
  function drawSigns() {
    const s = STOPS[S.stop], near = S.place || S.walk, D = S.stop === 'app' && desk && !near && !S.map ? desk.view() : null, all = !near && (S.map || s.all), f = new Set(fires().map(x => x.at)), marks = S.stop === 'fork' && (S.try || S.future) ? M.futures[S.future || S.try].marks : null;
    for (const k in signs) {
      const o = signs[k], sp = M.springs[k]; let show = (all && (!sp || S.map)) || (!near && ((s.at || []).includes(k) || (s.facts || []).includes(k))), cls = '', sub = '';
      if (!near && s.fires && f.has(k) && !sp) show = true; if (S.walk && S.walk.step && k === S.walk.m.fact) show = true; if (S.walk && !S.walk.step && k === S.walk.k) show = true;
      if (D) { if (D.group) { show = D.group.includes(k) && (!D.over || f.has(k)); if (show && D.smoke.includes(k) && !f.has(k)) cls = 'smoke'; } else if (D.at) show = k === D.at; else if (D.flood) show = STOPS.downhill.at.includes(k) || k === 'stripe'; else if (!sp) { show = k === D.fire || D.smoke.includes(k); if (k !== D.fire) cls = show ? 'smoke' : ''; } }
      if (!all && !near && s.chat) show = false;
      if (!sp && f.has(k) && !(s.chat || s.day)) cls = 'hot';
      if (S.stop === 'fork' && !near && !S.map) { if (marks) { sub = marks[k] || ''; if (!sub && k !== 'pricing') show = false; if (k === 'bramble' && (S.future || S.try) === 'a') cls = 'hot'; else if (sub && sub !== 'No change') cls = cls || 'good'; } else show = k === 'pricing' || k === 'bramble'; }
      if ((S.stop === 'downhill' || D && D.flood) && !near && !S.map && !sp && fixes[k]) {
        const hit = S.recall !== 'idle' && V.reached(reach.places.length ? stepAt[k] : 0); cls = ''; sub = '';
        if (S.recall === 'done') { cls = S.left.has(k) ? 'bad' : 'good'; sub = S.left.has(k) ? 'Still on the old fact' : fixes[k].sent ? 'Correction sent' : fixes[k].now; } else if (hit) { cls = 'bad'; sub = fixes[k].what + ': ' + (fixes[k].sent ? 'already sent' : fixes[k].was); }
      }
      const n = S.unread[k], txt = sp ? (S.recall !== 'idle' && k === 'stripe' && S.recall !== 'done' ? 'Stripe retries failed payments for 5 days' : says(k)) : `${D ? desk.label(k) : M.places[k].n}${n && !cls && !sub && !D ? `<em>${n} new</em>` : ''}${sub ? `<i>${sub}</i>` : ''}`;
      if (o.txt !== txt) { o.sp.innerHTML = txt; o.txt = txt; } const c = 'sign' + (sp ? ' fact' : '') + (cls ? ' ' + cls : ''); o.show = show; if (o.c !== c) { o.c = c; o.el.className = c; o.vis = false; }
      if (!sp) o.el.tabIndex = show ? 0 : -1;
    }
  }
  const stepAt = {}; (function () { const Q = [[M.recall.fact, 0]]; while (Q.length) { const [a, d] = Q.shift(); for (const s of M.streams) if (s.a === a && s.b !== 'sea' && stepAt[s.b] == null) { stepAt[s.b] = d + 1; Q.push([s.b, d + 1]); } } })();
  function placeSigns() {
    // Nearest signs get their spot first; one that would cover another grows a taller post.
    const lo = 58, W = innerWidth, H = S.stop === 'app' && desk && !S.map ? desk.view().top : innerHeight, list = [], put = [], c = $(`[data-stop=${S.stop}] .card`), card = c && !S.place && !S.walk && !S.map ? c.getBoundingClientRect() : null;
    for (const k in signs) {
      const o = signs[k]; let p; o.now = false;
      if (o.show) { p = V.project(V.top(k)); if (p.z < 1 && p.x > 0 && p.x < W && p.y > lo && p.y < H) { o.now = true; list.push([o, p]); } }
    }
    list.sort((a, b) => b[1].y - a[1].y);
    for (const [o, p] of list) {
      const m = o.w[o.txt] || (o.w[o.txt] = [o.sp.offsetWidth, o.sp.offsetHeight]), beside = card && !small() && p.y - 14 > card.top && p.y - 14 - m[1] < card.bottom ? card.right + 8 : 6, dx = Math.max(beside - (p.x - m[0] / 2), 0) + Math.min(W - 6 - (p.x + m[0] / 2), 0), l = p.x + dx - m[0] / 2;
      if (p.x < beside - 4) { o.now = false; continue; }
      let post = 14; for (let i = 0; i < 6; i++) { const top = p.y - post - m[1], hit = put.find(r => l < r[0] + r[2] + 3 && l + m[0] + 3 > r[0] && top < r[1] + r[3] + 3 && top + m[1] + 3 > r[1]); if (!hit) break; post = p.y - hit[1] + 4; }
      if (p.y - post - m[1] < lo) { if (post > 14) { o.now = false; continue; } p.y = lo + post + m[1]; if (put.some(r => l < r[0] + r[2] && l + m[0] > r[0] && lo < r[1] + r[3] && lo + m[1] > r[1])) { o.now = false; continue; } }
      put.push([l, p.y - post - m[1], m[0], m[1]]); o.post = o.post == null || !o.vis ? post : o.post + (post - o.post) * .2;
      o.sp.style.marginLeft = dx.toFixed(1) + 'px'; o.el.style.setProperty('--post', o.post.toFixed(1) + 'px'); o.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
    }
    // Smoke: a trail from the fire you're looking at to each place it would change.
    const D = S.stop === 'app' && desk && !S.map ? desk.view() : null; let d = '';
    if (D && D.fire && !D.group && !D.at && !D.flood) { const a = V.project(V.town[D.fire].fire); for (const k of D.smoke) { const b = V.project(V.top(k)); b.y += 10; if (a.z < 1 && b.z < 1) d += `M${a.x.toFixed(1)} ${(a.y - 14).toFixed(1)}Q${((a.x + b.x) / 2).toFixed(1)} ${(Math.min(a.y, b.y) - 34).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`; } }
    if (d !== trailD) trailEl.setAttribute('d', trailD = d);
    for (const k in signs) { const o = signs[k]; if (o.now !== o.vis) { o.vis = o.now; o.el.classList.toggle('show', o.now); } }
  }

  /* ---------- events ---------- */
  const DO = {
    yes: b => decide(b.dataset.id, 'yes'), no: b => decide(b.dataset.id, 'no'), always: b => decide(b.dataset.id, 'always'), boat: nextBoat, close: closePanel, closelog: closeLog, next: nextFire,
    dismiss() { S.keeper = false; S.passed = 0; V.keeper('halcyon', 0); note('Sent the keeper home from Halcyon’s gate'); once(); },
    flood, fix, again() { S.recall = 'idle'; S.retry = 3; S.left = new Set(); V.dyeReset(); recall(); redraw(); },
    try(b) { S.try = b.dataset.id; fork(); aim(); }, choose: b => choose(b.dataset.id),
    unfork() { S.future = null; S.try = null; S.open.margin = 0; note('Reopened the Team tier price'); fork(); redraw(); aim(); },
    why: b => walk(S.place, +b.dataset.id), up() { S.walk.step++; drawWalk(); }, down() { S.walk.step--; drawWalk(); }, goto: b => go(b.dataset.id)
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-do]'); if (b) { if (b.closest('.sheetbox') && desk.act(b)) { drawSigns(); return; } const y = b.closest('.live'); DO[b.dataset.do](b); drawSigns(); if (y && !b.isConnected) { const n = y.querySelector('button:not([disabled]),input'); if (n) n.focus({ preventScroll: true }); } return; }
    if (e.target.closest('a,button,label,input,.card,.panel,.log,.band,.letter,.sheetbox') || S.stop === 'chat' || S.stop === 'quiet' && !S.map) return;
    let best, bd = 46; for (const k in M.places) { const p = V.project(V.top(k)), d = Math.hypot(p.x - e.clientX, p.y + 14 - e.clientY); if (p.z < 1 && d < bd) { bd = d; best = k; } } if (best) openPlace(best);
  });
  document.addEventListener('change', e => { const box = e.target.closest('.fixes') && e.target.closest('.ask,.today'); if (box) { const n = ticked(box).length, b = box.querySelector('[data-do=fix]'); b.textContent = n === FN ? `Approve all ${FN}` : n ? `Approve ${n} of ${FN}` : 'Leave everything as it is'; } });
  panel.addEventListener('submit', e => {
    e.preventDefault(); const i = panel.querySelector('.say input'), x = i.value.trim(), k = S.place; if (!x) return;
    if (/^\/(why|blame)/i.test(x)) { let n = talk[k].length - 1; while (n >= 0 && !talk[k][n].fact) n--; if (n >= 0) return walk(k, n); i.value = ''; i.placeholder = 'Nothing here rests on a fact yet'; return; }
    post(k, 'you', x); reply(k, x); panel.querySelector('.say input').focus();
  });
  $('#fires').onclick = nextFire; $('#toApp').onclick = () => go('app');
  $('#walkBtn').onclick = () => walk('tickets', talk.tickets.findIndex(m => m.fact));
  const toggleMap = () => { if (!panel.hidden) closePanel(); S.map = !S.map; $('#mapBtn').setAttribute('aria-pressed', S.map); root.classList.toggle('mapped', S.map); aim(); drawSigns(); };
  $('#mapBtn').onclick = toggleMap; $('#logBtn').onclick = () => { const o = logEl.hidden; if (!panel.hidden) closePanel(); logEl.hidden = !o; $('#logBtn').setAttribute('aria-expanded', o); if (o) drawLog(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (!panel.hidden) closePanel(); else if (S.map) toggleMap(); else closeLog(); drawSigns(); } else if (e.key.toLowerCase() === 'm' && !e.metaKey && !e.ctrlKey && !e.altKey && !/INPUT/.test(e.target.tagName)) toggleMap(); });
  if (matchMedia('(hover:hover)').matches && !still) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; aim(); });

  const stops = [...document.querySelectorAll('[data-stop]')]; let covered = false, openedAt = 0;
  function onScroll() {
    const mid = innerHeight * .55; let now = S.stop; for (const s of stops) { const r = s.getBoundingClientRect(); if (r.top < mid && r.bottom >= mid) now = s.dataset.stop; }
    const was = covered; covered = $('#letter').getBoundingClientRect().top <= 52; if (covered && !was) { if (S.map) toggleMap(); if (!panel.hidden) closePanel(); closeLog(); } root.classList.toggle('reading', covered); host.style.visibility = covered ? 'hidden' : '';
    if (!panel.hidden && Math.abs(scrollY - openedAt) > innerHeight * .35) closePanel();
    if (now !== S.stop) { S.stop = now; if (S.map) { S.map = false; $('#mapBtn').setAttribute('aria-pressed', false); root.classList.remove('mapped'); } if (now === 'fork' && !S.price) { S.price = true; light(); } aim(); drawSigns(); }
  }
  addEventListener('scroll', onScroll, { passive: true });
  new MutationObserver(() => { root.classList.toggle('near', !panel.hidden); if (!panel.hidden) openedAt = scrollY; drawSigns(); }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  let dpr = Math.min(devicePixelRatio || 1, small() ? 2 : 1.75);
  const size = () => { V.size(innerWidth, innerHeight, dpr); aim(); for (const k in signs) signs[k].w = {}; };
  addEventListener('resize', size);

  /** Everything a decision can change, so the app can take one back. */
  function snapshot() {
    const keep = JSON.stringify({ open: S.open, future: S.future, keeper: S.keeper, ttlN: S.ttlN, passed: S.passed, launch: S.launch, unread: S.unread, log: S.log }), said = JSON.stringify(talk), plan = M.springs.plan.says;
    return () => { Object.assign(S, JSON.parse(keep)); Object.assign(talk, JSON.parse(said)); M.springs.plan.says = plan; S.try = null; V.keeper('halcyon', S.keeper ? 1 : 0); for (const k in S.open) if (S.open[k] && !boats[M.decisions[k].at]) dock(M.decisions[k].at); fork(); redraw(); aim(); };
  }
  desk = window.Desk($('#desk'), { M, S, talk, name, esc, fill, says, plain, fires, askText, decide, choose, flood, fix, fixes, reach, words, reply, post, light, snapshot, still, small, aim: () => { aim(); drawSigns(); } });

  /* ---------- go ---------- */
  const hp = v3(HERO[0]), ht = v3(HERO[1]), dir = ht.clone().sub(hp).setY(0).normalize(); V.ledgeAt(hp.clone().addScaledVector(dir, 21).setY(38.2), ht.clone().setY(38.2));
  ['website', 'halcyon', 'bramble'].forEach(dock); light(); once(); recall(); fork(); size(); onScroll(); aim(true); drawSigns();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { for (const k in signs) signs[k].w = {}; });
  for (let i = 0; i < 3; i++) V.frame(.05, true); root.classList.add('on');
  let last = performance.now(), slow = 0, seen = 0, chat = 0, ci = 0, tickS = 0;
  function tick(now) {
    requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000); last = now; if (covered || document.hidden) return;
    if (dt > .012) { seen++; if (dt > .026 && dt < .05) slow++; if (seen > 90) { if (slow > 50 && dpr > 1) { dpr = Math.max(1, dpr - .35); V.size(innerWidth, innerHeight, dpr); } seen = slow = 0; } }
    if (S.walk && S.walk.u !== S.walk.to) { const w = S.walk; w.u += Math.sign(w.to - w.u) * Math.min(Math.abs(w.to - w.u), dt / 5); aim(); }
    if (S.recall === 'running') { const n = reach.places.filter(k => V.reached(stepAt[k])).length; document.querySelectorAll('.hit').forEach(el => { if (el.textContent != n) { el.textContent = n; drawSigns(); } }); if (V.dyeDone()) { S.recall = 'ready'; recall(); light(); drawSigns(); } }
    if (!still && (chat += dt) > 7) { chat = 0; const [k, f, x] = M.chatter[ci++ % M.chatter.length]; if (ci <= M.chatter.length * 2) { post(k, f, x, true, { r: 1 }); drawSigns(); } }
    V.frame(dt); placeSigns();
  }
  requestAnimationFrame(tick);
  if (q.has('debug')) window.__o = { V, S, aim, drawSigns, openPlace, go, desk };
})();
