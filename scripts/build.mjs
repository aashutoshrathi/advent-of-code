import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB_DIR = path.join(ROOT, "web");
const SITE_DIR = path.join(ROOT, "site");
const SOLUTIONS_DIR = path.join(SITE_DIR, "solutions");
const TITLES_FILE = path.join(WEB_DIR, "titles.json");

const REPO = "https://github.com/aashutoshrathi/advent-of-code";
const BRANCH = "main";
const FETCH_TITLES = process.argv.includes("--fetch-titles");
const NO_FETCH_TITLES = process.argv.includes("--no-fetch-titles");
const WATCH = process.argv.includes("--watch");
const NO_INITIAL = process.argv.includes("--no-initial");

const EXT_LANG = {
  ".ts": "TypeScript",
  ".js": "JavaScript",
  ".py": "Python",
  ".rs": "Rust",
};
const RUNNABLE_EXT = new Set([".ts", ".js"]);
const SKIP_FILE = /(^|[-_.])(common|base|circuit|types|utils)(\.|$)/i;
const PART_NUMBER = { a: "1", b: "2" };

/**
 * esbuild plugin that replaces Node's `fs` with a tiny read-only shim.
 * The shim reads from `globalThis.__AOC_READ__`, which the worker wires
 * to the textarea contents.
 */
const fsShimPlugin = {
  name: "aoc-fs-shim",
  setup(build) {
    build.onResolve({ filter: /^fs$/ }, () => ({ path: "fs", namespace: "aoc-fs" }));
    build.onLoad({ filter: /.*/, namespace: "aoc-fs" }, () => ({
      loader: "js",
      contents: `
const read = (p) => globalThis.__AOC_READ__(String(p));

class TextBytes extends Uint8Array {
  toString(encoding) {
    const enc = !encoding || encoding === "utf8" || encoding === "utf-8" ? "utf-8" : encoding;
    return new TextDecoder(enc).decode(this);
  }
}

export const readFileSync = (p, encoding) => {
  const text = read(p);
  if (encoding) return text;
  return new TextBytes(new TextEncoder().encode(text));
};

export const readTextFileSync = (p) => read(p);
export const existsSync = () => true;
export const writeFileSync = () => {
  throw new Error("writeFileSync is not available in the browser sandbox");
};

const fs = { readFileSync, readTextFileSync, existsSync, writeFileSync };
export default fs;
      `,
    }));
  },
};

function detectPart(fileName) {
  const base = fileName.replace(/\.(ts|js|py|rs)$/i, "");
  let match = base.match(/^day-\d+[.-]?([ab])$/i);
  if (match) return match[1].toLowerCase();
  match = base.match(/^\d+([ab])$/i);
  if (match) return match[1].toLowerCase();
  return "";
}

function partLabel(part) {
  if (!part) return "Solution";
  return `Part ${PART_NUMBER[part] || part.toUpperCase()}`;
}

function discoverSolutions() {
  const solutions = [];

  for (const yearEntry of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (!yearEntry.isDirectory() || !/^\d{4}$/.test(yearEntry.name)) continue;
    const year = Number(yearEntry.name);
    const yearPath = path.join(ROOT, yearEntry.name);

    for (const dayEntry of fs.readdirSync(yearPath, { withFileTypes: true })) {
      if (!dayEntry.isDirectory()) continue;
      const dayMatch = dayEntry.name.match(/^(?:day)?(\d+)$/i);
      if (!dayMatch) continue;
      const day = Number(dayMatch[1]);
      const dayPath = path.join(yearPath, dayEntry.name);

      for (const fileEntry of fs.readdirSync(dayPath, { withFileTypes: true })) {
        if (!fileEntry.isFile()) continue;
        const ext = path.extname(fileEntry.name).toLowerCase();
        if (!EXT_LANG[ext]) continue;
        if (SKIP_FILE.test(fileEntry.name)) continue;

        const abs = path.join(dayPath, fileEntry.name);
        const rel = path.relative(ROOT, abs).split(path.sep).join("/");
        const source = fs.readFileSync(abs, "utf8");

        solutions.push({
          year,
          day,
          abs,
          rel,
          fileName: fileEntry.name,
          ext,
          lang: EXT_LANG[ext],
          part: detectPart(fileEntry.name),
          source,
        });
      }
    }
  }

  return solutions;
}

function decodeHtml(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&hellip;/g, "…")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

async function loadTitles(daysNeeded) {
  let cache = {};
  if (fs.existsSync(TITLES_FILE)) {
    try {
      cache = JSON.parse(fs.readFileSync(TITLES_FILE, "utf8"));
    } catch {
      cache = {};
    }
  }

  if (NO_FETCH_TITLES) return cache;

  let changed = false;

  for (const { year, day } of daysNeeded) {
    cache[year] ??= {};
    const cached = cache[year][day];

    // A real title is cached. `null` means the problem was not published yet,
    // so only retry those when explicitly asked with --fetch-titles.
    if (cached) continue;
    if (cached === null && !FETCH_TITLES) continue;

    try {
      const res = await fetch(`https://adventofcode.com/${year}/day/${day}`, {
        headers: { "User-Agent": "aoc-solutions-index/1.0 (personal project)" },
      });

      if (res.status === 404) {
        cache[year][day] = null;
        changed = true;
        console.warn(
          `  ! ${year} day ${day}: not published yet (run "npm run titles" to retry)`,
        );
        continue;
      }

      if (!res.ok) {
        console.warn(`  ! ${year} day ${day}: HTTP ${res.status}`);
        continue;
      }

      const html = await res.text();
      const match = html.match(/<h2>\s*---\s*Day\s+\d+:\s*(.*?)\s*---\s*<\/h2>/i);

      if (match) {
        cache[year][day] = decodeHtml(match[1]);
        changed = true;
        console.log(`  ✓ ${year} day ${day}: ${cache[year][day]}`);
      } else {
        cache[year][day] = null;
        changed = true;
        console.warn(`  ! ${year} day ${day}: could not parse the title`);
      }
    } catch (err) {
      cache[year][day] = null;
      changed = true;
      console.warn(`  ! ${year} day ${day}: ${err.message} (cached as missing)`);
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  if (changed) {
    fs.writeFileSync(TITLES_FILE, JSON.stringify(cache, null, 2) + "\n");
  }
  return cache;
}

function cleanError(err) {
  if (err && Array.isArray(err.errors) && err.errors.length > 0) {
    return err.errors
      .map((e) => {
        const where = e.location ? ` (${e.location.file}:${e.location.line})` : "";
        return `${e.text}${where}`;
      })
      .join("; ");
  }
  return err?.message || String(err);
}

async function buildOnce() {
  fs.rmSync(SITE_DIR, { recursive: true, force: true });
  fs.mkdirSync(SOLUTIONS_DIR, { recursive: true });

  const solutions = discoverSolutions();
  const daysNeeded = [
    ...new Map(solutions.map((s) => [`${s.year}-${s.day}`, { year: s.year, day: s.day }])).values(),
  ];
  const titles = await loadTitles(daysNeeded);

  const bundles = new Map();
  const usedBundleIds = new Set();

  function bundleIdFor(solution) {
    const base = `${solution.year}-${solution.day}${solution.part || ""}`;
    let id = base;
    let n = 2;
    while (usedBundleIds.has(id)) id = `${base}-${n++}`;
    usedBundleIds.add(id);
    return id;
  }

  async function ensureBundle(solution) {
    if (bundles.has(solution.abs)) return bundles.get(solution.abs);

    const entry = { id: null, ok: false, error: null };
    bundles.set(solution.abs, entry);

    if (!RUNNABLE_EXT.has(solution.ext)) {
      entry.error = `${solution.lang} solutions run outside the browser. Open the source to run it locally.`;
      return entry;
    }

    if (/^\s*import[^;]*from\s+["']https?:/m.test(solution.source)) {
      entry.error = "Imports a remote module that cannot run in the browser sandbox.";
      return entry;
    }

    entry.id = bundleIdFor(solution);
    const outfile = path.join(SOLUTIONS_DIR, `${entry.id}.js`);

    try {
      await build({
        entryPoints: [solution.abs],
        outfile,
        bundle: true,
        format: "iife",
        platform: "browser",
        target: ["es2022"],
        charset: "utf8",
        legalComments: "none",
        logLevel: "silent",
        plugins: [fsShimPlugin],
      });
      entry.ok = true;
    } catch (err) {
      entry.error = cleanError(err);
      fs.rmSync(outfile, { force: true });
    }

    return entry;
  }

  const days = new Map();

  for (const solution of solutions) {
    const key = `${solution.year}-${solution.day}`;
    if (!days.has(key)) {
      days.set(key, {
        year: solution.year,
        day: solution.day,
        title: titles?.[solution.year]?.[solution.day] || "",
        problemUrl: `https://adventofcode.com/${solution.year}/day/${solution.day}`,
        parts: [],
      });
    }

    const day = days.get(key);
    const bundle = await ensureBundle(solution);
    const sourceUrl = `${REPO}/blob/${BRANCH}/${solution.rel}`;

    const splitParts =
      !solution.part &&
      /process\.argv/.test(solution.source) &&
      /args\[1\]/.test(solution.source);

    const variants = splitParts
      ? [
          { part: "a", label: partLabel("a"), args: ["n", "a"] },
          { part: "b", label: partLabel("b"), args: ["n", "b"] },
        ]
      : [
          {
            part: solution.part,
            label: partLabel(solution.part),
            args: [],
          },
        ];

    for (const variant of variants) {
      day.parts.push({
        id: `${solution.year}-${solution.day}-${day.parts.length + 1}`,
        part: variant.part,
        label: variant.label,
        lang: solution.lang,
        file: solution.rel,
        sourceUrl,
        runnable: bundle.ok,
        bundle: bundle.ok ? `solutions/${bundle.id}.js` : null,
        args: variant.args,
        note: bundle.ok ? null : bundle.error,
      });
    }
  }

  for (const day of days.values()) {
    const labelCounts = {};
    for (const part of day.parts) {
      labelCounts[part.label] = (labelCounts[part.label] || 0) + 1;
    }
    for (const part of day.parts) {
      if (labelCounts[part.label] > 1) part.label += ` · ${part.lang}`;
    }

    day.parts.sort((a, b) => {
      if (a.part !== b.part) return (a.part || "z").localeCompare(b.part || "z");
      if (a.runnable !== b.runnable) return a.runnable ? -1 : 1;
      return a.lang.localeCompare(b.lang);
    });
  }

  const years = [...new Set(solutions.map((s) => s.year))]
    .sort((a, b) => b - a)
    .map((year) => ({
      year,
      days: [...days.values()]
        .filter((d) => d.year === year)
        .sort((a, b) => a.day - b.day),
    }));

  const manifest = {
    generatedAt: new Date().toISOString(),
    repo: REPO,
    years,
  };

  for (const entry of fs.readdirSync(WEB_DIR, { withFileTypes: true })) {
    if (!entry.isFile() || entry.name === "titles.json") continue;
    fs.copyFileSync(path.join(WEB_DIR, entry.name), path.join(SITE_DIR, entry.name));
  }

  fs.writeFileSync(path.join(SITE_DIR, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

  const allParts = years.flatMap((y) => y.days.flatMap((d) => d.parts));
  const runnable = allParts.filter((p) => p.runnable).length;
  const sourceOnly = allParts.length - runnable;

  console.log(`\nBuilt ${allParts.length} solutions across ${years.length} years.`);
  console.log(`  ${runnable} runnable in the browser`);
  console.log(`  ${sourceOnly} source-only`);
  console.log(`  output: ${path.relative(ROOT, SITE_DIR)}/\n`);

  fs.writeFileSync(path.join(SITE_DIR, ".build-id"), String(Date.now()));
}

function startWatcher() {
  const targets = [
    ...fs
      .readdirSync(ROOT, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && /^\d{4}$/.test(entry.name))
      .map((entry) => path.join(ROOT, entry.name)),
    WEB_DIR,
  ];

  let timer = null;
  let building = false;
  let pending = false;

  const rebuild = async (reason) => {
    if (building) {
      pending = true;
      return;
    }

    building = true;
    try {
      await buildOnce();
      console.log(`  rebuilt after ${reason}\n`);
    } catch (err) {
      console.error(`  rebuild failed: ${err.message}\n`);
    } finally {
      building = false;
      if (pending) {
        pending = false;
        schedule("queued change");
      }
    }
  };

  const schedule = (reason) => {
    clearTimeout(timer);
    timer = setTimeout(() => rebuild(reason), 200);
  };

  const onChange = (event, filename) => {
    if (!filename) return;
    if (!/\.(ts|js|py|rs|json|html|css)$/i.test(filename)) return;
    schedule(filename);
  };

  const watched = new Set();

  const watchTarget = (target) => {
    if (watched.has(target)) return;
    watched.add(target);
    fs.watch(target, { recursive: true }, onChange);
  };

  for (const target of targets) {
    watchTarget(target);
  }

  // Pick up a brand new year folder without restarting the watcher.
  fs.watch(ROOT, (event, filename) => {
    if (!filename || !/^\d{4}$/.test(filename)) return;
    const full = path.join(ROOT, filename);
    if (fs.existsSync(full) && fs.statSync(full).isDirectory()) {
      watchTarget(full);
      schedule(filename);
    }
  });

  console.log(`Watching ${targets.length} folders for changes. Ctrl+C to stop.\n`);
}

if (WATCH) {
  if (!NO_INITIAL) {
    await buildOnce();
  }
  startWatcher();
} else {
  await buildOnce();
}
