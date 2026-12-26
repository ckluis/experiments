const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// First screen: the loop only plays while it can be seen.
const gateWatch = new IntersectionObserver(([e]) => {
  if (e.isIntersecting && !calm.matches) $('loop').play().catch(() => {});
  else $('loop').pause();
});
gateWatch.observe($('loop'));

// Our big bets. To log a step, add it above "Next" with its bets and move any that were waiting.
// Marks: held = it worked, test = playable and being judged, wait = not started.
const MARK = {held: 'Held up', test: 'Being tested', wait: 'Not started'};
const steps = [
  {num: '.001', name: 'The Long Ebb', text: 'A browser study with five heroes and no story.', link: ['001-the-long-ebb/', 'Play it'], bets: [
    ['held', 'Build a hero once, use them everywhere', 'The same 3D character works in a town, a battle, a dungeon and a drawn cut scene.'],
  ]},
  {num: '.002', name: 'You are only you', text: 'One team battle, the first stretch of a crypt and two cut scenes. No towns yet. Today’s names are stand-ins.', link: ['002-you-are-only-you/#movies', 'Watch the clips'], bets: [
    ['test', 'You only control yourself', 'A turn-based fight stays exciting when you play one person in it.'],
    ['test', 'Trust decides who listens', 'Shouting to a team that can refuse beats steering them yourself.'],
    ['test', 'Big-studio quality, made digitally by agents', 'Closer again, but not there. The team speaks now, with synthetic voices that still need work, and clothes move stiffly.'],
    ['test', 'Our own layer on Godot', 'Small, fast and good-looking. We haven’t measured it on a phone yet.'],
  ]},
  {num: 'Next', name: 'Waiting for a number', text: 'Bets we’ve named but not started. Each one moves up when we build it.', bets: [
    ['wait', 'Your character changes the game', 'Three or four very different people, each starting from a different place in the world.'],
    ['wait', 'Raids', 'Teams join up on large maps, and you might follow, lead a team or lead them all.'],
    ['wait', 'Steam first, then phones', 'A demo, the full game on Steam, then iOS and Android.'],
    ['wait', 'Optional duels', 'One-on-one fights in a real-time fighting-game style.'],
  ]},
];
$('steps').innerHTML = steps.map(s => `<article class="step"><div><span class="num">${s.num}</span><h3>${s.name}</h3><p>${s.text}</p>${s.link ? `<a href="${s.link[0]}">${s.link[1]}</a>` : ''}</div>
  <div>${s.bets.map(([m, name, why]) => `<div class="bet"><h3>${name}</h3><span class="mark ${m}">${MARK[m]}</span><p>${why}</p></div>`).join('')}</div></article>`).join('');
