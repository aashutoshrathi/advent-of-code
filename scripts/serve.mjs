import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "site");
const PORT = Number(process.env.PORT || 4321);
const BUILD_ID = path.join(ROOT, ".build-id");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".map": "application/json",
};

const RELOAD_SCRIPT = `
<script>
  (() => {
    const source = new EventSource("/__reload");
    source.onmessage = () => location.reload();
  })();
</script>`;

if (!fs.existsSync(ROOT)) {
  console.error(`site/ not found. Run "npm run build" first.`);
  process.exit(1);
}

const clients = new Set();

function readBuildId() {
  try {
    return fs.readFileSync(BUILD_ID, "utf8").trim();
  } catch {
    return "";
  }
}

let lastBuildId = readBuildId();

fs.watchFile(BUILD_ID, { interval: 300 }, () => {
  const id = readBuildId();
  if (!id || id === lastBuildId) return;
  lastBuildId = id;
  for (const client of clients) {
    client.write("data: reload\n\n");
  }
});

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  let pathname = decodeURIComponent(url.pathname);

  if (pathname === "/__reload") {
    res.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    });
    res.flushHeaders?.();
    res.write("retry: 1000\n\n");
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return;
  }

  if (pathname.endsWith("/")) pathname += "index.html";

  const file = path.join(ROOT, pathname);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
    res.writeHead(403, { "content-type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    const ext = path.extname(file);
    const headers = {
      "content-type": MIME[ext] || "application/octet-stream",
      "cache-control": "no-store",
    };

    if (ext === ".html") {
      const html = data.toString("utf8").replace("</body>", `${RELOAD_SCRIPT}</body>`);
      res.writeHead(200, headers);
      res.end(html);
      return;
    }

    res.writeHead(200, headers);
    res.end(data);
  });
});

const heartbeat = setInterval(() => {
  for (const client of clients) client.write(": ping\n\n");
}, 15000);
heartbeat.unref();

server.listen(PORT, () => {
  console.log(`\n  Serving site/ at http://localhost:${PORT}`);
  console.log(`  Live reload is on. Edit a solution and the page refreshes.\n`);
});
