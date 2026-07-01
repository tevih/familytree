# Real photos

The `.jpg` files here are **placeholder stand-ins** (generated sepia portraits).
To use your real scans, just **overwrite the file with the same name** — the app
loads whatever is at that path, no code change needed.

| File | Person (in `src/data/family.sample.json`) |
| --- | --- |
| `isaac-and-abraham.jpg` | Isaac Stern (`a1`) — the Victorian man-and-boy photo |
| `hannah-chaise.jpg` | Hannah Stern (`a2`) — the woman on the chaise |
| `samuel-navy.jpg` | Samuel Stern (`p3`) — the naval officer |
| `lucia-1948.jpg` | Lucia Stern (`p5`) — the 1940s portrait |
| `elena-child.jpg` | Elena Ríos (`p8`) — the child photo |

To add more, drop an image here and reference it from a person's `photos` array:

```json
"photos": [{ "url": "photos/my-scan.jpg", "caption": "…", "year": 1952, "bw": true }]
```

Set `"bw": true` for black-and-white / sepia scans — it applies a gentle
old-photograph tone. Any format the browser can display works (jpg, png, webp).
