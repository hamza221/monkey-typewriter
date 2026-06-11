# 🐒 Monkey Typewriter

Infinite monkeys, one keyboard. A cute little simulation of a monkey hammering away
at a typewriter — every keystroke is a uniformly random visible key (no shift combos,
but caps lock works and persists until pressed again). Real words it accidentally
types are detected against a 50k-word dictionary and celebrated with a banana. 🍌

## Features

- **Setup screen**: choose keyboard layout, dictionary language, session length (minutes), and typing speed — with a live keyboard preview.
- **Live session**: keys light up as the monkey presses them, caps lock state is shown, an animated monkey types away.
- **Split view**: raw live text feed on the left, dictionary-matched real words on the right.
- **Banana pop** 🍌 every time a real word is typed, plus stats (keystrokes, words found, longest word).

## Running locally

ES modules require HTTP — opening `index.html` via `file://` won't work (CORS).

```sh
cd monkey-typewriter
python3 -m http.server 8642
# open http://localhost:8642
```

## Deploying to GitHub Pages

The site is fully static (no build step):

1. Push this folder to a GitHub repository.
2. Repo **Settings → Pages → Source**: select your branch (and `/` root, or `/monkey-typewriter` if it's a subfolder).
3. Done — everything loads from relative paths and CDNs.

## Architecture

| File | Responsibility |
| --- | --- |
| `js/config.js` | Layouts, languages, tuning constants |
| `js/dictionary.js` | Dictionary fetch + cache + word lookup (Set, O(1)) |
| `js/simulator.js` | Monkey brain: uniform key pool, caps lock state, timer, word tokenizer |
| `js/ui.js` | DOM: keyboards, batched live feed, word chips, bananas, stats |
| `js/app.js` | Wiring: setup form → session lifecycle |

### Libraries (all via CDN, nothing reinvented)

- [simple-keyboard](https://github.com/hodgef/simple-keyboard) + [simple-keyboard-layouts](https://github.com/hodgef/simple-keyboard-layouts) — keyboard rendering & international layouts
- [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords) — 50k-word frequency lists per language (~650 KB each, fetched once and cached in memory)

### Performance notes

- Live feed writes are batched per animation frame into a single text node, capped at 15k chars in the DOM.
- Word chips capped at 500 rendered; counters keep counting.
- Banana animations are pure CSS, elements self-remove on `animationend`, capped at 12 concurrent.
