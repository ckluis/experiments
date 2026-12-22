/* The app itself. The valley is the top of the window; this is everything under it.
   Today asks one question at a time and shows what each answer changes across the org. A customer (or team) page has its
   fires, the smoke from fires elsewhere, its projects and its main channel. A project is a conversation with a status.
   A fire is a decision that starts here. Smoke is somebody else's decision that will change something here. */
(function () {
  const FIRE = '<svg class="fi" viewBox="0 0 16 20" aria-hidden="true"><path d="M8 0c1 4 7 6 7 12.5A7 7 0 0 1 8 20a7 7 0 0 1-7-7.5C1 9 3.5 8 4 5c1.5 1 2 2 2.2 3.5C8 6 8.5 3 8 0z"/></svg>';
  window.Desk = function (host, X) {
    const { M, S, talk, name, esc, fill, says, fires, words } = X, N = M.nodes;
    // `node` is the customer or team being looked at, `at` the project conversation, neither means Today.
    const A = { node: null, at: null, later: [], did: null, undo: null, sure: null, fact: null, fold: new Set(), list: false, wait: null, seen: null };
    host.innerHTML = `<nav class="places" aria-label="Customers, teams and projects"><input id="find" type="search" placeholder="Find anything" aria-label="Find a customer, a project, a fact or a message" autocomplete="off"><div class="rows"></div></nav><div class="tabs"><button type="button" data-do="today">Today</button><button type="button" data-do="list">Customers and teams</button></div><section class="main"></section>`;
    const nav = host.querySelector('.rows'), main = host.querySelector('.main'), find = host.querySelector('#find');
    const cap = n => words[n] || n, low = n => String(cap(n)).toLowerCase(), agent = k => !!M.people[k].job, face = k => `<i class="face${agent(k) ? ' ag' : ''}" aria-hidden="true">${name(k)[0]}</i>`;
    const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

    /* ---------- the org ---------- */
    const owner = {}; for (const id in N) if (!N[id].nodes) { owner[N[id].main] = id; N[id].kids.forEach(k => owner[k] = id); }
    const holds = id => N[id].nodes ? N[id].nodes.flatMap(holds) : [...N[id].kids, N[id].main];
    const customer = id => N[id].up === 'customers', chan = () => A.at || (A.node && N[A.node].main);
    const label = (k, short) => !M.projects[k] ? N[owner[k]].n : short ? M.projects[k].n : owner[k] && customer(owner[k]) ? `${N[owner[k]].n}: ${M.projects[k].n}` : M.projects[k].n;
    const past = id => id === 'price' ? S.future : !S.open[id];
    const state = k => { const P = M.projects[k]; return fill(P.after && past(P.after[0]) ? P.after[1] : P.state); };

    /* ---------- fires and smoke ---------- */
    const queue = () => { const l = fires(), rank = x => { const i = A.later.indexOf(x.id); return i < 0 ? 99 : i; }; if (S.recall === 'running') l.unshift({ id: 'recall', at: 'stripe' }); return l.sort((a, b) => (a.id === 'recall' ? -9 : rank(a)) - (b.id === 'recall' ? -9 : rank(b))); };
    function hits(id) {
      const H = M.smoke[id]; if (!H) return [];
      return H.hits.filter(h => !(id === 'sign' && h.p === 'pricing' && S.future === 'b')).map(h => id === 'sign' && h.p === 'pricing' && S.future ? { p: h.p, by: h.by, x: ['Margin is 64% at the new price, under our floor', 'You can reopen the price first'] } : h);
    }
    const firesIn = id => { const h = new Set(holds(id)); return fires().filter(f => h.has(f.at)); };
    const smokeIn = id => { const h = new Set(holds(id)), l = []; for (const f of fires()) if (!h.has(f.at)) for (const x of hits(f.id)) if (h.has(x.p)) l.push({ f, x }); return l; };
    const smokeAt = k => fires().filter(f => f.at !== k).flatMap(f => hits(f.id).filter(x => x.p === k).map(x => ({ f, x })));
    const ask = id => id === 'price' ? { ask: 'What should the Team tier cost?', why: 'Ledger worked out both prices. $24 costs $1,240 a month but keeps more people. $29 keeps the revenue and loses a few.', by: 'ledger', undo: true, at: 'pricing' }
      : id === 'recall' ? { ask: S.recall === 'running' ? 'Finding what was built on it' : `${words[X.reach.places.length]} things were built on a wrong fact. Fix them?`, why: S.recall === 'running' ? 'Every agent notes the facts it reads, so the correction knows where to go.' : 'The agents have redone each one. Untick any you want left alone.' } : X.askText(id);

    /** What each answer changes elsewhere, one row per place, one column per answer. */
    function ripple(id) {
      const H = hits(id); if (!H.length) return ''; const C = M.smoke[id].cols;
      return `<table class="ripple"><caption class="sr">What each answer changes elsewhere</caption><thead><tr><th>This also touches</th><th>${C[0]}</th><th>${C[1]}</th></tr></thead><tbody>${H.map(h => { const o = owner[h.p]; return `<tr><th><button data-do="open" data-id="${h.p}"><b>${N[o].n}</b> ${M.projects[h.p].n}</button></th><td data-l="${C[0]}">${h.x[0]}</td><td data-l="${C[1]}">${h.x[1]}</td></tr>`; }).join('')}</tbody></table>`;
    }
    function acts(id, d) {
      if (id === 'price') return `<div class="acts">${['a', 'b'].map(k => `<button class="go2 hot" data-do="price" data-id="${k}">Choose $${M.futures[k].price}</button>`).join('')}</div>`;
      if (id === 'recall') return S.recall === 'running' ? `<p class="count"><b class="hit">0</b> of ${X.reach.places.length} conversations</p>` : `<ul class="fixes">${X.reach.places.map(k => { const f = X.fixes[k]; return `<li><label><input type="checkbox" value="${k}" checked><span><b>${f.what}</b> <s>${f.was}</s> ${f.now}</span></label></li>`; }).join('')}</ul><div class="acts"><button class="go2 hot" data-do="fix">Approve all ${X.reach.places.length}</button></div>`;
      if (A.sure === id) return `<div class="acts"><button class="go2 hot" data-do="yes" data-id="${id}">Yes, sign for good</button><button class="go2" data-do="unsure">Not yet</button></div>`;
      return `<div class="acts"><button class="go2 hot" data-do="yes" data-id="${id}">${d.yes}</button>${d.no ? `<button class="go2${id === 'copy' ? ' hot' : ''}" data-do="no" data-id="${id}">${d.no}</button>` : ''}${d.always ? `<button class="go2" data-do="always" data-id="${id}">${d.always}</button>` : ''}${id === 'sign' && !S.future ? '<button class="go2" data-do="first" data-id="price">Settle the price first</button>' : ''}</div>`;
    }
    const did = () => A.did ? `<p class="did" role="status">${A.did}.${A.undo ? ' <button class="ln" data-do="undo">Undo</button>' : ''}</p>` : '';
    const trail = k => { const o = owner[k]; return `${N[o].up ? N[N[o].up].n + ' / ' : ''}<button class="ln" data-do="open" data-id="${o}">${N[o].n}</button>`; };

    /* ---------- Today ---------- */
    function today() {
      const q = queue(), one = q[0];
      if (!one) return `<div class="today clear">${did()}<h2>Nothing needs you.</h2><p class="why">Ten agents are still working. You’ll see a fire if that changes.</p><ul class="digest">${M.digest.map(d => `<li><button data-do="open" data-id="${d[0]}">${d[1]}</button></li>`).join('')}</ul></div>`;
      const d = ask(one.id), rest = q.slice(1), run = S.recall === 'running';
      return `<div class="today">${did()}<div class="cols"><div class="one"><p class="n">${run ? '' : FIRE}${run ? 'Correcting a fact' : d.at ? `<button data-do="open" data-id="${owner[d.at]}">${N[owner[d.at]].n}</button><span>${M.projects[d.at].n}</span>` : 'A wrong fact'}</p><h2>${d.ask}</h2><p class="why">${d.why}</p>${ripple(one.id)}${acts(one.id, d)}${d.by ? `<p class="from">${name(d.by)} is asking. <button class="ln" data-do="open" data-id="${d.at}">Read the conversation</button>. ${d.undo ? 'You can undo this.' : 'You can’t undo this.'}</p>` : ''}</div>${rest.length ? `<div class="then"><p>${cap(rest.length)} more after this</p><ul>${rest.map(r => { const e = ask(r.id); return `<li><button data-do="first" data-id="${r.id}"><small>${e.at ? N[owner[e.at]].n : 'A wrong fact'}</small>${e.ask}</button></li>`; }).join('')}</ul></div>` : ''}</div></div>`;
    }

    /* ---------- messages, on any page ---------- */
    const mark = (m, k, i) => { const t = esc(fill(m.x, k)); return m.fact ? t.replace(/\[(.+?)\]/, (_, w) => `<button class="wd" data-do="fact" data-id="${i}" aria-expanded="${A.fact === i}">${w}</button>`) : t; };
    function margin(m, k) {
      const F = M.springs[m.fact], n = M.downstream(m.fact).places.filter(p => p !== k && talk[p].some(x => x.fact === m.fact)).length, may = M.may[m.f], old = m.fact === 'stripe' && S.left.has(k);
      return `<aside class="margin"><b>${says(m.fact)}</b><p>${name(F.filed)} filed this. ${F.sure ? `${name(F.sure)} confirmed it.` : 'Nobody has confirmed it.'}${n ? ` ${cap(n)} other ${n > 1 ? 'conversations use' : 'conversation uses'} it.` : ''}</p>${may ? `<p>${name(m.f)} may: ${may[0][0].toLowerCase() + may[0].slice(1)}. ${may[1] === 'you' ? 'You' : may[1]} said so.</p>` : ''}${old ? '<p>You chose to leave this one on the old number.</p>' : ''}${m.fact === 'stripe' && S.recall === 'idle' ? '<button class="ln" data-do="wrong">It’s five days now. Correct it</button>' : F.sure ? `<button class="ln" data-do="check" data-id="${m.fact}">Ask ${name(F.sure)} to check it</button>` : ''}</aside>`;
    }
    function lines(k) {
      const T = talk[k], rows = [];
      for (let i = 0; i < T.length; i++) {
        const m = T[i];
        if (m.r) { let j = i; while (j + 1 < T.length && T[j + 1].r) j++; const run = T.slice(i, j + 1), open = A.fold.has(k + i); rows.push(`<div class="fold"><button data-do="fold" data-id="${k + i}" aria-expanded="${open}">${run.length} routine update${run.length > 1 ? 's' : ''} from ${list([...new Set(run.map(x => name(x.f)))])}</button>${open ? run.map(x => `<p><time>${x.t}</time> ${esc(x.x)}</p>`).join('') : ''}</div>`); i = j; continue; }
        const same = i && !T[i - 1].r && T[i - 1].f === m.f;
        rows.push(`<div class="m${same ? ' same' : ''}">${same ? '' : face(m.f)}<div class="b">${same ? '' : `<p class="h"><b>${name(m.f)}</b> ${agent(m.f) ? M.people[m.f].job + ' agent, ' : ''}${m.t}</p>`}<p>${mark(m, k, i)}</p></div>${A.fact === i && m.fact ? margin(m, k) : ''}</div>`);
      }
      return rows.join('') + (A.wait === k ? '<p class="wait" role="status">Checking the facts on file…</p>' : '');
    }
    const write = (k, n) => `<form class="write"><input id="line" aria-label="Message ${n}" placeholder="${N[k] || !A.at ? `Message ${n}` : `Message ${n}, or ask “when do we launch?”`}" autocomplete="off"><button class="go2">Send</button></form>`;
    /** One piece of smoke: whose decision it is, and what it does here, both ways. */
    const puff = ({ f, x }) => { const C = M.smoke[f.id].cols; return `<li><button data-do="decide" data-id="${f.id}"><small>${N[owner[f.at]].n} is deciding</small> <b>${ask(f.id).ask}</b></button><dl>${C.map((c, i) => `<div><dt>${c}</dt><dd>${x.x[i]}</dd></div>`).join('')}</dl></li>`; };

    /* ---------- a project ---------- */
    function convo(k) {
      const P = M.projects[k], due = fill(P.due), sm = smokeAt(k);
      const ds = fires().filter(f => f.at === k).map(f => { const d = ask(f.id); return `<div class="m askin"><i class="face hot" aria-hidden="true">${FIRE}</i><div class="b"><p class="q">${d.ask}</p><p>${d.why}</p>${ripple(f.id)}${acts(f.id, d)}<p class="from">${d.undo ? 'You can undo this.' : 'You can’t undo this.'}</p></div></div>`; }).join('');
      return `<header><p class="crumb">${trail(k)}</p><h2 tabindex="-1">${P.n}</h2><p>${state(k)}${due ? `. ${due}` : ''}</p>${k === 'halcyon' && S.keeper ? '<p class="rule">You always allow a 24-hour limit here, for 30 days. <button class="ln" data-do="dismiss">Stop</button></p>' : ''}</header>${sm.length ? `<details class="haze"><summary>${sm.length > 1 ? cap(sm.length) + ' decisions elsewhere change this' : 'A decision elsewhere changes this'}</summary><ul class="puffs">${sm.map(s => puff(s)).join('')}</ul></details>` : ''}<div class="talk">${lines(k)}${ds}${did()}</div>${write(k, P.n)}`;
    }

    /* ---------- a customer or a team ---------- */
    function page(id) {
      const O = N[id], own = firesIn(id), sm = new Set(smokeIn(id).map(s => s.f.id)).size, k = O.main, who = [...new Set(talk[k].filter(m => !m.r && m.f !== 'you').map(m => name(m.f))), 'you'];
      const sum = own.length ? `${cap(own.length)} fire${own.length > 1 ? 's' : ''} here.${sm ? ` Smoke from ${low(sm)} decision${sm > 1 ? 's' : ''} elsewhere.` : ''}` : sm ? `No fires here. Smoke from ${low(sm)} decision${sm > 1 ? 's' : ''} elsewhere.` : 'Nothing here needs you, and nothing elsewhere will change it.';
      const kids = O.kids.map(p => { const mine = own.filter(f => f.at === p), sk = smokeAt(p); return `<li><button class="pr" data-do="open" data-id="${p}"><b>${M.projects[p].n}</b><em>${fill(M.projects[p].due)}</em><span>${state(p)}</span></button>${mine.map(f => `<div class="burn">${FIRE}<b>${ask(f.id).ask}</b><button class="go2 hot" data-do="decide" data-id="${f.id}">Decide</button></div>`).join('')}${sk.length ? `<ul class="puffs">${sk.map(puff).join('')}</ul>` : ''}</li>`; }).join('');
      return `<div class="acct"><div class="left"><header>${O.up ? `<p class="crumb"><button class="ln" data-do="open" data-id="${O.up}">${N[O.up].n}</button></p>` : ''}<h2 tabindex="-1">${O.n}</h2><p>${fill(O.about.join(', ')).replace(/^./, c => c.toUpperCase())}</p></header>${did()}<p class="sum">${sum}</p><ul class="kids">${kids}</ul></div>
        <div class="right"><h3>Main channel <span>${list(who)}</span></h3><div class="talk">${lines(k)}</div>${write(k, O.n)}</div></div>`;
    }

    /* ---------- everyone at once ---------- */
    function overview(id) {
      const L = N[id].nodes, on = L.filter(c => firesIn(c).length), sm = L.filter(c => !firesIn(c).length && smokeIn(c).length);
      const head = on.length ? `${on.length === L.length ? 'All ' + low(L.length) : cap(on.length) + ' of ' + low(L.length)} ${on.length > 1 ? 'have' : 'has'} a fire.` : sm.length ? 'No fires. Some smoke.' : 'All clear.';
      return `<div class="over"><p class="crumb">${N[id].n}</p><h2 tabindex="-1">${head}</h2><ul>${L.map(c => { const f = firesIn(c), s = [...new Set(smokeIn(c).map(x => x.f.id))]; return `<li><button data-do="open" data-id="${c}"><b>${N[c].n}</b><span>${f.length ? `<strong>${ask(f[0].id).ask}</strong>` : ''}${s.length ? `<span>${f.length ? 'Also changes with' : 'Changes with'} ${s.length > 1 ? low(s.length) + ' decisions' : 'one decision'} elsewhere</span>` : f.length ? '' : '<span>Nothing needs you</span>'}</span><em>${c === 'brambleco' && !S.open.sign ? 'Signed for three years' : N[c].next}</em></button></li>`; }).join('')}</ul></div>`;
    }

    /* ---------- the list ---------- */
    function rows() {
      const x = find.value.trim().toLowerCase(), cur = A.at || A.node, here = k => k === cur ? ' aria-current="page"' : '';
      const mk = id => { const f = firesIn(id).length; return f ? `<em class="f">${FIRE}${f}<span class="sr"> ${f > 1 ? 'fires' : 'fire'}</span></em>` : smokeIn(id).length ? '<em>smoke</em>' : ''; };
      const kid = p => `<button class="kid" data-do="open" data-id="${p}"${here(p)}>${M.projects[p].n}${fires().some(f => f.at === p) ? `<em class="f">${FIRE}<span class="sr">fire</span></em>` : smokeAt(p).length ? '<em>smoke</em>' : ''}</button>`;
      const open = A.at ? owner[A.at] : A.node, node = id => `<button data-do="open" data-id="${id}"${here(id)} class="${N[id].up ? 'cust' : 'area'}">${N[id].n}${N[id].nodes ? '' : mk(id)}</button>${N[id].nodes ? N[id].nodes.map(node).join('') : open === id ? N[id].kids.map(kid).join('') : ''}`;
      if (!x) return `<button data-do="today" class="area"${cur ? '' : ' aria-current="page"'}>Today${queue().length ? `<em class="f">${FIRE}${queue().length}<span class="sr"> waiting</span></em>` : ''}</button>` + M.org.map(node).join('');
      const P = Object.keys(N).filter(k => N[k].n.toLowerCase().includes(x)), J = Object.keys(M.places).filter(k => N[owner[k]].main !== k && label(k).toLowerCase().includes(x)), F = Object.keys(M.springs).filter(k => says(k).toLowerCase().includes(x)), H = [];
      for (const k in talk) talk[k].forEach((m, i) => { const t = X.plain(fill(m.x, k)); if (!m.r && (t + ' ' + name(m.f)).toLowerCase().includes(x)) H.push(`<button data-do="open" data-id="${k}" data-i="${i}" class="hitrow"><b>${name(m.f)}, ${label(k)}</b>${esc(t.length > 74 ? t.slice(0, 72) + '…' : t)}</button>`); });
      return (P.length + J.length ? '<h3>Customers, teams and projects</h3>' + P.map(k => `<button data-do="open" data-id="${k}">${N[k].n}</button>`).join('') + J.map(k => `<button data-do="open" data-id="${k}">${label(k)}</button>`).join('') : '') + (F.length ? '<h3>Facts</h3>' + F.map(k => `<p class="factrow">${says(k)}</p>`).join('') : '') + (H.length ? '<h3>Messages</h3>' + H.slice(0, 7).join('') : '') || '<p class="factrow">Nothing matches that.</p>';
    }

    /* ---------- drawing ---------- */
    let htmlMain = '', htmlNav = '';
    const strip = () => { const H = innerHeight, s = X.small(); return Math.round(A.at || A.node ? H * (s ? .19 : .23) : queue().length ? H * (s ? .22 : .29) : H * (s ? .4 : .5)); };
    function draw() {
      const c = chan(); if (c && S.stop === 'app') delete S.unread[c];
      const n = rows(); if (n !== htmlNav) { nav.innerHTML = htmlNav = n; }
      host.classList.toggle('listing', A.list); host.querySelectorAll('.tabs button').forEach((b, i) => b.setAttribute('aria-pressed', i ? A.list : !A.list && !A.at && !A.node));
      const key = A.at || A.node || 'today:' + (queue()[0] || {}).id, h = A.at ? convo(A.at) : A.node ? N[A.node].nodes ? overview(A.node) : page(A.node) : today();
      if (h !== htmlMain) {
        const line = main.querySelector('#line'), val = line && line.value, foc = line && document.activeElement === line, t = main.querySelector('.talk'), end = !t || t.scrollHeight - t.scrollTop - t.clientHeight < 60, y = t ? t.scrollTop : 0, same = A.seen === key, wide = main.querySelector('details') && main.querySelector('details').open;
        main.innerHTML = htmlMain = h; main.classList.toggle('talking', !!A.at); main.classList.toggle('paged', !!A.node && !A.at && !N[A.node].nodes);
        if (!same) { main.classList.remove('in'); void main.offsetWidth; main.classList.add('in'); main.scrollTop = 0; }
        const t2 = main.querySelector('.talk'), l2 = main.querySelector('#line'), dt = main.querySelector('details'); if (dt && same && wide) dt.open = true; if (l2 && same && val) l2.value = val; if (foc && same && l2) l2.focus({ preventScroll: true });
        if (t2) t2.scrollTop = !same || end ? t2.scrollHeight : y; A.seen = key;
      }
      host.style.setProperty('--strip', strip() + 'px');
    }
    const move = () => { draw(); X.aim(); };
    function open(k, i) {
      const n = N[k] ? k : owner[k], top = N[k] || N[n].main === k; A.node = top ? n : null; A.at = top ? null : k; A.list = false; A.fact = null; A.did = A.undo = null; A.sure = null; find.value = ''; if (chan()) delete S.unread[chan()];
      X.light(); move(); if (i != null) { const b = main.querySelector(`.wd[data-id="${i}"]`); if (b) b.scrollIntoView({ block: 'nearest' }); } const h = main.querySelector('h2'); if (h) h.focus({ preventScroll: true });
    }
    function home() { A.at = A.node = null; A.list = false; A.fact = null; A.sure = null; move(); }
    /** Make a decision, then tell every place it touched. */
    function decided(fn, id, way, text) {
      const back = X.snapshot(), order = queue().map(x => x.id), undo = ask(id).undo, H = hits(id); A.sure = null; A.later = A.later.filter(x => x !== id); fn(); const said = text || S.log[0][1];
      for (const h of H) if (!(h.told === way)) X.post(h.p, h.by, `${said}. ${h.x[way]}.`, true);
      A.did = said + (H.length ? `, and told ${low(H.length)} other ${H.length > 1 ? 'conversations' : 'conversation'}` : ''); A.undo = undo ? () => { A.later = order; back(); A.did = A.undo = null; } : null; htmlMain = ''; move();
      const b = main.querySelector('.go2,.digest button'); if (b && !X.small()) b.focus({ preventScroll: true });
    }
    const DO = {
      today: home, list() { A.list = !A.list; draw(); }, open: b => open(b.dataset.id, b.dataset.i), undo() { A.undo && A.undo(); move(); },
      first(b) { const id = b.dataset.id; A.did = A.undo = null; A.sure = null; A.later = [id, ...queue().map(x => x.id).filter(x => x !== id)]; move(); },
      decide(b) { A.at = A.node = null; DO.first(b); },
      yes(b) { const id = b.dataset.id; if (!ask(id).undo && A.sure !== id) { A.sure = id; draw(); main.querySelector('.go2.hot').focus({ preventScroll: true }); } else decided(() => X.decide(id, 'yes'), id, 0); },
      no: b => decided(() => X.decide(b.dataset.id, 'no'), b.dataset.id, 1), always: b => decided(() => X.decide(b.dataset.id, 'always'), b.dataset.id, 0, 'Halcyon can now do this for 30 days without asking you'),
      price: b => decided(() => X.choose(b.dataset.id), 'price', b.dataset.id === 'a' ? 0 : 1), unsure() { A.sure = null; draw(); },
      fact(b) { const i = +b.dataset.id; A.fact = A.fact === i ? null : i; draw(); const f = main.querySelector(`.wd[data-id="${i}"]`); if (f) f.focus({ preventScroll: true }); const n = main.querySelector('.margin'); if (n) { const T = main.querySelector('.talk'), t = T.getBoundingClientRect(), r = n.parentNode.getBoundingClientRect(), e = Math.max(r.bottom, n.getBoundingClientRect().top + n.scrollHeight); if (r.top < t.top || e > t.bottom) T.scrollTop += r.top - t.top - 8; } },
      fold(b) { const k = b.dataset.id; A.fold.has(k) ? A.fold.delete(k) : A.fold.add(k); const y = main.querySelector('.talk').scrollTop; draw(); main.querySelector('.talk').scrollTop = y; },
      fix(b) { X.fix(b); A.did = S.log[0][1]; A.undo = null; htmlMain = ''; move(); },
      wrong() { A.fact = null; A.at = A.node = null; A.did = 'You corrected a fact: Stripe retries for 5 days, not 3'; A.undo = null; X.flood('you'); move(); },
      check(b) { const F = M.springs[b.dataset.id], k = chan(); A.fact = null; X.post(k, 'you', `${name(F.sure)}, is this still right? “${says(b.dataset.id)}”`); setTimeout(() => X.post(k, F.sure, 'Just checked. Still right.'), X.still ? 200 : 1800); }
    };
    find.addEventListener('input', () => draw());
    find.addEventListener('keydown', e => { if (e.key === 'Escape') { find.value = ''; draw(); e.stopPropagation(); } if (e.key === 'Enter') { const b = nav.querySelector('[data-do=open]'); if (b) open(b.dataset.id, b.dataset.i); } });
    host.addEventListener('submit', e => { e.preventDefault(); const i = main.querySelector('#line'), x = i.value.trim(), k = chan(); if (!x) return; i.value = ''; A.wait = k; X.post(k, 'you', x); X.reply(k, x); setTimeout(() => { A.wait = null; draw(); }, X.still ? 210 : 1310); });
    addEventListener('resize', draw);
    addEventListener('keydown', e => { if (S.stop !== 'app' || e.metaKey || e.ctrlKey || e.altKey || /INPUT/.test(e.target.tagName)) return; if (e.key === '/') { e.preventDefault(); A.list = true; draw(); find.focus(); } else if (e.key === 'Escape' && !S.map) { if (A.at) open(owner[A.at]); else if (A.node) home(); } });
    draw();
    return {
      draw, open, at: chan, home, label: k => label(k, A.node && !A.at && !N[A.node].nodes), act(b) { const f = DO[b.dataset.do]; if (f) { f(b); return true; } return false; },
      next() { const q = queue(); if (A.at || A.node) return home(); if (q.length > 1) DO.first({ dataset: { id: q[1].id } }); },
      view() {
        const t = strip(), bar = 52, q = queue(), page = A.at || A.node, one = !page && q[0] && q[0].id !== 'recall' ? q[0] : null, g = A.node && !A.at ? holds(A.node).filter(k => M.places[k]) : null;
        return { at: A.at, group: g, over: !!(g && N[A.node].nodes), fire: one && one.at, smoke: g ? smokeIn(A.node).map(s => s.x.p) : one ? hits(one.id).map(h => h.p) : [], flood: !page && (S.recall === 'running' || S.recall === 'ready'), clear: !page && !q.length, top: bar + t, mid: (bar + t / 2) / innerHeight };
      }
    };
  };
})();
