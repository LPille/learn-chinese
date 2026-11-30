import type { Settings, Word, WordStats } from '../types';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
/** How long a word rests after being answered, per Leitner box. */
const INTERVALS = [0, 10 * MIN, HOUR, DAY, 3 * DAY, 7 * DAY];
export const MAX_BOX = INTERVALS.length - 1;
/** Clicks faster than this count as "known fast". */
export const FAST_MS = 2500;

export type Level = 'new' | 'learning' | 'familiar' | 'mastered';
export const LEVELS: Level[] = ['new', 'learning', 'familiar', 'mastered'];

export function newStats(): WordStats {
  return { seen: 0, correct: 0, wrong: 0, rtSum: 0, rtCount: 0, box: 0, dueAt: 0, lastSeen: 0 };
}

/**
 * Update a word after one judgement.
 * rt is only given when the player clicked the card (a "hit"), so we know how fast they were.
 */
export function applyResult(stats: WordStats, correct: boolean, rt: number | null, now: number): WordStats {
  const s: WordStats = { ...stats, seen: stats.seen + 1, lastSeen: now };
  if (correct) {
    s.correct += 1;
    if (rt != null && rt <= FAST_MS) s.box = Math.min(MAX_BOX, s.box + 1);
    else s.box = Math.max(1, s.box); // right but slow (or passive): no promotion
  } else {
    s.wrong += 1;
    s.box = Math.max(0, s.box - 2);
  }
  if (rt != null) {
    s.rtSum += rt;
    s.rtCount += 1;
  }
  s.dueAt = now + INTERVALS[s.box];
  return s;
}

export function avgRt(s: WordStats): number | null {
  return s.rtCount ? s.rtSum / s.rtCount : null;
}

export function accuracy(s: WordStats): number | null {
  return s.seen ? s.correct / s.seen : null;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** 0–100: mix of Leitner box, accuracy and speed. */
export function mastery(s: WordStats): number {
  if (!s.seen) return 0;
  const acc = s.correct / s.seen;
  const avg = avgRt(s);
  const speed = avg == null ? 0.4 : clamp((4500 - avg) / 3000, 0, 1);
  return Math.round(clamp((s.box / MAX_BOX) * 60 + acc * 25 + speed * 15, 0, 100));
}

export function level(s: WordStats): Level {
  if (!s.seen) return 'new';
  const m = mastery(s);
  if (m >= 75 && s.box >= 4) return 'mastered';
  if (m >= 45) return 'familiar';
  return 'learning';
}

/** Higher = harder for this player (often wrong and/or slow). */
export function difficulty(s: WordStats): number {
  const wrongRate = (s.wrong + 1) / (s.seen + 2);
  const avg = avgRt(s) ?? 3000;
  return wrongRate * 2 + avg / 3000;
}

/** Weighted random pick: weak, due and new words come up more often; just-seen words less. */
export function pickWord(pool: Word[], exclude: Set<string>, now: number): Word | null {
  const candidates = pool.filter((w) => !exclude.has(w.id));
  if (!candidates.length) return null;
  const weights = candidates.map((w) => {
    const s = w.stats;
    let weight = 1 + (100 - mastery(s)) / 25;
    if (s.seen && s.dueAt <= now) weight += 2;
    if (!s.seen) weight += 1.5;
    if (now - s.lastSeen < 20_000) weight *= 0.3;
    return weight;
  });
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}

/** The words a round draws from, based on the lesson settings. */
export function buildPool(words: Word[], settings: Pick<Settings, 'focusTag' | 'hardOnly'>): Word[] {
  let pool = settings.focusTag ? words.filter((w) => w.tags.includes(settings.focusTag!)) : words;
  if (settings.hardOnly) {
    pool = pool
      .filter((w) => w.stats.seen > 0 && level(w.stats) !== 'mastered')
      .sort((a, b) => difficulty(b.stats) - difficulty(a.stats))
      .slice(0, 30);
  }
  return pool;
}
