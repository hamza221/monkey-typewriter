// Central configuration: layouts, languages, tuning knobs.

// Keyboard layouts offered in the UI. Names must match simple-keyboard-layouts keys.
export const LAYOUTS = [
  { id: "english", label: "QWERTY (English)" },
  { id: "french", label: "AZERTY (French)" },
  { id: "german", label: "QWERTZ (German)" },
  { id: "spanish", label: "QWERTY (Spanish)" },
  { id: "italian", label: "QWERTY (Italian)" },
  { id: "russian", label: "ЙЦУКЕН (Russian)" },
];

// Dictionary languages -> hermitdave/FrequencyWords 50k lists (word + frequency per line).
const DICT_BASE = "https://cdn.jsdelivr.net/gh/hermitdave/FrequencyWords/content/2018";
export const LANGUAGES = [
  { id: "en", label: "English" },
  { id: "fr", label: "French" },
  { id: "de", label: "German" },
  { id: "es", label: "Spanish" },
  { id: "it", label: "Italian" },
  { id: "ru", label: "Russian" },
];
export const dictionaryUrl = (lang) => `${DICT_BASE}/${lang}/${lang}_50k.txt`;

// Minimum length for a token to count as a "real word" (avoids endless 1-letter hits).
export const MIN_WORD_LENGTH = 3;

// Cap on characters kept in the live feed DOM so long sessions stay smooth.
export const FEED_MAX_CHARS = 15000;

// Cap on rendered word chips; counters keep counting beyond it.
export const WORD_LIST_MAX = 500;

// How long a key stays visually "pressed" (ms).
export const KEY_FLASH_MS = 180;

// Above this speed we suggest turning the key-press animation off.
export const ANIMATION_MAX_KPS = 50;

// Above this speed we warn that the simulation may strain the system.
export const PERF_WARN_KPS = 100;
