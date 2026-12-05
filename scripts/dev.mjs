import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const children = new Set();

function run(args) {
  const child = spawn(process.execPath, args, { cwd: ROOT, stdio: "inherit" });
  children.add(child);
  child.on("exit", () => children.delete(child));
  return child;
}

function shutdown(code = 0) {
  for (const child of children) {
    child.kill("SIGTERM");
  }
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

// Build once so the server has a complete site/ to serve, then watch.
const first = run(["scripts/build.mjs"]);

first.on("exit", (code) => {
  if (code) {
    shutdown(code);
    return;
  }

  const watch = run(["scripts/build.mjs", "--watch", "--no-initial"]);
  const serve = run(["scripts/serve.mjs"]);

  watch.on("exit", (code) => shutdown(code ?? 0));
  serve.on("exit", (code) => shutdown(code ?? 0));
});
