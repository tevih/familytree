# Real photos

These `.jpg` files are the scanned family photographs the app loads. To swap in
a different scan, **overwrite the file with the same name** — the app loads
whatever is at that path, no code change needed.

| File | Person (in `src/data/family.sample.json`) |
| --- | --- |
| `isaac-and-abraham.jpg` | Isaac Stern (`a1`) — the Victorian man-and-boy photo |
| `hannah-chaise.jpg` | Hannah Stern (`a2`) — the woman on the chaise |
| `wolf-lieb.jpg` | Wolf Lieb (`a3`) — the bearded studio portrait |
| `fanny-lieb.jpg` | Fanny Lieb (`a4`) — the Edwardian portrait with flowers |
| `abraham-band.jpg` | Abraham Stern (`p1`) — the boys' brass band |
| `morris-portrait.jpg` | Morris Adler (`p1c`) — the good-humored portrait |
| `frank-school.jpg` | Frank Delgado (`p1e`) — the schoolboy with satchel |
| `ruthann-child.jpg` | Ruthann Delgado (`p1d`) — the girl with a hair bow |
| `nathan-camera.jpg` | Nathan Cohen (`p6`) — the boy with a camera |
| `samuel-navy.jpg` | Samuel Stern (`p3`) — the naval officer |
| `lucia-1948.jpg` | Lucia Stern (`p5`) — the 1940s portrait |
| `miriam-1955.jpg` | Miriam Cohen (`p4`) — the 1950s portrait |
| `carlos-baby.jpg` | Carlos Ríos (`p13`) — the laughing baby |
| `elena-child.jpg` | Elena Ríos (`p8`) — the child photo |

To add more, drop an image here and reference it from a person's `photos` array:

```json
"photos": [{ "url": "photos/my-scan.jpg", "caption": "…", "year": 1952, "bw": true }]
```

Set `"bw": true` for black-and-white / sepia scans — it applies a gentle
old-photograph tone. Any format the browser can display works (jpg, png, webp).
