import type { Session, Word } from '../types';
import { accuracy, avgRt, difficulty, FAST_MS, level, LEVELS, type Level } from './srs';

const dayKey = (t: number) => new Date(t).toDateString();

export function cardsToday(sessions: Session[], now = Date.now()): number {
  const today = dayKey(now);
  return sessions.filter((s) => dayKey(s.endedAt) === today).reduce((n, s) => n + s.cards, 0);
}

/** Consecutive days (ending today or yesterday) with at least one round played. */
export function streakDays(sessions: Session[], now = Date.now()): number {
  const days = new Set(sessions.map((s) => dayKey(s.endedAt)));
  const d = new Date(now);
  if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(d.getTime()))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function levelCounts(words: Word[]): Record<Level, number> {
  const counts = Object.fromEntries(LEVELS.map((l) => [l, 0])) as Record<Level, number>;
  for (const w of words) counts[level(w.stats)]++;
  return counts;
}

/** Words you answer quickly and reliably. */
export function fastWords(words: Word[], n = 5): Word[] {
  return words
    .filter((w) => w.stats.rtCount >= 2 && (accuracy(w.stats) ?? 0) >= 0.7)
    .sort((a, b) => (avgRt(a.stats) ?? 0) - (avgRt(b.stats) ?? 0))
    .slice(0, n);
}

/** Words that are slow or often wrong — these get repeated more. */
export function complexWords(words: Word[], n = 5): Word[] {
  return words
    .filter((w) => w.stats.seen > 0 && (w.stats.wrong > 0 || (avgRt(w.stats) ?? 0) > FAST_MS))
    .sort((a, b) => difficulty(b.stats) - difficulty(a.stats))
    .slice(0, n);
}

export const fmtMs = (ms: number | null) => (ms == null ? '–' : `${(ms / 1000).toFixed(1)}s`);
export const fmtPct = (v: number | null) => (v == null ? '–' : `${Math.round(v * 100)}%`);
