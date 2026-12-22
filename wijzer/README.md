# wijzer

A watch face as a web page. One turn is one day, noon is at the top, and the sun goes round with the real one. Gold is
daylight nobody has booked, and the slim silver-blue band is free evening. Live at <https://ckluis.github.io/experiments/wijzer/>.

| File | What it does |
|---|---|
| `src/sky.js` | Sun, moon and tide for any day and place, with no network and no library |
| `src/places.js` | Six NOAA tide stations and their published harmonic constants |
| `src/dial.js` | The dial, as SVG. Handles dragging the sun and the meetings, by pointer or keyboard |
| `src/scene.js` | The sea and sky behind the page, as one WebGL shader. Without WebGL the page falls back to a gradient |
| `src/page.js` | Connects the dials, the scene and the page |
| `dial.svg` | A still of the dial, shown before the scripts load and used as the tab icon |
| `check/check.mjs` | Compares `sky.js` with the US Naval Observatory and NOAA |

No build step. Serve the repository with any static server and open `wijzer/index.html`.

```sh
node wijzer/check/check.mjs      # prints the gaps in minutes and feet; needs the network
node wijzer/check/check.mjs -v   # also lists every event that is more than 4 minutes or 0.3 feet off
```

The numbers in the page's accuracy table come from that check, run on December 22, 2026. The meetings are invented.
Tides are predictions from harmonic constants and are not for navigation.

`widgets/` holds the first study from August 2026. Its tide times are wrong, and the page says so.
