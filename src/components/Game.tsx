import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../store';
import type { Session, Settings, Word } from '../types';
import { buildPool, pickWord } from '../lib/srs';
import { randomOf, uid } from '../lib/id';
import { speak } from '../lib/speech';
import { Card, type CardInst, type Outcome } from './Card';
import { LessonPlan } from './LessonPlan';
import { RoundSummary, type ReviewItem } from './RoundSummary';
import { Sidebar, type LiveView } from './Sidebar';

type Status = 'idle' | 'playing' | 'done';

const SLOTS = 6;
/** How long a resolved card stays visible (stamp / correction) before leaving. */
const LINGER: Record<Outcome, number> = { hit: 700, ignored: 350, missed: 550, mistake: 1500 };
const BASE_LIFE: Record<Settings['speed'], number> = { relaxed: 8500, normal: 6500, fast: 5000 };
const ENDLESS_LIVES = 3;
/** heat 0..12 drives difficulty: more cards at once and shorter timers. */
const MAX_HEAT = 12;

interface Live {
  score: number;
  combo: number;
  bestCombo: number;
  judged: number;
  correct: number;
  mistakes: number;
  rtSum: number;
  rtCount: number;
  heat: number;
  lives: number | null;
  startedAt: number;
  endsAt: number | null;
}

function freshLive(settings: Settings, now: number): Live {
  return {
    score: 0,
    combo: 0,
    bestCombo: 0,
    judged: 0,
    correct: 0,
    mistakes: 0,
    rtSum: 0,
    rtCount: 0,
    heat: 0,
    lives: settings.roundLength === 0 ? ENDLESS_LIVES : null,
    startedAt: now,
    endsAt: settings.roundLength === 0 ? null : now + settings.roundLength * 1000,
  };
}

const lower = (s: string) => s.toLowerCase();

/** A believable wrong meaning: preferably from a word with the same tag. */
function distractor(word: Word, all: Word[]): string | null {
  const own = new Set(word.meanings.map(lower));
  const others = all.filter((w) => w.id !== word.id && w.hanzi !== word.hanzi && !w.meanings.some((m) => own.has(lower(m))));
  if (!others.length) return null;
  const sameTag = others.filter((w) => w.tags.some((t) => word.tags.includes(t)));
  const source = sameTag.length && Math.random() < 0.7 ? sameTag : others;
  return randomOf(randomOf(source).meanings);
}

export function GamePage() {
  const { words, settings, recordJudgement, addSession } = useStore();
  const [status, setStatus] = useState<Status>('idle');
  const [, setFrame] = useState(0);
  const [lastSession, setLastSession] = useState<Session | null>(null);

  const cardsRef = useRef<CardInst[]>([]);
  const liveRef = useRef<Live>(freshLive(settings, 0));
  const reviewRef = useRef<ReviewItem[]>([]);
  const nextSpawnRef = useRef(0);
  const poolIdsRef = useRef<Set<string>>(new Set());
  const roundSettingsRef = useRef(settings);
  const wordsRef = useRef(words);
  wordsRef.current = words;

  const pool = useMemo(() => buildPool(words, settings), [words, settings]);
  const wordById = useMemo(() => new Map(words.map((w) => [w.id, w])), [words]);
  const rerender = () => setFrame((f) => f + 1);

  const isTarget = (c: CardInst) => (roundSettingsRef.current.mode === 'catch-correct' ? c.isCorrect : !c.isCorrect);

  const resolve = useCallback(
    (card: CardInst, outcome: Outcome, now: number) => {
      const L = liveRef.current;
      const correct = outcome === 'hit' || outcome === 'ignored';
      const rt = outcome === 'hit' ? now - card.spawnAt : null;
      card.outcome = outcome;
      card.resolvedAt = now;
      L.judged++;
      if (correct) {
        L.correct++;
        L.combo++;
        L.bestCombo = Math.max(L.bestCombo, L.combo);
        L.heat = Math.min(MAX_HEAT, L.heat + 1);
        const points = 10 + Math.min(L.combo, 10) * 2 + (rt != null && rt < 1500 ? 5 : 0);
        L.score += points;
        card.points = points;
        if (rt != null) {
          L.rtSum += rt;
          L.rtCount++;
        }
      } else {
        L.mistakes++;
        L.combo = 0;
        L.heat = Math.max(0, L.heat - 3);
        if (L.lives != null) L.lives--;
        reviewRef.current.push({ wordId: card.wordId, shown: card.shown, isCorrect: card.isCorrect, outcome });
      }
      recordJudgement(card.wordId, correct, rt);
      if (roundSettingsRef.current.speak && (outcome === 'hit' || outcome === 'mistake')) {
        const w = wordsRef.current.find((x) => x.id === card.wordId);
        if (w) speak(w.hanzi);
      }
    },
    [recordJudgement],
  );

  const spawn = (now: number) => {
    const L = liveRef.current;
    const cards = cardsRef.current;
    const active = cards.filter((c) => !c.outcome).length;
    const maxCards = Math.min(SLOTS, 3 + Math.floor(L.heat / 4));
    const used = new Set(cards.map((c) => c.slot));
    const free = Array.from({ length: SLOTS }, (_, i) => i).filter((i) => !used.has(i));
    if (active >= maxCards || !free.length) return;

    const allWords = wordsRef.current;
    const poolWords = allWords.filter((w) => poolIdsRef.current.has(w.id));
    const word = pickWord(poolWords, new Set(cards.map((c) => c.wordId)), now);
    if (!word) return;

    let isCorrect = Math.random() < 0.5;
    let shown = isCorrect ? randomOf(word.meanings) : distractor(word, allWords);
    if (shown == null) {
      isCorrect = true;
      shown = randomOf(word.meanings);
    }
    cards.push({
      key: uid(),
      slot: randomOf(free),
      wordId: word.id,
      shown,
      isCorrect,
      spawnAt: now,
      life: Math.max(3000, BASE_LIFE[roundSettingsRef.current.speed] - L.heat * 220),
      tilt: (Math.random() - 0.5) * 5,
    });
    // Fill the board quickly at the start, then pace out.
    nextSpawnRef.current = now + (active < 2 ? 250 : 550 + Math.random() * 700);
  };

  const finish = useCallback(() => {
    const L = liveRef.current;
    const now = Date.now();
    cardsRef.current = [];
    const session: Session = {
      id: uid(),
      endedAt: now,
      durationMs: now - L.startedAt,
      mode: roundSettingsRef.current.mode,
      cards: L.judged,
      correct: L.correct,
      mistakes: L.mistakes,
      score: L.score,
      bestCombo: L.bestCombo,
      avgRt: L.rtCount ? L.rtSum / L.rtCount : null,
    };
    if (L.judged > 0) addSession(session);
    setLastSession(session);
    setStatus('done');
  }, [addSession]);

  const start = useCallback(() => {
    const p = buildPool(wordsRef.current, settings);
    if (p.length < 4) return;
    const now = Date.now();
    roundSettingsRef.current = settings;
    poolIdsRef.current = new Set(p.map((w) => w.id));
    cardsRef.current = [];
    reviewRef.current = [];
    liveRef.current = freshLive(settings, now);
    nextSpawnRef.current = now + 300;
    setStatus('playing');
  }, [settings]);

  const pick = (key: string) => {
    const card = cardsRef.current.find((c) => c.key === key && !c.outcome);
    if (!card) return;
    resolve(card, isTarget(card) ? 'hit' : 'mistake', Date.now());
    rerender();
  };

  // Game loop
  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => {
      const now = Date.now();
      for (const c of cardsRef.current) {
        if (!c.outcome && now >= c.spawnAt + c.life) resolve(c, isTarget(c) ? 'missed' : 'ignored', now);
      }
      cardsRef.current = cardsRef.current.filter((c) => !c.outcome || now < (c.resolvedAt ?? 0) + LINGER[c.outcome]);
      if (now >= nextSpawnRef.current) spawn(now);
      const L = liveRef.current;
      if ((L.endsAt != null && now >= L.endsAt) || (L.lives != null && L.lives <= 0)) finish();
      else rerender();
    }, 100);
    // A hidden tab would let every card expire at once, so end the round instead.
    const onHide = () => document.hidden && finish();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onHide);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Keyboard: 1–6 pick a card, Space starts, Esc ends the round
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select')) return;
      if (status === 'playing') {
        const n = Number(e.key);
        if (n >= 1 && n <= SLOTS) {
          const card = cardsRef.current.find((c) => c.slot === n - 1 && !c.outcome);
          if (card) pick(card.key);
        } else if (e.key === 'Escape') finish();
      } else if (e.key === ' ' && !t.closest('button')) {
        e.preventDefault();
        start();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const L = liveRef.current;
  const now = Date.now();
  const live: LiveView | undefined =
    status === 'idle'
      ? undefined
      : {
          status,
          score: L.score,
          combo: L.combo,
          accuracy: L.judged ? L.correct / L.judged : null,
          avgRt: L.rtCount ? L.rtSum / L.rtCount : null,
          timeLeft: L.endsAt != null ? Math.max(0, L.endsAt - now) : null,
          lives: L.lives,
          cards: L.judged,
        };
  const catchCorrect = roundSettingsRef.current.mode === 'catch-correct';
  const timePct = L.endsAt != null ? Math.max(0, (L.endsAt - now) / (L.endsAt - L.startedAt)) : null;

  return (
    <div className="layout">
      <section className="stage">
        {status === 'idle' && <LessonPlan poolSize={pool.length} onStart={start} />}

        {status === 'playing' && (
          <>
            <div className="round-bar">
              <span className={`mode-pill ${catchCorrect ? 'good' : 'bad'}`}>
                {catchCorrect ? 'Click the CORRECT pairs' : 'Click the WRONG pairs'}
              </span>
              <AnimatePresence mode="popLayout">
                {L.combo >= 3 && (
                  <motion.span
                    key={L.combo}
                    className="combo highlight"
                    initial={{ scale: 1.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    ×{L.combo} combo
                  </motion.span>
                )}
              </AnimatePresence>
              <button type="button" className="btn ghost small" onClick={finish}>
                End round <kbd>Esc</kbd>
              </button>
            </div>
            {timePct != null && (
              <div className="round-time">
                <div style={{ width: `${timePct * 100}%` }} />
              </div>
            )}
            <div className="board">
              {Array.from({ length: SLOTS }, (_, i) => {
                const card = cardsRef.current.find((c) => c.slot === i);
                const word = card && wordById.get(card.wordId);
                return (
                  <div className="slot" key={i}>
                    <AnimatePresence>
                      {card && word && (
                        <Card key={card.key} card={card} word={word} showPinyin={roundSettingsRef.current.showPinyin} onPick={pick} />
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {status === 'done' && lastSession && (
          <RoundSummary
            session={lastSession}
            review={reviewRef.current}
            wordById={wordById}
            onAgain={start}
            onSettings={() => setStatus('idle')}
          />
        )}
      </section>
      <Sidebar live={live} />
    </div>
  );
}
