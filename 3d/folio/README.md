# FOLIO

A workstation in three 20 cm squares that stack, unfold and share a laptop.
[Open it](https://ckluis.github.io/experiments/3d/folio/) or read the [plan](PLAN.md).

Static files, no build step. It also runs from `file://`.

| File | What it does |
|---|---|
| `index.html`, `style.css` | The page. The first screen is the live model. |
| `src/folioModel.js` | The model. `createFolio()` returns the scene graph with setters for pack/open, hinge angle, module order, edition and take-apart. The picture on the screens is one shader, computed from where each screen stands. |
| `src/studio.js` | The desk, room, light and laptop, with a daylight and a dusk setting. No image files. |
| `src/app.js` | Camera, input and state. Buttons, page links and the keys on the model's own deck all call `run(action)`. |
| `src/render.html` | Shoots `renders/` from the same model: open it and call `shoot('deck')`. |
| `src/folioModel.test.html` | Checks that modules never pass through each other, that the lid clears the spine and keys, and the packed size. |
| `vendor/three.min.js` | Three.js r128 |

Try: click a key and type, turn a dial, press **Storm** or **Light** on the deck, move the pointer over the screens.

Without WebGL the page shows a still. With reduced motion it opens already unfolded and the picture holds still.
