# The Long Ebb: the plan

A character study for a possible role-playing game. It asks one question: can a hero be built once and hold up
everywhere a role-playing game needs them? That means a turntable, a town you walk through, a turn-based battle map,
a dungeon in first person, and a 2D anime cut scene each time they strike.

This is a concept. There is no story, levelling, inventory or sound, and no release is planned or implied.

## The world

The moon broke. Without it the sea went out and never came back. That one event gives every place its look: harbours
with no water, ships nobody can move, coral standing in the open air, and a sea wall with nothing behind it.

| Place | What it is | How you play it |
|---|---|---|
| Lanternkeel | A harbour town roofed with upturned hulls | Third person. Walk, talk, try skills on the sparring bell |
| The Ribs | The dry sea floor inside a leviathan's skeleton | Turn-based on a 9 × 9 grid with four heights |
| The Undergate | Sluice tunnels inside the sea wall | First person, one 4 m square at a time |
| Model sheet | A turntable | Drag the line between the 3D and 2D drawings |

## The cast

| Hero | Attack | Defend | Skill 1 | Skill 2 | Skill 3 |
|---|---|---|---|---|---|
| Berrit Stroud, shield and sword | Gate Cut | Hold Fast | Floodgate | Anchor | Breakwater |
| Ilo Fenn, ranger, with Kip the tidefox | Loose | Slip | Kip, Go | Seven Gulls | Long Shot |
| Abel Quill, healer | Lantern Swing | Small Hours | Mend | Lamplight | Last Light |
| Nerys Vale, mage | Bead | Still Water | Breaker | Storm Glass | Moonpull |
| Dot Tolliver, tinker | Quick Draw | Folding Plate | Fan the Hammer | Look Closer | Limpet |

The enemy is the Bellback, a crab that lives in a sunken diving bell. It has three attacks: Low Toll, one heavy claw;
Millstone, a spin down any clear, level lane; and Dead Peal, a ring of sound that hits everyone within two squares.
Each has its own storyboard, and the scene changes when the hero blocks or is put down by the hit. Cut scenes for both
sides are on by default on the battle map and in the dungeon.

Dot's goggles have a use in play. In the Undergate, Look Closer rings traps in red and locks in yellow. Used next to
a trap it disarms it, and used in front of the sluice gate it opens it. On the battle map it marks targets, which then
take half as much damage again.

## One model, two drawings

1. **Sculpt.** Each figure is one continuous body described in code, with its clothes cut as thicker layers over that
   same body, so they crease at the elbow, waist and knee ([`tools/tailor.mjs`](tools/tailor.mjs),
   [`tools/heroes`](tools/heroes)). It is baked once to a mesh with bones, colours and shading
   ([`tools/bake.mjs`](tools/bake.mjs)). The scenery is made the same way ([`tools/sets`](tools/sets)).
2. **Pose.** Every action is a short list of key poses ([`src/clips.js`](src/clips.js)). Cloth, hair and tails follow
   by simulation. The same clip plays in every place.
3. **Light it, or ink it.** One shader ([`src/figure.js`](src/figure.js)) can light a figure softly for play or reduce
   it to two flat tones. For ink, a second pass records which part of the body each pixel belongs to, and a pen draws
   a line wherever the part or the surface turns.
4. **Shoot it.** Each action has a storyboard of three to five shots ([`src/cut.js`](src/cut.js)). For each shot the
   current place is rendered once and brushed into a gouache backdrop. Figures are redrawn twelve times a second, and
   twenty-four in fast shots, while the backdrop slides on every frame.

## Files

| | |
|---|---|
| `src/town.js`, `battle.js`, `dungeon.js`, `studio.js` | One file per place. All four offer the same small set of functions |
| `src/actor.js` | A hero in a place: walking, waiting, acting, being hit, and Kip |
| `src/fx.js` | Every weapon and spell effect, each with a glowing version and an inked one |
| `src/stage.js` | Camera, bloom, colour, the paintbrush filter, sky and sun |
| `src/app.js` | The page: switching places, buttons, keys and touch |
| `data/` | Baked figures and scenery. Rebuild with `node tools/bake.mjs` |
| `tools/place.html`, `tools/view.html` | Viewers used to check places and figures while building |

There is no build step for the page. It runs from any static host, and three.js is included in `vendor/`.

## What was checked

- All 25 actions played in the town, on the battle map and in the dungeon, and all 25 were shot as cut scenes.
- The three enemy attacks, as hits, as blocks and with the hero falling, and a whole battle played to a win with them on.
- Desktop at 1440 × 900 and phone at 390 × 844, by automated browser. It has not been tried on a range of real phones.
- With reduced motion set, the camera does not shake, flashes are off, and cut scenes start switched off.
- If live 3D is not available, the page shows a still picture and the whole written study.

## What it would take next

1. A character artist. Code gets the shapes, folds and wear, but not the judgement of someone who sculpts for a living.
2. A second enemy with a different shape, to test whether the storyboards hold up.
3. Sound. The cut scenes are cut to a rhythm that nobody can hear yet.
4. A twenty-minute slice: one conversation, one fight and one dungeon with a reason to do all three.
