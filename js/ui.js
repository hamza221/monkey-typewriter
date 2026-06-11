// All DOM concerns: keyboard rendering, live feed, word chips, bananas, monkey, stats.

import { FEED_MAX_CHARS, WORD_LIST_MAX, KEY_FLASH_MS } from "./config.js";

const $ = (id) => document.getElementById(id);

/* ---------- keyboards (simple-keyboard) ---------- */

export function createKeyboard(selector, layout) {
  return new window.SimpleKeyboard.default(selector, {
    layout,
    physicalKeyboardHighlight: false,
    mergeDisplay: true,
    display: { "{lock}": "caps 🔒", "{space}": " ", "{bksp}": "⌫", "{enter}": "↵", "{tab}": "⇥", "{shift}": "⇧" },
  });
}

export function flashKey(keyboard, button) {
  // Toggle the class on the DOM node directly: addButtonTheme() re-renders the
  // whole keyboard, which is too slow/janky at monkey typing speeds.
  const els = keyboard.getButtonElement(button);
  if (!els) return;
  for (const el of Array.isArray(els) ? els : [els]) {
    el.classList.remove("key-pressed");
    void el.offsetWidth; // force reflow so a rapid re-press restarts the animation
    el.classList.add("key-pressed");
    clearTimeout(el._flashTimer);
    el._flashTimer = setTimeout(() => el.classList.remove("key-pressed"), KEY_FLASH_MS);
  }
}

export function setCapsLock(keyboard, on) {
  // Direct DOM toggle for the same reason as flashKey: avoid full re-renders.
  const el = keyboard.getButtonElement("{lock}");
  el?.classList.toggle("key-caps-on", on);
  $("caps-indicator").classList.toggle("hidden", !on);
}

/* ---------- live feed (batched writes for performance) ---------- */

export class LiveFeed {
  constructor() {
    this.el = $("live-feed");
    this.node = document.createTextNode("");
    this.el.replaceChildren(this.node);
    this.pending = "";
    this.scheduled = false;
  }

  push(char) {
    this.pending += char;
    if (this.scheduled) return;
    this.scheduled = true;
    requestAnimationFrame(() => this._flush());
  }

  _flush() {
    this.scheduled = false;
    let text = this.node.data + this.pending;
    this.pending = "";
    if (text.length > FEED_MAX_CHARS) text = text.slice(-FEED_MAX_CHARS);
    this.node.data = text;
    this.el.scrollTop = this.el.scrollHeight;
  }
}

/* ---------- found-words pane ---------- */

export class WordList {
  constructor() {
    this.el = $("word-list");
    this.el.replaceChildren();
    this.count = 0;
  }

  add(word) {
    const chip = document.createElement("span");
    chip.className = "word-chip pop-in";
    chip.textContent = `🍌 ${word}`;
    this.el.prepend(chip);
    if (++this.count > WORD_LIST_MAX) this.el.lastChild.remove();
  }
}

/* ---------- banana pop + monkey animation ---------- */

export function popBanana() {
  const layer = $("banana-layer");
  if (layer.childElementCount > 12) return; // don't flood the DOM in banana storms
  const b = document.createElement("span");
  b.className = "banana-pop";
  b.textContent = "🍌";
  b.style.left = `${10 + Math.random() * 80}%`;
  b.style.setProperty("--spin", `${(Math.random() * 720 - 360) | 0}deg`);
  b.addEventListener("animationend", () => b.remove());
  layer.appendChild(b);
}

export function setMonkeyTyping(on) {
  $("monkey").classList.toggle("typing", on);
  $("arm-left").classList.toggle("typing", on);
  $("arm-right").classList.toggle("typing", on);
}

/* ---------- stats / timer ---------- */

export function updateTimer(remainingMs) {
  const total = Math.ceil(remainingMs / 1000);
  const m = String((total / 60) | 0).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  $("time-left").textContent = `${m}:${s}`;
}

export function updateStats({ keystrokes, wordsFound, longestWord }) {
  $("keystroke-count").textContent = keystrokes.toLocaleString();
  $("word-count").textContent = wordsFound.toLocaleString();
  $("best-word").textContent = longestWord || "—";
}

/* ---------- screens ---------- */

export function showSession() {
  $("setup-screen").classList.add("hidden");
  $("session-screen").classList.remove("hidden");
}

export function showSetup() {
  $("session-screen").classList.add("hidden");
  $("summary-modal").classList.add("hidden");
  $("setup-screen").classList.remove("hidden");
}

export function showSummary({ keystrokes, wordsFound, longestWord }) {
  $("summary-text").innerHTML =
    `Your monkey hammered <b>${keystrokes.toLocaleString()}</b> keys and typed ` +
    `<b>${wordsFound.toLocaleString()}</b> real word${wordsFound === 1 ? "" : "s"}! ` +
    (longestWord ? `Longest masterpiece: <b>“${longestWord}”</b> 🏆` : `No real words this time… 🙈`);
  $("summary-modal").classList.remove("hidden");
}

export function setDictStatus(msg, isError = false) {
  const el = $("dict-status");
  el.textContent = msg;
  el.classList.toggle("error", isError);
}
