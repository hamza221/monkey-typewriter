// Entry point: wires the setup form, keyboard preview, and session lifecycle.

import { LAYOUTS, LANGUAGES, ANIMATION_MAX_KPS, PERF_WARN_KPS } from "./config.js";
import { loadDictionary } from "./dictionary.js";
import { buildKeyPool, MonkeySimulator } from "./simulator.js";
import * as ui from "./ui.js";

const layoutLib = new window.SimpleKeyboardLayouts.default();
const $ = (id) => document.getElementById(id);

let previewKeyboard = null;
let liveKeyboard = null;
let simulator = null;
let animationsOn = true; // key-press animation, toggleable in setup + live session
let sessionRecord = null; // full session data for JSON export

function setAnimationsOn(on) {
  animationsOn = on;
  $("anim-checkbox").checked = on;
  $("anim-btn").textContent = on ? "✨ Keys: ON" : "🙈 Keys: OFF";
}

/* ---------- setup screen ---------- */

function fillSelect(el, items) {
  el.replaceChildren(...items.map(({ id, label }) => new Option(label, id)));
}

function renderPreview() {
  const { layout } = layoutLib.get($("layout-select").value);
  if (previewKeyboard) previewKeyboard.setOptions({ layout });
  else previewKeyboard = ui.createKeyboard(".preview-keyboard", layout);
}

function init() {
  fillSelect($("layout-select"), LAYOUTS);
  fillSelect($("language-select"), LANGUAGES);
  renderPreview();

  $("layout-select").addEventListener("change", renderPreview);
  $("speed-input").addEventListener("input", () => {
    const speed = Number($("speed-input").value);
    $("speed-notice").classList.toggle("hidden", speed <= ANIMATION_MAX_KPS || speed > PERF_WARN_KPS);
    $("perf-warning").classList.toggle("hidden", speed <= PERF_WARN_KPS);
  });
  $("anim-checkbox").addEventListener("change", (e) => setAnimationsOn(e.target.checked));
  $("anim-btn").addEventListener("click", () => setAnimationsOn(!animationsOn));
  $("setup-form").addEventListener("submit", (e) => {
    e.preventDefault();
    startSession();
  });
  $("stop-btn").addEventListener("click", () => simulator?.stop());
  $("again-btn").addEventListener("click", () => ui.showSetup());
  $("export-btn").addEventListener("click", exportSession);
}

/* ---------- session lifecycle ---------- */

async function startSession() {
  const lang = $("language-select").value;
  const minutes = Number($("duration-input").value);
  const keysPerSecond = Number($("speed-input").value);
  const { layout } = layoutLib.get($("layout-select").value);

  $("start-btn").disabled = true;
  ui.setDictStatus("📖 Teaching the monkey to read…");
  let dictionary;
  try {
    dictionary = await loadDictionary(lang);
  } catch (err) {
    ui.setDictStatus(`😿 Couldn't load the dictionary: ${err.message}`, true);
    $("start-btn").disabled = false;
    return;
  }
  ui.setDictStatus("");
  $("start-btn").disabled = false;

  ui.showSession();
  const feed = new LiveFeedBundle(layout);

  const startTime = performance.now();
  sessionRecord = {
    app: "monkey-typewriter",
    startedAt: new Date().toISOString(),
    settings: {
      layout: $("layout-select").value,
      language: lang,
      durationMinutes: minutes,
      keysPerSecond,
      keyAnimation: animationsOn,
    },
    ranMs: null,
    stats: null,
    wordsFound: [],
    fullText: "",
  };

  simulator = new MonkeySimulator({
    keyPool: buildKeyPool(layout.default),
    dictionary,
    durationMs: minutes * 60_000,
    keysPerSecond,
    on: {
      key: (button, char, capsOn) => {
        if (animationsOn) ui.flashKey(liveKeyboard, button);
        if (button === "{lock}") ui.setCapsLock(liveKeyboard, capsOn);
        else {
          feed.live.push(char);
          sessionRecord.fullText += char;
        }
      },
      word: (word) => {
        feed.words.add(word);
        ui.popBanana();
        sessionRecord.wordsFound.push({
          word,
          atKeystroke: simulator.stats.keystrokes,
          atMs: Math.round(performance.now() - startTime),
        });
      },
      tick: (remainingMs) => {
        ui.updateTimer(remainingMs);
        ui.updateStats(simulator.stats); // once per tick, not per key
      },
      end: (stats) => {
        sessionRecord.ranMs = Math.round(performance.now() - startTime);
        sessionRecord.stats = { ...stats };
        ui.setMonkeyTyping(false);
        ui.showSummary(stats);
      },
    },
  });

  ui.setMonkeyTyping(true);
  ui.updateStats(simulator.stats);
  simulator.start();
}

function exportSession() {
  if (!sessionRecord) return;
  const blob = new Blob([JSON.stringify(sessionRecord, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `monkey-session-${sessionRecord.startedAt.replace(/[:.]/g, "-")}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// Rebuilds the live keyboard + panes for a fresh session.
class LiveFeedBundle {
  constructor(layout) {
    if (liveKeyboard) liveKeyboard.destroy();
    liveKeyboard = ui.createKeyboard(".live-keyboard", layout);
    ui.setCapsLock(liveKeyboard, false);
    this.live = new ui.LiveFeed();
    this.words = new ui.WordList();
  }
}

init();

// Dev hook: ?autostart launches a session immediately (used for smoke tests).
if (new URLSearchParams(location.search).has("autostart")) startSession();
