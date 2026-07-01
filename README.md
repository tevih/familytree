# MyHeritage — an interactive family-tree space explorer

MyHeritage is a self-contained, browser-based experience for wandering through a
family tree in deep space. Faces float as photographic "leaves"; click one to
fly to it, watch their relations bloom into view along threads of light, read
their story, and see what was happening in the world when they were alive. Keep
exploring and the tree keeps unfolding — more branches, more people, more
stories. Or hit **Whole tree** to align every relative into one organized view.

This is an **experience prototype**. It runs with **no build step** using vanilla
[Three.js](https://threejs.org) loaded as ES modules, and it lives entirely apart
from the surrounding `jekyll-admin` React app (it does not touch that build).

## Features

- **Spatial navigation** — a quiet starfield, orbit/zoom controls, and gentle
  idle drift. Restrained by default; add `?fx=bloom` for a faint glow.
- **Photographs, not orbs** — each person is a floating vintage print (aged
  paper, keyline, name in the border) at a slight scattered tilt. Real scans
  load lazily when present; otherwise a restrained sepia stand‑in is drawn.
  See `photos/` to drop in real images.
- **Fly‑to + lazy expansion** — selecting a person tweens the camera to them and
  materializes their parents, spouses, and children, connected by thin, quiet
  threads (no neon).
- **Detail dossier** — bio, portrait gallery, clickable relations, a woven
  "life & its times" timeline (personal events + curated world history), and
  stories.
- **Make it yours** — add your own stories, (stubbed) connect Google Photos,
  and generate a printable **scrapbook** (Print / Save as PDF).
- **Persistence** — everything saves to `localStorage`; export/import the whole
  tree as JSON from the toolbar.

## Run it

ES modules + importmaps require an HTTP origin (opening `index.html` from
`file://` will not work). Serve the folder statically:

```sh
cd family-tree
python3 -m http.server 8080
# then open http://localhost:8080/
```

Any static file server works (`npx serve`, etc.).

Optional URL flags:

- `?fx=bloom` — enable a faint post‑processing bloom (off by default).

## Data

The tree is a flat list of people in `src/data/family.sample.json`:

```jsonc
{
  "id": "p10",
  "name": { "given": "Maya", "family": "Stern", "maiden": "" },
  "born": { "year": 1988, "place": "New York, New York, USA" },
  "died": { "year": null, "place": "" },
  "photos":   [ { "url": null, "caption": "Graduation", "year": 2011, "bw": false } ],
  "locations":[ { "year": 1988, "place": "New York, New York" } ],
  "relations":{ "parents": ["p7","p11"], "spouses": [], "children": [] },
  "stories":  [ { "id": "s-1", "title": "…", "body": "…", "author": "you" } ]
}
```

Photos with no `url` render a generated portrait, so the whole experience is
offline by default. To use your own tree, edit the JSON (or Import one from the
toolbar) — replace the sample people with your own and set `rootId` to whoever
should sit at the center.

## Vendored Three.js

`vendor/three/` holds a pinned copy of Three.js **r160** (core + the addons
`OrbitControls`, `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `OutputPass`)
so the app works offline. The importmap in `index.html` maps both `three` and
`three/addons/`. A commented CDN importmap is included there as a fallback.

## How this could plug into Jekyll later

Persistence is deliberately decoupled (`src/state/persistence.js`). To make the
tree a first‑class Jekyll data file, swap `load()` / `save()` to read and write
`_data/family_tree.json` through jekyll‑admin's existing datafiles API
(`GET`/`PUT` `/_api/data/family_tree.json`, see `src/ducks/datafiles.js` and
`src/constants/api.js`), using the repo's `toYAML` / `toJSON` helpers
(`src/utils/helpers.js`). The on‑disk shape here is already a flat person list,
so it maps directly onto a `_data` file.

## Stubs & non‑goals

- **Google Photos is a stub** (`src/integrations/googlePhotos.stub.js`): a fake
  OAuth delay and procedurally generated mock albums. No real API is called.
- No backend; persistence is `localStorage` + JSON files.

## Layout

```
family-tree/
  index.html               importmap + boot
  vendor/three/            pinned Three.js core + addons
  src/
    main.js                bootstrap + render loop + debug hooks
    config.js              palette, tunables, hash/rng
    scene/                 Stage, Starfield, CameraRig
    graph/                 dataModel, layout, NodeSystem, EdgeSystem, Picker, portrait
    ui/                    Overlay, Toolbar, DetailPanel, Timeline, Tooltip,
                           StoryEditor, Scrapbook, GooglePhotosModal, modal, dom
    state/                 emitter, persistence
    data/                  family.sample.json (~36 people), worldEvents
    integrations/          googlePhotos.stub
  photos/                  real-photo drop-in folder (+ sepia stand-ins)
  test/                    Playwright smoke test
```
