// Dictionary loading + word lookup. Lists come from hermitdave/FrequencyWords
// ("word frequency" per line); we only need the words, stored in a Set for O(1) lookup.

import { dictionaryUrl, MIN_WORD_LENGTH } from "./config.js";

const cache = new Map(); // lang -> Set<string>

export async function loadDictionary(lang) {
  if (cache.has(lang)) return cache.get(lang);

  const res = await fetch(dictionaryUrl(lang));
  if (!res.ok) throw new Error(`Dictionary download failed (${res.status})`);
  const text = await res.text();

  const words = new Set();
  for (const line of text.split("\n")) {
    const word = line.slice(0, line.indexOf(" "));
    if (word.length >= MIN_WORD_LENGTH) words.add(word);
  }
  cache.set(lang, words);
  return words;
}

export function isRealWord(dictionary, token) {
  return token.length >= MIN_WORD_LENGTH && dictionary.has(token.toLowerCase());
}
