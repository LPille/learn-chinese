# Snap Cards · 词卡

A vocabulary game for learning **Chinese → English**. Cards pop up on the board, each showing a Chinese word with an English translation that is either right or wrong. You judge them before the timer runs out:

| Mode | Click… | Let fade… |
|---|---|---|
| **Catch the correct** | cards with the right translation | cards with a wrong translation |
| **Catch the wrong** | cards with a wrong translation | cards with the right translation |

The app keeps track of how fast and how reliably you know each word. Slow or often-missed words come back more often; words you know fast are shown less.

## Features

- **Game board** with up to 6 cards at once. The game speeds up as your combo grows and slows down after mistakes.
- **Rounds:** 60 s, 90 s or endless with 3 lives. Three paces (relaxed / normal / fast). Keys `1–6` pick cards, `Space` starts, `Esc` ends.
- **Learning engine** (simplified Leitner spaced repetition): every word tracks accuracy, average reaction time, a mastery score and a level (*New → Learning → Familiar → Mastered*).
- **Chalkboard sidebar:** live score, combo, accuracy, reaction time, daily goal, streak, mastery distribution, "Quick on these" and "Needs practice" lists.
- **Review sheet** after each round with a grade and red-ink corrections.
- **Vocabulary manager:** search, filter, sort, edit, reset or delete words.
- **Add words** yourself, or add **starter packs** (HSK 1–3 themes) with one click or after picking words in a preview.
- **Import / export** as CSV or a full JSON backup with progress.
- Tone-coloured pinyin, optional read-aloud using the browser's built-in voice, works on phones.

All data is stored in your browser (`localStorage`); no account or server needed.

## Run it

```bash
npm install
npm run dev
```

Then open the address Vite prints (usually http://localhost:5173).

```bash
npm run build     # type-check + production build into dist/
npm run preview   # serve the production build
```

## Deploy (GitHub Pages)

`.github/workflows/deploy.yml` builds and deploys on every push to `main`. Turn it on once in the repository under **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Project layout

```
src/
  components/   Game board, cards, sidebar, vocabulary screens
  data/packs.ts Starter word packs
  lib/srs.ts    Spaced repetition: mastery, levels, weighted word picking
  lib/pinyin.ts Pinyin syllable splitting for tone colours
  lib/stats.ts  Streaks, daily progress, fast / hard word lists
  lib/csv.ts    CSV import / export
  store.tsx     App state + localStorage persistence
```

## CSV format

```csv
hanzi,pinyin,meanings,tags,example
学习,xuéxí,to study; to learn,school; verbs,我喜欢学习汉语。
```

## Ideas for next steps

- History page with charts (accuracy and reaction time over time, streak calendar)
- Pinyin mode and listening mode
- Achievement stamps on a "report card"
- Accounts + sync across devices
