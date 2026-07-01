# Serving MyHeritage locally

MyHeritage uses native ES modules + an importmap, which browsers only allow over an
HTTP origin. Opening `index.html` directly from `file://` will fail — always
serve the folder.

## Quick start

```sh
cd family-tree
python3 -m http.server 8080
```

Open http://localhost:8080/

## Alternatives

```sh
npx serve -l 8080 .        # Node
php -S localhost:8080       # PHP
ruby -run -e httpd . -p 8080
```

## Notes

- Serve from the `family-tree/` directory so `./vendor/three/…` and
  `./src/data/family.sample.json` resolve.
- `?fx=cheap` disables bloom post-processing on low-power GPUs.
- State persists in the browser's `localStorage`; use the toolbar's **Reset**
  to recenter and **Export**/**Import** to move a tree between browsers.
