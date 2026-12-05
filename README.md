# Advent of Code

My Advent of Code solutions, plus a static index that runs the JavaScript and
TypeScript ones in the browser.

## The site

- Lists every solution by year and day, with links to the problem and the source.
- Runs JS/TS solutions locally in a sandboxed Web Worker. Paste an input, hit
  Run, and see stdout, stderr, timing, and errors.
- Lists Python and Rust solutions with a source link. They need a runtime the
  browser does not have.

### Local development

```sh
npm install
npm run dev      # build, watch, and live-reload at http://localhost:4321
```

`npm run dev` rebuilds the site whenever a solution or a file in `web/` changes,
and reloads the browser automatically. The first build runs before the server
starts, so the page never loads a half-written `site/`.

- `npm run build` writes the static site to `site/`. Missing problem titles are
  fetched from adventofcode.com and cached in `web/titles.json`.
- `npm run watch` rebuilds on changes without starting the server.
- `npm run serve` serves an existing `site/` build.
- `npm run titles` retries titles that were not published yet.

### Scripts

- `scripts/build.mjs`: discovers solution files, fetches missing problem titles,
  bundles JS/TS with esbuild, writes `site/manifest.json`, and copies the web
  assets into `site/`. This is the only script CI needs.
- `scripts/dev.mjs`: runs the first build, then starts the watcher and the local
  server together.
- `scripts/serve.mjs`: local static server with SSE live reload. Not used in CI.

### Updating the site

- **Locally:** `npm run dev` watches the year folders and `web/`, rebuilds, and
  live-reloads the browser.
- **New solutions:** add the file, and the build picks it up. If the day has no
  cached title, the build fetches it from adventofcode.com and stores it in
  `web/titles.json`.
- **Titles:** CI runs `npm run build:ci`, which retries titles that were
  previously missing. If you push before the problem is live, the next push
  after it goes live picks up the title.
- **Deployed:** the Pages workflow rebuilds `site/` on every push to `main`, so
  the public site picks up committed changes automatically.
- **Inputs:** puzzle inputs are gitignored and never shipped. Visitors paste
  their own input.

### How execution works

Each solution is bundled with esbuild into a standalone IIFE. A small shim
provides `Deno.readFileSync`, `Deno.readTextFileSync`, `fs.readFileSync`,
`process.argv`, and `console` inside the worker. The shim maps `input.txt` to
the textarea contents, so the solution runs unchanged.

The worker is terminated after the selected timeout (5s, 15s, or 60s), and
output is capped at 512 KB. No server is involved: the deployed site is fully
static.

Puzzle inputs are gitignored, so the site never ships them. Paste your own input
or use the **Load file** button.

### Deployment

The `Build and deploy site` workflow runs on every push to `main` and on pull
requests:

- Pull requests run `npm ci` and `npm run build:ci` to validate the site.
- Pushes to `main` also upload `site/` and deploy it to GitHub Pages.

`build:ci` retries problem titles that were cached as missing, so a problem that
goes live after your first push gets its title on the next push.

In the repository settings, set Pages to deploy from **GitHub Actions**.
