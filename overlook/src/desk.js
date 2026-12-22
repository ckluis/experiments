/* The app itself. The valley is the top of the window; this is everything under it.
   Two screens: Today, which asks one question at a time, and a conversation. The less there is to do, the more view you get. */
(function () {
  const FIRE = '<svg class="fi" viewBox="0 0 16 20" aria-hidden="true"><path d="M8 0c1 4 7 6 7 12.5A7 7 0 0 1 8 20a7 7 0 0 1-7-7.5C1 9 3.5 8 4 5c1.5 1 2 2 2.2 3.5C8 6 8.5 3 8 0z"/></svg>';
  window.Desk = function (host, X) {
    const { M, S, talk, name, esc, fill, says, fires, words } = X, A = { at: null, later: [], did: null, undo: null, sure: null, fact: null, fold: new Set(), list: false, wait: null, seen: null };
    host.innerHTML = `<nav class="places" aria-label="Conversations"><input id="find" type="search" placeholder="Find anything" aria-label="Find a conversation, a fact or a message" autocomplete="off"><div class="rows"></div></nav><div class="tabs"><button type="button" data-do="today">Today</button><button type="button" data-do="list">Conversations</button></div><section class="main"></section>`;
    const nav = host.querySelector('.rows'), main = host.querySelector('.main'), find = host.querySelector('#find'), box = host;
    const cap = n => words[n] || n, agent = k => !!M.people[k].job, face = k => `<i class="face${agent(k) ? ' ag' : ''}" aria-hidden="true">${name(k)[0]}</i>`;

    /* ---------- what's waiting ---------- */
    const queue = () => { const l = fires(), rank = x => { const i = A.later.indexOf(x.id); return i < 0 ? -1 : i; }; if (S.recall === 'running') l.unshift({ id: 'recall', at: 'stripe' }); return l.sort((a, b) => (a.id === 'recall' ? -9 : rank(a)) - (b.id === 'recall' ? -9 : rank(b))); };
    const ask = id => id === 'price' ? { ask: 'What should the Team tier cost?', why: 'Ledger worked out both. Nothing changes until you choose.', by: 'ledger', undo: true, at: 'pricing' }
      : id === 'recall' ? { ask: S.recall === 'running' ? 'Finding what was built on it' : `${words[X.reach.places.length]} things were built on a wrong fact. Fix them?`, why: S.recall === 'running' ? 'Every agent notes the facts it reads, so the correction knows where to go.' : 'The agents have redone each one. Untick any you want left alone.' } : X.askText(id);
    const proof = {
      copy: () => '<figure class="proof hero-proof"><b>Ship it. <br>We’ll handle the scale.</b><span>Start free</span></figure>',
      ttl: () => `<figure class="proof"><small>The rule it follows</small><b>${says('pii')}</b><small>Set by Priya</small></figure>`,
      sign: () => '<figure class="proof terms"><div><b>3 years</b><small>same service terms</small></div><div><b>+12%</b><small>on today’s price</small></div><div><b>71%</b><small>margin, and our floor is 65%</small></div></figure>',
      margin: () => '<figure class="proof terms"><div><b>64%</b><small>margin at $24</small></div><div><b>65%</b><small>our floor</small></div></figure>'
    };
    function acts(id, d) {
      if (id === 'price') return `<div class="both">${['a', 'b'].map(k => { const F = M.futures[k]; return `<div><b>$${F.price}</b>${F.nums.slice(0, 2).map(n => `<p>${n[0]}: ${n[1]}</p>`).join('')}<button class="go2" data-do="price" data-id="${k}">Choose $${F.price}</button></div>`; }).join('')}</div>`;
      if (id === 'recall') return S.recall === 'running' ? `<p class="count"><b class="hit">0</b> of ${X.reach.places.length} conversations</p>` : `<ul class="fixes">${X.reach.places.map(k => { const f = X.fixes[k]; return `<li><label><input type="checkbox" value="${k}" checked><span><b>${f.what}</b> <s>${f.was}</s> ${f.now}</span></label></li>`; }).join('')}</ul><div class="acts"><button class="go2 hot" data-do="fix">Approve all ${X.reach.places.length}</button></div>`;
      if (A.sure === id) return `<div class="acts"><button class="go2 hot" data-do="yes" data-id="${id}">Yes, sign for good</button><button class="go2" data-do="unsure">Not yet</button></div>`;
      return `<div class="acts"><button class="go2 hot" data-do="yes" data-id="${id}">${d.yes}</button>${d.no ? `<button class="go2" data-do="no" data-id="${id}">${d.no}</button>` : ''}${d.always ? `<button class="go2" data-do="always" data-id="${id}">${d.always}</button>` : ''}</div>`;
    }
    const did = () => A.did ? `<p class="did" role="status">${A.did}.${A.undo ? ' <button class="ln" data-do="undo">Undo</button>' : ''}</p>` : '';

    function today() {
      const q = queue(), one = q[0];
      if (!one) return `<div class="today clear">${did()}<h2>Nothing needs you.</h2><p class="why">Ten agents are still working. You’ll see a fire if that changes.</p><ul class="digest">${M.digest.map(d => `<li><button data-do="open" data-id="${d[0]}">${d[1]}</button></li>`).join('')}</ul></div>`;
      const d = ask(one.id), pr = proof[one.id], rest = q.slice(1);
      return `<div class="today">${did()}<div class="one${pr ? ' with' : ''}"><div><p class="n">${S.recall === 'running' ? '' : FIRE}${S.recall === 'running' ? 'Correcting a fact' : q.length > 1 ? cap(q.length) + ' things need you' : 'One thing needs you'}</p><h2>${d.ask}</h2><p class="why">${d.why}</p>${pr ? pr() : ''}${acts(one.id, d)}${d.by ? `<p class="from">${name(d.by)} asked in <button class="ln" data-do="open" data-id="${d.at}">${M.places[d.at].n}</button>. ${d.undo ? 'You can undo this.' : 'You can’t undo this.'}</p>` : ''}</div></div>${rest.length ? `<div class="then"><p>After this</p><ul>${rest.map(r => `<li><button data-do="first" data-id="${r.id}">${ask(r.id).ask}</button></li>`).join('')}</ul></div>` : ''}</div>`;
    }

    /* ---------- a conversation ---------- */
    const mark = (m, k, i) => { const t = esc(fill(m.x, k)); return m.fact ? t.replace(/\[(.+?)\]/, (_, w) => `<button class="wd" data-do="fact" data-id="${i}" aria-expanded="${A.fact === i}">${w}</button>`) : t; };
    function margin(m, k) {
      const F = M.springs[m.fact], n = M.downstream(m.fact).places.filter(p => p !== k && talk[p].some(x => x.fact === m.fact)).length, may = M.may[m.f], old = m.fact === 'stripe' && S.left.has(k);
      return `<aside class="margin"><b>${says(m.fact)}</b><p>${name(F.filed)} filed this. ${F.sure ? `${name(F.sure)} confirmed it.` : 'Nobody has confirmed it.'}${n ? ` ${cap(n)} other ${n > 1 ? 'conversations use' : 'conversation uses'} it.` : ''}</p>${may ? `<p>${name(m.f)} may: ${may[0][0].toLowerCase() + may[0].slice(1)}. ${may[1] === 'you' ? 'You' : may[1]} said so.</p>` : ''}${old ? '<p>You chose to leave this one on the old number.</p>' : ''}${m.fact === 'stripe' && S.recall === 'idle' ? '<button class="ln" data-do="wrong">It’s five days now. Correct it</button>' : F.sure ? `<button class="ln" data-do="check" data-id="${m.fact}">Ask ${name(F.sure)} to check it</button>` : ''}</aside>`;
    }
    function convo(k) {
      const P = M.places[k], T = talk[k], rows = [], who = [...new Set(T.map(m => m.f))].filter(f => f !== 'you');
      for (let i = 0; i < T.length; i++) {
        const m = T[i];
        if (m.r) { let j = i; while (j + 1 < T.length && T[j + 1].r) j++; const run = T.slice(i, j + 1), open = A.fold.has(k + i); rows.push(`<div class="fold"><button data-do="fold" data-id="${k + i}" aria-expanded="${open}">${run.length} routine update${run.length > 1 ? 's' : ''} from ${[...new Set(run.map(x => name(x.f)))].join(' and ')}</button>${open ? run.map(x => `<p><time>${x.t}</time> ${esc(x.x)}</p>`).join('') : ''}</div>`); i = j; continue; }
        const same = i && !T[i - 1].r && T[i - 1].f === m.f;
        rows.push(`<div class="m${same ? ' same' : ''}">${same ? '' : face(m.f)}<div class="b">${same ? '' : `<p class="h"><b>${name(m.f)}</b> ${agent(m.f) ? M.people[m.f].job + ' agent, ' : ''}${m.t}</p>`}<p>${mark(m, k, i)}</p></div>${A.fact === i && m.fact ? margin(m, k) : ''}</div>`);
      }
      const ds = fires().filter(f => f.at === k).map(f => { const d = ask(f.id); return `<div class="m askin"><i class="face hot" aria-hidden="true">${FIRE}</i><div class="b"><p class="q">${d.ask}</p><p>${d.why}</p>${acts(f.id, d)}<p class="from">${d.undo ? 'You can undo this.' : 'You can’t undo this.'}</p></div></div>`; }).join('');
      return `<header><h2 tabindex="-1">${P.n}</h2><p>${who.map(name).join(', ')} and you</p>${k === 'halcyon' && S.keeper ? '<p class="rule">You always allow a 24-hour limit here, for 30 days. <button class="ln" data-do="dismiss">Stop</button></p>' : ''}</header><div class="talk">${rows.join('')}${ds}${A.wait === k ? '<p class="wait" role="status">Checking the facts on file…</p>' : ''}${did()}</div><form class="write"><input id="line" aria-label="Message ${P.n}" placeholder="Write a message, or ask “when do we launch?”" autocomplete="off"><button class="go2">Send</button></form>`;
    }

    /* ---------- the list ---------- */
    function rows() {
      const x = find.value.trim().toLowerCase(), hot = new Set(fires().map(f => f.at)), here = k => k === A.at ? ' aria-current="page"' : '';
      const row = k => `<button data-do="open" data-id="${k}"${here(k)}>${M.places[k].n}${hot.has(k) ? FIRE + '<span class="sr">needs you</span>' : S.said[k] ? '<i class="dot"></i><span class="sr">new</span>' : ''}</button>`;
      if (!x) return `<button data-do="today" class="td"${A.at ? '' : ' aria-current="page"'}>Today</button>` + M.groups.map(g => `<h3>${g[0]}</h3>${g[1].map(row).join('')}`).join('');
      const P = Object.keys(M.places).filter(k => (M.places[k].n + ' ' + M.places[k].ch).toLowerCase().includes(x)), hits = [];
      for (const k in talk) talk[k].forEach((m, i) => { const t = X.plain(fill(m.x, k)); if (!m.r && (t + ' ' + name(m.f)).toLowerCase().includes(x)) hits.push(`<button data-do="open" data-id="${k}" data-i="${i}" class="hitrow"><b>${name(m.f)}, ${M.places[k].n}</b>${esc(t.length > 74 ? t.slice(0, 72) + '…' : t)}</button>`); });
      const F = Object.keys(M.springs).filter(k => says(k).toLowerCase().includes(x));
      return (P.length ? '<h3>Conversations</h3>' + P.map(row).join('') : '') + (F.length ? '<h3>Facts</h3>' + F.map(k => `<p class="factrow">${says(k)}</p>`).join('') : '') + (hits.length ? '<h3>Messages</h3>' + hits.slice(0, 7).join('') : '') || '<p class="factrow">Nothing matches that.</p>';
    }

    /* ---------- drawing ---------- */
    let htmlMain = '', htmlNav = '';
    const strip = () => { const H = innerHeight, s = X.small(); return Math.round(A.at ? H * (s ? .2 : .24) : queue().length ? H * (s ? .24 : .31) : H * (s ? .4 : .5)); };
    function draw() {
      if (A.at && S.stop === 'app') { delete S.unread[A.at]; delete S.said[A.at]; }
      const n = rows(); if (n !== htmlNav) { nav.innerHTML = htmlNav = n; }
      host.classList.toggle('listing', A.list); host.querySelectorAll('.tabs button').forEach((b, i) => b.setAttribute('aria-pressed', i ? A.list : !A.list && !A.at));
      const key = A.at || 'today:' + (queue()[0] || {}).id, h = A.at ? convo(A.at) : today();
      if (h !== htmlMain) {
        const line = main.querySelector('#line'), val = line && line.value, foc = line && document.activeElement === line, t = main.querySelector('.talk'), end = !t || t.scrollHeight - t.scrollTop - t.clientHeight < 60, y = t ? t.scrollTop : 0, same = A.seen === key;
        main.innerHTML = htmlMain = h; main.classList.toggle('talking', !!A.at);
        if (!same) { main.classList.remove('in'); void main.offsetWidth; main.classList.add('in'); main.scrollTop = 0; }
        const t2 = main.querySelector('.talk'), l2 = main.querySelector('#line'); if (l2 && same && val) l2.value = val; if (foc && same && l2) l2.focus({ preventScroll: true });
        if (t2) t2.scrollTop = !same || end ? t2.scrollHeight : y; A.seen = key;
      }
      host.style.setProperty('--strip', strip() + 'px');
    }
    const move = () => { draw(); X.aim(); };
    function open(k, i) { A.at = k; A.list = false; A.fact = null; A.did = A.undo = null; A.sure = null; delete S.unread[k]; delete S.said[k]; X.light(); move(); if (i != null) { const t = main.querySelector('.talk'), b = main.querySelector(`.wd[data-id="${i}"]`); if (b) b.scrollIntoView({ block: 'nearest' }); } const h = main.querySelector('h2'); if (h) h.focus({ preventScroll: true }); }
    function home() { A.at = null; A.list = false; A.fact = null; A.sure = null; move(); }
    function decided(fn, id, text) {
      const back = X.snapshot(), undo = id && ask(id).undo; A.sure = null; A.later = A.later.filter(x => x !== id); fn();
      A.did = text || S.log[0][1]; A.undo = undo ? () => { back(); A.did = A.undo = null; if (id) A.later = A.later.filter(x => x !== id); } : null; htmlMain = ''; move();
      const b = main.querySelector('.go2,.digest button'); if (b && !X.small()) b.focus({ preventScroll: true });
    }
    const DO = {
      today: home, list() { A.list = !A.list; draw(); }, open: b => open(b.dataset.id, b.dataset.i), undo() { A.undo && A.undo(); move(); },
      first(b) { const id = b.dataset.id; A.did = A.undo = null; A.sure = null; A.later = queue().map(x => x.id).filter(x => x !== id); A.later.unshift(id); move(); },
      yes(b) { const id = b.dataset.id; if (!ask(id).undo && A.sure !== id) { A.sure = id; draw(); main.querySelector('.go2.hot').focus({ preventScroll: true }); } else decided(() => X.decide(id, 'yes'), id); },
      no: b => decided(() => X.decide(b.dataset.id, 'no'), b.dataset.id), always: b => decided(() => X.decide(b.dataset.id, 'always'), b.dataset.id, 'Halcyon can now do this for 30 days without asking you'),
      price: b => decided(() => X.choose(b.dataset.id), 'price'), unsure() { A.sure = null; draw(); },
      fact(b) { const i = +b.dataset.id; A.fact = A.fact === i ? null : i; draw(); const f = main.querySelector(`.wd[data-id="${i}"]`); if (f) f.focus({ preventScroll: true }); const n = main.querySelector('.margin'); if (n) { const t = main.querySelector('.talk').getBoundingClientRect(), r = n.parentNode.getBoundingClientRect(), e = Math.max(r.bottom, n.getBoundingClientRect().top + n.scrollHeight); if (r.top < t.top || e > t.bottom) main.querySelector('.talk').scrollTop += r.top - t.top - 8; } },
      fold(b) { const k = b.dataset.id; A.fold.has(k) ? A.fold.delete(k) : A.fold.add(k); const t = main.querySelector('.talk'), y = t.scrollTop; draw(); main.querySelector('.talk').scrollTop = y; },
      wrong() { A.fact = null; A.at = null; A.did = 'You corrected a fact: Stripe retries for 5 days, not 3'; A.undo = null; X.flood('you'); move(); },
      check(b) { const F = M.springs[b.dataset.id], k = A.at; A.fact = null; X.post(k, 'you', `${name(F.sure)}, is this still right? “${says(b.dataset.id)}”`); setTimeout(() => X.post(k, F.sure, 'Just checked. Still right.'), X.still ? 200 : 1800); }
    };
    find.addEventListener('input', () => draw());
    find.addEventListener('keydown', e => { if (e.key === 'Escape') { find.value = ''; draw(); e.stopPropagation(); } if (e.key === 'Enter') { const b = nav.querySelector('[data-do=open]'); if (b) { find.value = ''; open(b.dataset.id, b.dataset.i); } } });
    host.addEventListener('submit', e => { e.preventDefault(); const i = main.querySelector('#line'), x = i.value.trim(), k = A.at; if (!x) return; i.value = ''; A.wait = k; X.post(k, 'you', x); X.reply(k, x); setTimeout(() => { A.wait = null; draw(); }, X.still ? 210 : 1310); });
    addEventListener('resize', draw);
    addEventListener('keydown', e => { if (S.stop !== 'app' || e.metaKey || e.ctrlKey || e.altKey || /INPUT/.test(e.target.tagName)) return; if (e.key === '/') { e.preventDefault(); A.list = true; draw(); find.focus(); } else if (e.key === 'Escape' && A.at && !S.map) home(); });
    draw();
    return {
      draw, open, at: () => A.at, home, act(b) { const f = DO[b.dataset.do]; if (f) { f(b); return true; } return false; },
      next() { const q = queue(); if (A.at) return home(); if (q.length > 1) DO.first({ dataset: { id: q[1].id } }); },
      view() { const t = strip(), bar = 52; return { at: A.at, flood: !A.at && (S.recall === 'running' || S.recall === 'ready'), clear: !A.at && !queue().length, top: bar + t, mid: (bar + t / 2) / innerHeight }; }
    };
  };
})();
