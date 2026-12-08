# verity.garden: site repo

This repo is the website for Verity. Verity.garden is the umbrella domain for everything the team makes. VerityBench is the first such project.

The repo used to hold the Verity programming language (a Rust compiler and Python testimony runtime). That project is dropped. Its code, book and design rounds were removed on 2026-12-07 and remain in git history before that date.

## What the site serves

These are the only paths that should work:

- `verity.garden` (Vercel redirects it to `www.verity.garden`): the garden homepage, `site/index.html` + `site/src/`.
- `bench.verity.garden`: the VerityBench report, `site/public/bench/index.html`.
- `verity.garden/bench/`: the same report. `/bench` redirects to `/bench/` so relative assets resolve.

Don't add pages or routes without being asked. The team's next project (github.com/pranavbalakri/entity) is not on the site yet; don't add it until asked.

## Layout

- `site/`: the Vite project. Vercel's root directory is `site/`, so only `site/vercel.json` is read.
- `site/public/bench/`: the report. `index.html` renders `writeup.md`, figures come from `data/figures.json` (drawn by `figures.js`), the replay player is `replay.js`/`replay.css`, and videos are in `media/`. `replay.html` is the frame source for `site/bench/render-videos.mjs`. `?demo` renders `demo/demo.md`, a reference of the writeup syntax.
- `site/bench/`: the report's data pipeline. `build-data.mjs` reads the raw eval in `site/bench/v2-eval/` (local only, gitignored) and writes `public/bench/data/`. `render-videos.mjs` writes `public/bench/media/`. `check-page.mjs` loads the report headless and reports errors and sizes. `build.mjs` (`npm --prefix site run figures`) runs data then videos.
- `VERITYBENCH_WRITEUP.md`: a standalone Markdown copy of the report.

## Working rules

- Always `git fetch` and compare with origin/main before committing.
- `npm run build` must succeed before committing a site change.

## Design taste (Henrik)

- Banned fonts: JetBrains Mono, IBM Plex Mono, any monospace with the same vibe, and "square-ey" monos, including Courier Prime.
- Dislikes the "AI-ey" design most people like; it reads as sloppy to him.
- Likes plain-text, RFC-style layouts: a margin index and an 80-column page.
