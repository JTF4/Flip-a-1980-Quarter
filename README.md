# Flip a 1980 Quarter

Flip a 1980 Washington quarter in the browser. Tap the coin or press Flip for heads or tails, and download any flip as a looping GIF if you want to keep it.

- Random heads or tails, picked with `crypto.getRandomValues`
- The GIF you download is the exact flip you just watched
- GIF options (tucked under **Options**): background graphite, white, chroma green, transparent or any color
- Sizes 320, 480 or 640 px; P or D mint mark; optional HEADS / TAILS label on the last frame
- No build step and no dependencies. The coin art is drawn on canvas and the GIF encoder is written from scratch.

## Run locally

The scripts are ES modules, so open the page through a local server, not `file://`:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy

Pushing to `master` deploys to GitHub Pages through `.github/workflows/pages.yml`.
Under **Settings → Pages**, set the source to **GitHub Actions** (one time).

## Files

```
index.html          page markup
css/style.css       styles (light and dark follow the system setting)
js/app.js           UI wiring, on-page coin, GIF download
js/animation.js     flip physics, frame list, per-frame rendering
js/coin-art.js      obverse and reverse artwork drawn to offscreen canvases
js/gif.js           palette, color mapping, LZW, GIF89a writer
```
