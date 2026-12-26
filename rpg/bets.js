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
    ['test', 'Big-studio quality, made digitally by agents', 'Closer again, but not there. The whole cast has new faces and voices, and the light is richer. There is still little of the world to see, and scenery is plain up close.'],
    ['test', 'Our own layer on Godot', 'Small, fast and good-looking. We haven’t measured it on a phone yet.'],
  ]},
  {num: '.003', name: 'Say it out loud', text: 'Hold a button and talk to your team in the .002 battle. Tested on synthetic speech only so far.', link: ['003-say-it-out-loud/', 'See what it hears'], bets: [
    ['test', 'Talking beats pressing buttons', 'Giving an order in your own words feels more like leading people. No real person has tried it yet.'],
    ['test', 'A small model on your device is enough', 'Of 464 test recordings, 400 went right and 3 were acted on wrongly. Nothing is sent anywhere.'],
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
