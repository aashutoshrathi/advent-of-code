/*
 * Runs one bundled solution in a fresh worker.
 * The main thread sends { bundle, input, args } and receives streamed output.
 */

const MAX_OUTPUT = 512 * 1024;
let sent = 0;
let truncated = false;

function post(message) {
  self.postMessage(message);
}

function emit(text, stream = "stdout") {
  if (!text) return;
  if (truncated) return;

  if (sent + text.length > MAX_OUTPUT) {
    const room = Math.max(0, MAX_OUTPUT - sent);
    if (room > 0) {
      post({ type: "output", stream, text: text.slice(0, room) });
      sent += room;
    }
    truncated = true;
    post({
      type: "output",
      stream: "stderr",
      text: "\n[output truncated at 512 KB]\n",
    });
    return;
  }

  sent += text.length;
  post({ type: "output", stream, text });
}

function format(value, depth = 0, seen = new WeakSet()) {
  if (typeof value === "string") return value;
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (typeof value === "bigint") return `${value}n`;
  if (typeof value === "symbol") return value.toString();
  if (typeof value === "function") return `[Function: ${value.name || "anonymous"}]`;
  if (typeof value !== "object") return String(value);
  if (value instanceof Error) return value.stack || `${value.name}: ${value.message}`;
  if (value instanceof Date) return value.toISOString();
  if (value instanceof RegExp) return String(value);
  if (seen.has(value)) return "[Circular]";
  if (depth > 3) return Array.isArray(value) ? "[…]" : "{…}";

  seen.add(value);
  try {
    if (Array.isArray(value)) {
      const head = value.slice(0, 100).map((item) => format(item, depth + 1, seen));
      if (value.length > 100) head.push(`… ${value.length - 100} more`);
      return `[ ${head.join(", ")} ]`;
    }

    if (value instanceof Map) {
      const entries = [...value]
        .slice(0, 50)
        .map(([key, val]) => `${format(key, depth + 1, seen)} => ${format(val, depth + 1, seen)}`);
      if (value.size > 50) entries.push(`… ${value.size - 50} more`);
      return `Map(${value.size}) { ${entries.join(", ")} }`;
    }

    if (value instanceof Set) {
      const entries = [...value].slice(0, 50).map((item) => format(item, depth + 1, seen));
      if (value.size > 50) entries.push(`… ${value.size - 50} more`);
      return `Set(${value.size}) { ${entries.join(", ")} }`;
    }

    const keys = Object.keys(value);
    if (keys.length === 0) return "{}";
    const body = keys.slice(0, 50).map((key) => `${key}: ${format(value[key], depth + 1, seen)}`);
    if (keys.length > 50) body.push(`… ${keys.length - 50} more`);
    return `{ ${body.join(", ")} }`;
  } finally {
    seen.delete(value);
  }
}

function formatArgs(args) {
  return args.map((arg) => format(arg)).join(" ");
}

class ExitSignal extends Error {
  constructor(code) {
    super(`Process exited with code ${code}`);
    this.name = "ExitSignal";
    this.code = code;
  }
}

const timers = new Map();

globalThis.console = {
  log: (...args) => emit(formatArgs(args) + "\n"),
  info: (...args) => emit(formatArgs(args) + "\n"),
  debug: (...args) => emit(formatArgs(args) + "\n"),
  warn: (...args) => emit(formatArgs(args) + "\n", "stderr"),
  error: (...args) => emit(formatArgs(args) + "\n", "stderr"),
  dir: (value) => emit(format(value) + "\n"),
  table: (value) => emit(format(value) + "\n"),
  trace: (...args) => emit("Trace: " + formatArgs(args) + "\n", "stderr"),
  assert: (condition, ...args) => {
    if (!condition) emit("Assertion failed: " + formatArgs(args) + "\n", "stderr");
  },
  time: (label = "default") => timers.set(label, performance.now()),
  timeEnd: (label = "default") => {
    const started = timers.get(label);
    if (started === undefined) return;
    timers.delete(label);
    emit(`${label}: ${(performance.now() - started).toFixed(3)}ms\n`);
  },
  timeLog: (label = "default", ...args) => {
    const started = timers.get(label);
    if (started === undefined) return;
    const suffix = args.length ? " " + formatArgs(args) : "";
    emit(`${label}: ${(performance.now() - started).toFixed(3)}ms${suffix}\n`);
  },
  group: () => {},
  groupCollapsed: () => {},
  groupEnd: () => {},
  count: () => {},
  countReset: () => {},
  clear: () => {},
};

const hrtime = (previous) => {
  const now = performance.now() * 1e6;
  let seconds = Math.floor(now / 1e9);
  let nanos = Math.floor(now % 1e9);
  if (previous) {
    seconds -= previous[0];
    nanos -= previous[1];
    if (nanos < 0) {
      seconds -= 1;
      nanos += 1e9;
    }
  }
  return [seconds, nanos];
};
hrtime.bigint = () => BigInt(Math.round(performance.now() * 1e6));

globalThis.process = {
  argv: ["deno", "solution.ts"],
  env: {},
  platform: "browser",
  version: "v0.0.0",
  versions: {},
  cwd: () => "/",
  nextTick: (fn, ...args) => fn(...args),
  hrtime,
  exit(code = 0) {
    throw new ExitSignal(code);
  },
  stdout: {
    isTTY: false,
    columns: 120,
    write(chunk) {
      emit(String(chunk));
      return true;
    },
  },
  stderr: {
    isTTY: false,
    write(chunk) {
      emit(String(chunk), "stderr");
      return true;
    },
  },
};

globalThis.Deno = {
  args: [],
  cwd: () => "/",
  env: {
    get: () => undefined,
    has: () => false,
    toObject: () => ({}),
  },
  exit(code = 0) {
    throw new ExitSignal(code);
  },
  readFileSync(path) {
    return new TextEncoder().encode(globalThis.__AOC_READ__(String(path)));
  },
  readTextFileSync(path) {
    return globalThis.__AOC_READ__(String(path));
  },
  writeFileSync() {
    throw new Error("writeFileSync is not available in the browser sandbox");
  },
  stdout: {
    writeSync(_fd, data) {
      emit(typeof data === "string" ? data : new TextDecoder().decode(data));
    },
  },
  stderr: {
    writeSync(_fd, data) {
      emit(typeof data === "string" ? data : new TextDecoder().decode(data), "stderr");
    },
  },
};

self.onmessage = (event) => {
  const { bundle, input = "", args = [] } = event.data || {};
  const started = performance.now();

  globalThis.Deno.args = args;
  globalThis.process.argv = ["deno", "solution.ts", ...args];
  globalThis.__dirname = "/";
  globalThis.__AOC_READ__ = (path) => {
    if (/(^|\/)(main_)?input\.txt$/.test(path)) return input;
    throw new Error(`The browser sandbox only provides input.txt (tried to read "${path}")`);
  };

  try {
    importScripts(bundle);
    post({ type: "done", ms: performance.now() - started });
  } catch (err) {
    if (err instanceof ExitSignal) {
      post({ type: "exit", code: err.code, ms: performance.now() - started });
      return;
    }
    post({
      type: "error",
      message: String((err && err.message) || err),
      stack: err && err.stack ? String(err.stack) : "",
      ms: performance.now() - started,
    });
  }
};
