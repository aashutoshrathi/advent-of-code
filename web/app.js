const $ = (selector) => document.querySelector(selector);

const state = {
  manifest: null,
  days: [],
  parts: [],
  selectedId: null,
  currentPart: null,
  query: "",
  worker: null,
  timer: null,
  running: false,
  timeoutMs: Number(localStorage.getItem("aoc.timeout") || 15000),
  outputQueue: [],
  outputFrame: 0,
  outputBytes: 0,
  saveTimer: null,
};

const LANG_SHORT = {
  TypeScript: "TS",
  JavaScript: "JS",
  Python: "PY",
  Rust: "RS",
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

function formatMs(ms) {
  if (!Number.isFinite(ms)) return "";
  if (ms < 1) return "<1 ms";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

function inputKey(part) {
  return `aoc.input.${part.year}-${part.day}`;
}

function loadInput(part) {
  try {
    return localStorage.getItem(inputKey(part)) || "";
  } catch {
    return "";
  }
}

function saveInput(part, value) {
  try {
    localStorage.setItem(inputKey(part), value);
  } catch {
    /* storage can be unavailable in private mode */
  }
}

/* ---------- boot ---------- */

async function init() {
  try {
    const res = await fetch("manifest.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.manifest = await res.json();
  } catch (err) {
    $("#detail").innerHTML = `
      <div class="empty">
        <div class="empty-inner">
          <span class="empty-star">★</span>
          <h2>Could not load the index</h2>
          <p>Run <code>npm run build</code> first, then serve the <code>site/</code> folder.</p>
          <p style="margin-top:8px;color:var(--faint)">${escapeHtml(err.message)}</p>
        </div>
      </div>`;
    return;
  }

  state.days = state.manifest.years.flatMap((year) =>
    year.days.map((day) => ({ ...day, year: year.year })),
  );
  state.parts = state.days.flatMap((day) =>
    day.parts.map((part) => ({
      ...part,
      year: day.year,
      day: day.day,
      title: day.title,
      problemUrl: day.problemUrl,
    })),
  );

  const runnable = state.parts.filter((part) => part.runnable).length;
  $("#stats").innerHTML = `<strong>${runnable}</strong> runnable · ${state.parts.length} total`;
  if (state.manifest.repo) $("#repo-link").href = state.manifest.repo;

  if (![5000, 15000, 60000].includes(state.timeoutMs)) state.timeoutMs = 15000;

  renderSidebar();

  const fromHash = state.parts.find((part) => part.id === location.hash.slice(1));
  const last = localStorage.getItem("aoc.last");
  const initial =
    fromHash ||
    state.parts.find((part) => part.id === last) ||
    state.parts[0];

  if (initial) {
    selectPart(initial.id, { scroll: true });
  } else {
    $("#detail").innerHTML = `
      <div class="empty">
        <div class="empty-inner">
          <span class="empty-star">★</span>
          <h2>No solutions yet</h2>
          <p>Add a solution file and run <code>npm run build</code>.</p>
        </div>
      </div>`;
  }

  $("#search").addEventListener("input", (event) => {
    state.query = event.target.value;
    renderSidebar();
  });

  window.addEventListener("hashchange", () => {
    const part = state.parts.find((item) => item.id === location.hash.slice(1));
    if (part && part.id !== state.selectedId) selectPart(part.id, { scroll: true });
  });
}

/* ---------- sidebar ---------- */

function dayMatches(day, year, query) {
  if (!query) return true;
  const haystack = [
    String(year),
    String(day.day),
    `day ${day.day}`,
    day.title,
    ...day.parts.flatMap((part) => [part.label, part.lang, part.part]),
  ]
    .join(" ")
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token));
}

function renderSidebar() {
  const nav = $("#years");
  nav.innerHTML = "";

  let shown = 0;

  for (const year of state.manifest.years) {
    const days = year.days.filter((day) => dayMatches(day, year.year, state.query));
    if (days.length === 0) continue;

    const section = document.createElement("section");
    section.className = "year";

    const head = document.createElement("div");
    head.className = "year-head";
    head.innerHTML = `<span>${year.year}</span><span class="year-count">${days.length} day${
      days.length === 1 ? "" : "s"
    }</span>`;
    section.append(head);

    for (const day of days) {
      section.append(renderDay(day, year.year));
    }

    nav.append(section);
    shown += days.length;
  }

  if (shown === 0) {
    nav.innerHTML = `<p class="sidebar-empty">No solutions match “${escapeHtml(state.query)}”.</p>`;
  }
}

function renderDay(day, year) {
  const el = document.createElement("div");
  el.className = "day";
  if (day.parts.some((part) => part.id === state.selectedId)) el.classList.add("active");

  const head = document.createElement("div");
  head.className = "day-head";
  head.innerHTML = `<span class="day-num">Day ${day.day}</span><span class="day-title">${escapeHtml(
    day.title || "",
  )}</span>`;
  head.addEventListener("click", () => {
    if (day.parts[0]) selectPart(day.parts[0].id, { scroll: true });
  });

  const parts = document.createElement("div");
  parts.className = "day-parts";

  const partCounts = {};
  for (const part of day.parts) {
    partCounts[part.part] = (partCounts[part.part] || 0) + 1;
  }

  for (const part of day.parts) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "part-chip";
    const base = part.part ? part.part.toUpperCase() : "•";
    chip.textContent =
      partCounts[part.part] > 1 ? `${base}·${LANG_SHORT[part.lang] || part.lang}` : base;
    chip.title = `${part.label} · ${part.lang}${part.runnable ? "" : " (source only)"}`;
    if (part.id === state.selectedId) chip.classList.add("active");
    if (!part.runnable) chip.classList.add("source-only");
    chip.addEventListener("click", (event) => {
      event.stopPropagation();
      selectPart(part.id, { scroll: true });
    });
    parts.append(chip);
  }

  el.append(head, parts);
  return el;
}

/* ---------- selection ---------- */

function selectPart(id, options = {}) {
  const part = state.parts.find((item) => item.id === id);
  if (!part) return;

  const currentInput = $("#input");
  if (state.currentPart && currentInput) {
    saveInput(state.currentPart, currentInput.value);
  }

  stopRun();
  state.selectedId = id;
  state.currentPart = part;
  localStorage.setItem("aoc.last", id);
  history.replaceState(null, "", `#${id}`);

  renderSidebar();
  renderDetail(part);

  if (options.scroll) {
    const active = document.querySelector(".day.active");
    if (active) active.scrollIntoView({ block: "nearest" });
  }
}

/* ---------- detail ---------- */

function renderDetail(part) {
  const detail = $("#detail");
  detail.innerHTML = "";

  const head = document.createElement("div");
  head.className = "detail-head";
  head.innerHTML = `
    <div class="crumbs">
      <span>${part.year}</span>
      <span class="dot"></span>
      <span>Day ${part.day}</span>
      <span class="dot"></span>
      <span>${escapeHtml(part.label)}</span>
    </div>
    <h2 class="detail-title">${escapeHtml(part.title || `Day ${part.day}`)}</h2>
    <div class="meta">
      <a class="btn" href="${escapeHtml(part.problemUrl)}" target="_blank" rel="noreferrer">Problem ↗</a>
      <a class="btn ghost" href="${escapeHtml(part.sourceUrl)}" target="_blank" rel="noreferrer">Source ↗</a>
      <span class="badge lang">${escapeHtml(part.lang)}</span>
      <span class="badge part">${escapeHtml(part.label)}</span>
      ${part.runnable ? "" : '<span class="badge source-only">source only</span>'}
    </div>
  `;
  detail.append(head);

  if (!part.runnable) {
    const notice = document.createElement("div");
    notice.className = "notice";
    notice.innerHTML = `
      <p><strong>This solution can't run in the browser.</strong></p>
      <p>${escapeHtml(
        part.note || "It needs a runtime that isn't available in the browser sandbox.",
      )}</p>
      <a class="btn" href="${escapeHtml(part.sourceUrl)}" target="_blank" rel="noreferrer">Open source ↗</a>
    `;
    detail.append(notice);
    return;
  }

  detail.append(buildRunner(part));

  const textarea = $("#input");
  textarea.value = loadInput(part);
  updateInputStats();
  if (window.matchMedia("(min-width: 981px)").matches) textarea.focus();
}

function buildRunner(part) {
  const runner = document.createElement("div");
  runner.className = "runner";
  runner.innerHTML = `
    <div class="pane">
      <div class="pane-head">
        <span class="pane-title">Input</span>
        <div class="pane-actions">
          <button class="btn small ghost" id="load-file" type="button">Load file</button>
          <button class="btn small ghost" id="clear-input" type="button">Clear</button>
        </div>
      </div>
      <textarea id="input" class="input-area" spellcheck="false" placeholder="Paste your puzzle input here…"></textarea>
      <div class="input-foot">
        <span id="input-stats">0 lines · 0 chars</span>
        <span class="hint">⌘/Ctrl + Enter to run</span>
      </div>
    </div>
    <div class="pane">
      <div class="pane-head">
        <span class="pane-title">Output</span>
        <div class="pane-actions">
          <span id="status" class="status">Idle</span>
          <select id="timeout" class="timeout" title="Run timeout">
            <option value="5000">5s</option>
            <option value="15000">15s</option>
            <option value="60000">60s</option>
          </select>
          <button class="btn small ghost" id="copy-output" type="button">Copy</button>
        </div>
      </div>
      <pre id="output" class="output" aria-live="polite"></pre>
      <div class="run-bar">
        <button class="btn primary" id="run" type="button">Run ▶</button>
        <button class="btn danger" id="stop" type="button" hidden>Stop ■</button>
        <span class="spacer"></span>
        <span class="hint">Runs locally in a Web Worker</span>
      </div>
    </div>
  `;

  const textarea = runner.querySelector("#input");
  const timeout = runner.querySelector("#timeout");
  timeout.value = String(state.timeoutMs);

  runner.querySelector("#run").addEventListener("click", () => run(part));
  runner.querySelector("#stop").addEventListener("click", () => stopRun(true));
  runner.querySelector("#clear-input").addEventListener("click", () => {
    textarea.value = "";
    saveInput(part, "");
    updateInputStats();
    textarea.focus();
  });
  runner.querySelector("#copy-output").addEventListener("click", copyOutput);
  runner.querySelector("#load-file").addEventListener("click", () => pickFile(textarea));

  timeout.addEventListener("change", () => {
    state.timeoutMs = Number(timeout.value) || 15000;
    localStorage.setItem("aoc.timeout", String(state.timeoutMs));
  });

  textarea.addEventListener("input", () => {
    updateInputStats();
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => saveInput(part, textarea.value), 250);
  });

  textarea.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      run(part);
    }
  });

  textarea.addEventListener("dragover", (event) => {
    event.preventDefault();
    textarea.classList.add("dragover");
  });
  textarea.addEventListener("dragleave", () => textarea.classList.remove("dragover"));
  textarea.addEventListener("drop", (event) => {
    event.preventDefault();
    textarea.classList.remove("dragover");
    const file = event.dataTransfer?.files?.[0];
    if (file) readFileInto(file, textarea);
  });

  return runner;
}

function updateInputStats() {
  const textarea = $("#input");
  const stats = $("#input-stats");
  if (!textarea || !stats) return;
  const value = textarea.value;
  const lines = value ? value.split("\n").length : 0;
  stats.textContent = `${lines} line${lines === 1 ? "" : "s"} · ${value.length} chars`;
}

/* ---------- file input ---------- */

let filePicker = null;

function pickFile(textarea) {
  if (!filePicker) {
    filePicker = document.createElement("input");
    filePicker.type = "file";
    filePicker.accept = ".txt,text/plain";
    filePicker.hidden = true;
    document.body.append(filePicker);
  }
  filePicker.onchange = () => {
    const file = filePicker.files?.[0];
    if (file) readFileInto(file, textarea);
    filePicker.value = "";
  };
  filePicker.click();
}

function readFileInto(file, textarea) {
  const reader = new FileReader();
  reader.onload = () => {
    textarea.value = String(reader.result ?? "");
    textarea.dispatchEvent(new Event("input"));
    textarea.focus();
  };
  reader.readAsText(file);
}

/* ---------- running ---------- */

function setStatus(kind, label) {
  const status = $("#status");
  if (!status) return;
  status.className = kind ? `status ${kind}` : "status";
  status.textContent = label;
}

function appendOutput(text, cls = "") {
  if (!text) return;
  state.outputBytes += text.length;
  if (state.outputBytes > 1024 * 1024) return;
  state.outputQueue.push({ text, cls });
  if (!state.outputFrame) {
    state.outputFrame = requestAnimationFrame(flushOutput);
  }
}

function flushOutput() {
  state.outputFrame = 0;
  const output = $("#output");
  if (!output) {
    state.outputQueue.length = 0;
    return;
  }

  const nearBottom = output.scrollHeight - output.scrollTop - output.clientHeight < 80;
  const fragment = document.createDocumentFragment();

  for (const { text, cls } of state.outputQueue) {
    if (cls) {
      const span = document.createElement("span");
      span.className = cls;
      span.textContent = text;
      fragment.append(span);
    } else {
      fragment.append(document.createTextNode(text));
    }
  }

  state.outputQueue.length = 0;
  output.append(fragment);
  if (nearBottom) output.scrollTop = output.scrollHeight;
}

function run(part) {
  if (state.running) return;

  const textarea = $("#input");
  const output = $("#output");
  const runButton = $("#run");
  const stopButton = $("#stop");
  if (!textarea || !output || !runButton || !stopButton) return;

  const input = textarea.value;
  saveInput(part, input);

  output.textContent = "";
  state.outputBytes = 0;
  state.outputQueue.length = 0;
  state.running = true;
  runButton.disabled = true;
  stopButton.hidden = false;
  setStatus("running", "Running…");

  let worker;
  try {
    worker = new Worker("worker.js");
  } catch (err) {
    appendOutput(`Failed to start the worker: ${err.message}\n`, "err");
    finish("error", "Error");
    return;
  }

  state.worker = worker;
  const timeoutMs = state.timeoutMs;

  state.timer = setTimeout(() => {
    if (!state.running) return;
    worker.terminate();
    state.worker = null;
    appendOutput(
      `\n[sys] Timed out after ${(timeoutMs / 1000).toFixed(0)}s. The worker was terminated.\n`,
      "sys",
    );
    finish("timeout", "Timed out");
  }, timeoutMs);

  worker.onmessage = (event) => {
    const message = event.data || {};
    switch (message.type) {
      case "output":
        appendOutput(message.text, message.stream === "stderr" ? "err" : "");
        break;
      case "done":
        finish("ok", `Done in ${formatMs(message.ms)}`);
        break;
      case "exit":
        if (message.code === 0) finish("ok", `Exited in ${formatMs(message.ms)}`);
        else finish("error", `Exited with code ${message.code}`);
        break;
      case "error":
        appendOutput(`\n${message.stack || message.message}\n`, "err");
        finish("error", "Error");
        break;
      default:
        break;
    }
  };

  worker.onerror = (event) => {
    appendOutput(`\n${event.message || "Worker error"}\n`, "err");
    finish("error", "Error");
  };

  worker.postMessage({ bundle: part.bundle, input, args: part.args || [] });
}

function finish(kind, label) {
  if (state.timer) {
    clearTimeout(state.timer);
    state.timer = null;
  }
  if (state.worker) {
    state.worker.terminate();
    state.worker = null;
  }
  state.running = false;

  const runButton = $("#run");
  const stopButton = $("#stop");
  if (runButton) runButton.disabled = false;
  if (stopButton) stopButton.hidden = true;
  setStatus(kind, label);
}

function stopRun(manual = false) {
  if (!state.running) return;

  if (state.timer) {
    clearTimeout(state.timer);
    state.timer = null;
  }
  if (state.worker) {
    state.worker.terminate();
    state.worker = null;
  }
  state.running = false;

  const runButton = $("#run");
  const stopButton = $("#stop");
  if (runButton) runButton.disabled = false;
  if (stopButton) stopButton.hidden = true;

  if (manual) {
    appendOutput("\n[sys] Stopped.\n", "sys");
    setStatus("timeout", "Stopped");
  }
}

/* ---------- output helpers ---------- */

async function copyOutput() {
  const output = $("#output");
  if (!output) return;
  const text = output.textContent;

  try {
    await navigator.clipboard.writeText(text);
    flashButton("#copy-output", "Copied");
  } catch {
    const range = document.createRange();
    range.selectNodeContents(output);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    document.execCommand("copy");
    selection.removeAllRanges();
    flashButton("#copy-output", "Copied");
  }
}

function flashButton(selector, text) {
  const button = $(selector);
  if (!button) return;
  const original = button.textContent;
  button.textContent = text;
  setTimeout(() => {
    if (button.isConnected) button.textContent = original;
  }, 1200);
}

init();
