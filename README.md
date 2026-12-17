# Long-le9281.github.io

Personal portfolio site — plain HTML/CSS, no build step, served by GitHub Pages.

## Edit

- `index.html` — content (filled from the Nov 2026 resume). Search for `TODO` for remaining placeholders (project repo links).
- `intro.js` + `name-path.js` — the Fourier-epicycle intro that draws the name (once per browser session; skipped with reduced motion; "Replay" link in the footer).
  To change the text, run `python tools/make_name_path.py "Your Text"` (needs matplotlib), which rewrites `name-path.js`.
- `style.css` — colours live in the `:root` tokens at the top (light and dark).

Preview locally:

```bash
python -m http.server 8000   # then open http://localhost:8000
```

## Publish

1. Create a **public** GitHub repo named exactly `Long-le9281.github.io`.
2. Push:
   ```bash
   git add . && git commit -m "Initial site"
   git remote add origin https://github.com/Long-le9281/Long-le9281.github.io.git
   git push -u origin main
   ```
3. Repo → Settings → Pages → Source: *Deploy from a branch*, branch `main`, folder `/ (root)`.

The site appears at https://long-le9281.github.io within a minute or two.
