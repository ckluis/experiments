// node overlook/src/model.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const m = { exports: {} };
new Function('module', readFileSync(new URL('./model.js', import.meta.url), 'utf8'))(m);
const M = m.exports, same = (a, b, why) => assert.deepEqual([...a].sort(), [...b].sort(), why);

const reached = M.downstream(M.recall.fact).places;
same(reached, Object.keys(M.recall.fixes), 'the correction reaches exactly the places it says it fixes');
const quoting = Object.keys(M.talk).filter(p => M.talk[p].some(x => x.fact === 'stripe'));
same(quoting, reached, 'every line that rests on the Stripe fact sits downstream of it, and nothing else does');
for (const [p, lines] of Object.entries(M.talk)) for (const l of lines) if (l.fact)
  assert(M.downstream(l.fact).places.includes(p), `${p} quotes ${l.fact} but is not downstream of it`);

for (const s of M.streams) for (const end of [s.a, s.b]) assert(end === 'sea' || M.places[end] || M.springs[end], s.id + ' ends nowhere');
for (const d of Object.values(M.decisions)) assert(M.places[d.at] && M.people[d.by] && M.talk[d.at]);
for (const f of Object.values(M.futures)) { assert(M.streams.some(s => s.id === f.arm)); for (const p in f.marks) assert(M.places[p]); }
for (const [p, by] of M.chatter) assert(M.places[p] && M.people[by]);
for (const lines of Object.values(M.talk)) for (const l of lines) if (l.fact) assert(M.may[l.f], l.f + ' acts on a fact with no stated permission');
assert.equal(M.day.all, 960); assert.equal(M.day.quiet, 953);
assert.equal(Object.keys(M.talk).length, Object.keys(M.places).length);
same(M.groups.flatMap(g => g[1]), Object.keys(M.places), 'the app lists every conversation once');
for (const [p, lines] of Object.entries(M.routine)) { assert(M.places[p]); for (const l of lines) assert(M.people[l[0]]?.job, 'only agents post routine updates'); }
for (const [p] of M.digest) assert(M.places[p]);
for (const a of M.answers) { assert(M.springs[a.fact] && M.may[a.by]); assert.match(a.x, /\[.+\]/); }
for (const lines of Object.values(M.talk)) for (const l of lines) assert.equal(/\[.+\]/.test(l.x), !!l.fact, 'a line marks the words that rest on a fact: ' + l.x);
console.log('ok:', reached.length, 'places rest on the Stripe fact;', M.day.all, 'messages,', M.day.needed, 'decisions');
