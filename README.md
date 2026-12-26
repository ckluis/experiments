# Experiments

A field index of the substrates, frameworks, languages, tools, and design studies I
build to answer one question at a time — *what if the foundation were different?*

By **Chris Kluis** — [ckluis.com](https://ckluis.com) · [kilofeet](https://kilofeet.com) ·
[LinkedIn](https://www.linkedin.com/in/ckluis) · [X](https://x.com/ckluis)

**→ [Open the index](https://ckluis.github.io/experiments/)**

Locally: open `index.html` in a browser. It links out to each experiment's spec page
and, where one exists, its source repository. Each spec links back to the index.

## How the index is built

`index.html` is generated. Every experiment is a folder:

```
groups/<group>/group.json          title, question line, accent colour, order, old anchors, optional page link
groups/<group>/<item>/item.json    name, status, line, question, description, stack, facts, links
groups/<group>/<item>/preview.*    the drawing beside the entry (or "preview": "/path/in/repo.png" in item.json)
```

```sh
node build/build.mjs          # writes index.html, registry.json, this table and the social card's source
node build/build.mjs --check  # exits 1 if anything is stale
```

To add an experiment, add a folder with an `item.json` and a `preview.png`, then run the build.
Each group is drawn in a setting of its own: rock layers, a De Stijl house, a metro map, a vending machine,
pixel campfires, bending stripes, and a 3D stage. `build/worlds.mjs` lays them out, `site/index.css` styles them and
`site/index.js` runs them. Every project also has a moving drawing of its own idea: `build/drawings.mjs` draws it, and
`site/life.css` and `site/life.js` move it. Motion stops off screen and for people who ask for less of it. The page around them is `build/index.template.html`. A new experiment appears in its
group's setting by itself, using its preview until it gets a drawing there. Statuses: `shipped`, `spec`, `concept`,
`preview`, `case-study`, `local`, `archived`. `registry.json` is the machine-readable list of every
folder and its metadata — don't edit it by hand.

## The experiments

<!-- registry:start -->
| Type | Project | Stack | Status | Links |
|---|---|---|---|---|
| Foundations | **regel** — code as governed Postgres rows | Go · TypeScript · Postgres | Shipped | [live](https://ckluis.github.io/regel/) · [code](https://github.com/ckluis/regel) |
| Foundations | **kern** — this app is a table | Lisp · Postgres | Spec | [read the spec](kern.html) |
| Foundations | **eigen** — lose the signal, keep the work | Rust · Postgres | Spec | [read the spec](eigen.html) |
| Foundations | **taal** — say it in Taal, check it in Go | Go · Actor model | Spec | [read the spec](taal.html) |
| Foundations | **streng** — nothing gets in that you didn't ship | TypeScript · Native compiler | Spec | [read the spec](streng.html) |
| Platforms & frameworks | **samen** — a B2B SaaS that starts in year two | Elixir · Ash · Phoenix LiveView · Oban · Postgres | Shipped | [live](https://ckluis.github.io/samen/) · [code](https://github.com/ckluis/samen) |
| Platforms & frameworks | **Binnenkern** — define an action once, get the button, API, Help and agent tool | Go · PostgreSQL · HTML components · MCP | Preview | [live](https://ckluis.github.io/binnenkern/) · [code](https://github.com/ckluis/binnenkern) |
| Platforms & frameworks | **Binnenkern ERP** — from won deal to paid invoice, built to push Binnenkern | Go · Binnenkern · PostgreSQL | Preview | [live](https://ckluis.github.io/binnenkern-erp/) · [code](https://github.com/ckluis/binnenkern-erp) |
| Platforms & frameworks | **tinker** — internal tools on data you can't see | Rust · PostgreSQL 18 · MCP | Shipped | [live](https://ckluis.github.io/tinker/) · [code](https://github.com/ckluis/tinker) |
| Platforms & frameworks | **chord** — skip the setup arguments, start with a working app | G# · Full-stack | Spec | [read the spec](chord.html) |
| Platforms & frameworks | **fugue** — never go down, never wonder what happened | G# · Orleans | Spec | [read the spec](fugue.html) |
| Platforms & frameworks | **realbook** — install any plugin without trusting it | G# · CMS | Spec | [read the spec](realbook.html) |
| Platforms & frameworks | **lui** — layout-first UI with an AI sidecar | UI framework · AI sidecar | Spec | [read the spec](lui.html) |
| Platforms & frameworks | **cauldron** — a web framework from zero dependencies | Common Lisp · SBCL · Zero deps · One binary | Archived | [code](https://github.com/ckluis/cauldron) · [kern took it further](kern.html) |
| Platforms & frameworks | **crucible-works** — a business platform built to prove cauldron | Common Lisp · On cauldron · Multi-tenant Postgres | Archived | [code](https://github.com/ckluis/crucible-works) · [samen took it further](https://ckluis.github.io/samen/) |
| Agent tools | **baton** v8.0.1 — just a usage line | Claude Code status line · sh · jq · PowerShell | Shipped | [live](https://ckluis.github.io/baton/) · [code](https://github.com/ckluis/baton) · [changelog](https://github.com/ckluis/baton/blob/main/CHANGELOG.md) · [history](https://ckluis.github.io/baton/#history) |
| Agent tools | **luminaryTeam** — a 40-expert adversarial review | Prompts · Multi-agent · Claude | Archived | [live](https://ckluis.github.io/luminaryTeam/) · [code](https://github.com/ckluis/luminaryTeam) |
| Agent tools | **senkani** — token compression for coding agents | Swift · macOS · MCP | Archived | [live](https://ckluis.github.io/senkani) · [code](https://github.com/ckluis/senkani) |
| Agent tools | **workflowForge** — paste a workflow, get a page you can send | Single-file HTML · SVG renderer · Bring your own model · No server | Shipped | [live](https://ckluis.github.io/workflowForge/) · [code](https://github.com/ckluis/workflowForge) |
| Products | **Kolom** — every Mac window in a column of one scrolling strip | Swift · AppKit · SwiftUI · Accessibility API · Foundation Models · MCP | Shipped | [live demo](https://ckluis.github.io/kolom/) · [code](https://github.com/ckluis/kolom) |
| Products | **aiCRO** — find the right customer before you fix the website | Claude Code plugin · Node.js · Self-contained HTML | Shipped | [see how it works](https://ckluis.github.io/aiCRO/) · [example brief](https://ckluis.github.io/aiCRO/demo/brief/brief.html) · [code](https://github.com/ckluis/aiCRO) |
| Products | **rssWiki** — turn the feeds you follow into a wiki | TypeScript · Remix 3 · SQLite · MCP | Shipped | [live demo](https://ckluis.github.io/rssWiki/) · [code](https://github.com/ckluis/rssWiki) |
| Products | **terminalHelper** — you knew it yesterday | Go · Bubble Tea · SQLite | Shipped | [try it](terminalHelper.html) · [code](https://github.com/ckluis/terminalHelper) |
| Products | **nonprofitEventPlanner** — everyone gets on the bus | Rails 8 · Hotwire · Postgres | Local | [try it](nonprofitEventPlanner.html) |
| Products | **customCMS** — one basement, three bookshops | Go · SQLite · Claude Code | Local | [try it](customCMS.html) |
| Rewrite a product in a new language | **F# port** — Campfire in F#, translated from the Rust port | F# · .NET 10 · ASP.NET Core · Falco · SQLite | Shipped | [live](https://ckluis.github.io/once-campfire-fSharp/) · [code](https://github.com/ckluis/once-campfire-fSharp) · [compare the rewrites](rewrites/index.html) |
| Rewrite a product in a new language | **onCrack** — Campfire in F#, every speed trick allowed | F# · .NET 10 · ASP.NET Core · Falco · SQLite · Native AOT | Shipped | [live](https://ckluis.github.io/once-campfire-fSharp-onCrack/) · [code](https://github.com/ckluis/once-campfire-fSharp-onCrack) · [compare the rewrites](rewrites/index.html) |
| Rewrite a product in a new language | **theDotNetWay** — Campfire in F#, the way a .NET team would write it | F# · .NET 11 · ASP.NET Core · EF Core · Falco.Markup · AngleSharp | Shipped | [live](https://ckluis.github.io/once-campfire-fSharp-dotNetWay/) · [code](https://github.com/ckluis/once-campfire-fSharp-dotNetWay) · [compare the rewrites](rewrites/index.html) |
| Experiments in an experimental language | **bocht** — a whole backend in one Bend binary | Bend · C · WAL · MCP | Case study | [live](https://ckluis.github.io/bocht/) · [code](https://github.com/ckluis/bocht) · [the bend series](bend/index.html) |
| Experiments in an experimental language | **bochtCMS** — an MCP-only CMS, and the curve its tests missed | Bend · MCP · JSON-RPC · Claude Code | Case study | [live](https://ckluis.github.io/bochtCMS/) · [code](https://github.com/ckluis/bochtCMS) · [the bend series](bend/index.html) |
| Experiments in an experimental language | **shellOS** — a desktop shell drawn in pure Bend | Bend · PTY · VT100 · Claude Code | Case study | [live](https://ckluis.github.io/shellOS/) · [code](https://github.com/ckluis/shellOS) · [the bend series](bend/index.html) |
| Design studies | **Overlook** — an open letter to Slack | Three.js · Custom shaders · No-build | Concept | [read the letter](overlook/index.html) · [see the graph](overlook/index.html#graph) |
| Design studies | **wijzer** — an open letter to Apple | SVG · Checked against NOAA · Any date, six harbors · No-build | Concept | [read the letter](wijzer/index.html) · [move a meeting](wijzer/index.html#move) |
| Design studies | **uiExplorer** — the UI Lab | HTML/CSS · Zero-dep · AI-native | Shipped | [live](https://ckluis.github.io/uiExplorer/) · [code](https://github.com/ckluis/uiExplorer) |
| Design studies | **omegaClass** — an outdoor fire station in one cabinet | Three.js · Parametric rig · PBR + reflections · No-build | Concept | [open the 3d](3d/omegaClassGrills/index.html) · [read the plan](3d/omegaClassGrills/PLAN.md) |
| Design studies | **STOWORK** — a carry-on that becomes a workstation | Three.js · Parametric rig · No-build | Concept | [open the 3d](3d/portable-office/index.html) · [read the plan](3d/portable-office/PLAN.md) |
| Design studies | **FOLIO** — a desk that packs into three 20 cm squares | Three.js · Parametric rig · GLSL · No-build | Concept | [open the 3d](3d/folio/index.html) · [read the plan](3d/folio/PLAN.md) |
| Design studies | **An RPG in the making** — a team that can refuse you | Godot · Custom engine layer · Motion capture · Built by agents | Concept | [see the game](rpg/index.html) · [try the shout](rpg/002-you-are-only-you/index.html#shout) · [give orders by voice](rpg/003-say-it-out-loud/index.html) · [watch the clips](rpg/002-you-are-only-you/index.html#movies) |
| Design studies | **The Long Ebb** — five RPG heroes, built once and drawn two ways | Three.js · Procedural sculpting · GLSL ink and paint · No-build | Concept | [play it](rpg/001-the-long-ebb/index.html) · [read the plan](rpg/001-the-long-ebb/PLAN.md) |
<!-- registry:end -->

## Card drawings

Each entry shows `preview.svg` from the item's folder: a drawing of the project's mechanism or signature
UI on a dark ground, in one shared style. The spec is in [`build/card-style.md`](build/card-style.md).
Stars, forks and last-push dates in `registry.json` come from GitHub and are cached in `build/github-stats.json`; refresh them with
`node build/build.mjs --stats`.

Beside the vending machine each product is shown in use. In its `item.json`, `moves` is a list of `[button, what it shows]`,
`note` says what kind of thing it is, and `go` replaces the first link as the big button. `build/shots.mjs` photographs one
picture per move from the product's own page into `previews/products/`; run it again when that page changes. Kolom runs its own
demo instead, from the copies in `previews/kolom/`.

The index's own social card is generated from `previews/_social-experiments-src.html`:

```sh
npx playwright screenshot --viewport-size=1200,630 --wait-for-timeout=3000 \
  previews/_social-experiments-src.html previews/social-experiments.png
```

The 3D studies' social cards come from `previews/_social-3d-src.html#omegaClassGrills`, `#portable-office`, `#folio` and `#long-ebb`, shot the same
way at 1200 × 630. They use the stills in each study's own folder.

## The rewrites page

[`rewrites/`](rewrites/) is the "Rewrite a product in a new language" group's own page
([ckluis.github.io/experiments/rewrites](https://ckluis.github.io/experiments/rewrites/)): a card per rewrite and the
numbers that tell them apart. It is generated from `rewrites/data.json`, and every number on it links to its source:

```sh
node build/rewrites.mjs          # writes rewrites/index.html and previews/social-rewrites.svg
node build/rewrites.mjs --check  # exits 1 if either is stale
rsvg-convert previews/social-rewrites.svg -o previews/social-rewrites.png
```

To add a rewrite, add its app (with `"rewrite": true`, its KLOC and a source), its median in every row, a card and
a value in every matrix row to `rewrites/data.json`, plus a card folder under `groups/rewrites/`. The group header links
to the page through `"page"` in its `group.json`. Lines of code are counted one way for every rewrite;
[`rewrites/evidence/kloc.md`](rewrites/evidence/kloc.md) has the rule and the output.

## The RPG

[`rpg/`](rpg/) has its own landing page and a numbered folder per step: `001-the-long-ebb` is The Long Ebb, `002-you-are-only-you` is the
game it became, and `003-say-it-out-loud` is talking to your team by voice. The big bets on the landing page are the `steps` list in [`rpg/bets.js`](rpg/bets.js). The game's code is private.

**`rpg/` is not open source.** [`rpg/LICENSE`](rpg/LICENSE) covers that folder only. `3d/long-ebb/` is a redirect to its new address.

`baton.html` is a redirect stub — baton moved to its own repository, and the old
URL is kept so existing links still land somewhere useful.
