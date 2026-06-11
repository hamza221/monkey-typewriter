// The monkey brain: picks uniformly random keys from the layout's single-key pool.
// No modifier combos (no shift+x), but caps lock is a real key in the pool and
// its state persists until the monkey happens to press it again.

import { isRealWord } from "./dictionary.js";

const LETTER_RE = /\p{L}/u;

// Special buttons excluded from the pool (they don't produce a visible character).
// {space} and {lock} are handled explicitly: space prints " ", lock toggles caps.
const EXCLUDED = new Set(["{bksp}", "{tab}", "{enter}", "{shift}", ".com", "{shiftleft}", "{shiftright}", "{controlleft}", "{controlright}", "{altleft}", "{altright}", "{metaleft}", "{metaright}"]);

/** Build the uniform key pool from a simple-keyboard default layer. */
export function buildKeyPool(layoutRows) {
  const pool = [];
  for (const row of layoutRows) {
    for (const button of row.split(" ")) {
      if (!EXCLUDED.has(button)) pool.push(button);
    }
  }
  return pool;
}

export class MonkeySimulator {
  /**
   * @param {object} opts
   * @param {string[]} opts.keyPool - buttons the monkey can press (incl. "{lock}", "{space}")
   * @param {Set<string>} opts.dictionary - lowercase real words
   * @param {number} opts.durationMs - session length
   * @param {number} opts.keysPerSecond - typing speed
   * @param {object} opts.on - callbacks: key(button, char), word(word), tick(remainingMs), end(stats)
   */
  constructor({ keyPool, dictionary, durationMs, keysPerSecond, on }) {
    this.keyPool = keyPool;
    this.dictionary = dictionary;
    this.durationMs = durationMs;
    this.intervalMs = 1000 / keysPerSecond;
    this.on = on;

    this.keysPerSecond = keysPerSecond;
    this.capsOn = false;
    this.tokenBuffer = "";
    this.stats = { keystrokes: 0, wordsFound: 0, longestWord: "" };
    this._timer = null;
  }

  start() {
    const now = performance.now();
    this._endTime = now + this.durationMs;
    this._lastTime = now;
    this._keyDebt = 1; // type the first key right away
    // Timers can't fire faster than ~4ms, so high speeds press several keys per
    // tick instead: each tick converts elapsed time into "owed" keystrokes.
    this._timer = setInterval(() => this._tick(), Math.max(this.intervalMs, 16));
    this._tick();
  }

  stop() {
    if (!this._timer) return;
    clearInterval(this._timer);
    this._timer = null;
    this._flushToken();
    this.on.end?.(this.stats);
  }

  _tick() {
    const now = performance.now();
    const remaining = this._endTime - now;
    if (remaining <= 0) {
      this.on.tick?.(0);
      this.stop();
      return;
    }

    this._keyDebt += ((now - this._lastTime) / 1000) * this.keysPerSecond;
    this._lastTime = now;
    // If the tab was backgrounded, catch up by at most one second's worth.
    this._keyDebt = Math.min(this._keyDebt, this.keysPerSecond);

    for (let n = Math.floor(this._keyDebt); n > 0; n--) this._pressRandomKey();
    this._keyDebt -= Math.floor(this._keyDebt);
    this.on.tick?.(remaining);
  }

  _pressRandomKey() {
    const button = this.keyPool[(Math.random() * this.keyPool.length) | 0];
    this.stats.keystrokes++;

    if (button === "{lock}") {
      this.capsOn = !this.capsOn;
      this.on.key?.(button, null, this.capsOn);
      return;
    }

    let char = button === "{space}" ? " " : button;
    // Caps lock only affects letters — exactly like a real typewriter-adjacent keyboard.
    if (this.capsOn && LETTER_RE.test(char)) char = char.toUpperCase();

    this._consume(char);
    this.on.key?.(button, char, this.capsOn);
  }

  // Accumulate letters into a token; any non-letter ends the token -> dictionary check.
  _consume(char) {
    if (LETTER_RE.test(char)) {
      this.tokenBuffer += char;
      return;
    }
    this._flushToken();
  }

  _flushToken() {
    const token = this.tokenBuffer;
    this.tokenBuffer = "";
    if (token && isRealWord(this.dictionary, token)) {
      this.stats.wordsFound++;
      if (token.length > this.stats.longestWord.length) this.stats.longestWord = token;
      this.on.word?.(token);
    }
  }
}
