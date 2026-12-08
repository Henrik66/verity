# verity.garden

The site for Verity. It serves:

- `verity.garden`: the garden homepage.
- `bench.verity.garden` and `verity.garden/bench/`: the VerityBench report.

The bench itself lives at [Henrik66/veritybench](https://github.com/Henrik66/veritybench). A Markdown copy of the report is in [`VERITYBENCH_WRITEUP.md`](VERITYBENCH_WRITEUP.md).

## Layout

- `site/index.html`, `site/src/`: the homepage (React, Vite, Three.js). Plants are SVG, the smiling sphere is WebGL with an SVG fallback, and motion respects reduced-motion settings.
- `site/public/bench/`: the bench report. `index.html` renders `writeup.md` and draws figures from `data/figures.json` and `media/`. Open it with `?demo` to see every component the writeup syntax supports.
- `site/bench/`: scripts that rebuild the report's data and videos from the raw eval (`site/bench/v2-eval/`, kept local and out of git). `npm --prefix site run figures` runs them all.
- `site/vercel.json`: hosting and routes.

## Development

```sh
npm install
npm run dev
```

`npm run build` writes the static site to `site/dist`, and `npm run preview` serves it. With the dev server running, `npm run test:site` runs the homepage smoke checks (installed Chrome on macOS, or `npx playwright install chromium`).

## Hosting

Vercel, with the project's root directory set to `site/`, so only `site/vercel.json` is read. Requests to `bench.verity.garden` are rewritten to `/bench/`.

## License

Apache-2.0
