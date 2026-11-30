import { motion } from 'framer-motion';
import { useStore } from '../store';
import { avgRt, accuracy, LEVELS } from '../lib/srs';
import { cardsToday, complexWords, fastWords, fmtMs, fmtPct, levelCounts, streakDays } from '../lib/stats';

export interface LiveView {
  status: 'playing' | 'done';
  score: number;
  combo: number;
  accuracy: number | null;
  avgRt: number | null;
  timeLeft: number | null;
  lives: number | null;
  cards: number;
}

const LEVEL_LABEL = { new: 'New', learning: 'Learning', familiar: 'Familiar', mastered: 'Mastered' } as const;

export function Sidebar({ live }: { live?: LiveView }) {
  const { words, sessions, settings } = useStore();
  const today = cardsToday(sessions);
  const goalPct = Math.min(1, today / settings.dailyGoal);
  const streak = streakDays(sessions);
  const counts = levelCounts(words);
  const fast = fastWords(words);
  const fastIds = new Set(fast.map((w) => w.id));
  const complex = complexWords(words).filter((w) => !fastIds.has(w.id));

  return (
    <aside className="chalkboard">
      {live && (
        <section className="live">
          <h4>{live.status === 'playing' ? 'This round' : 'Last round'}</h4>
          <motion.div key={live.score} className="score" initial={{ scale: 1.15 }} animate={{ scale: 1 }}>
            {live.score}
          </motion.div>
          <div className="live-grid">
            <div><b>×{live.combo}</b><span>combo</span></div>
            <div><b>{fmtPct(live.accuracy)}</b><span>accuracy</span></div>
            <div><b>{fmtMs(live.avgRt)}</b><span>avg click</span></div>
            {live.status === 'done' ? (
              <div><b>{live.cards}</b><span>cards</span></div>
            ) : live.lives != null ? (
              <div><b>{'♥'.repeat(Math.max(0, live.lives)) || '–'}</b><span>lives</span></div>
            ) : (
              <div><b>{live.timeLeft != null ? `${Math.ceil(live.timeLeft / 1000)}s` : '–'}</b><span>time left</span></div>
            )}
          </div>
        </section>
      )}

      <section>
        <h4>Today</h4>
        <div className="goal">
          <div className="goal-bar">
            <motion.div className="goal-fill" animate={{ width: `${goalPct * 100}%` }} />
          </div>
          <span>
            {today} / {settings.dailyGoal} cards
          </span>
        </div>
        <p className="chalk-note">
          {streak > 0 ? `🔥 ${streak}-day streak` : 'Play a round to start a streak'}
          {goalPct >= 1 && ' · goal reached ★'}
        </p>
      </section>

      <section>
        <h4>Your deck · {words.length} words</h4>
        <div className="mastery-bar" aria-label="Words per level">
          {LEVELS.map((l) =>
            counts[l] ? <div key={l} className={`lv-${l}`} style={{ flexGrow: counts[l] }} title={`${LEVEL_LABEL[l]}: ${counts[l]}`} /> : null,
          )}
        </div>
        <ul className="legend">
          {LEVELS.map((l) => (
            <li key={l}>
              <i className={`lv-${l}`} />
              {LEVEL_LABEL[l]} <b>{counts[l]}</b>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h4>Quick on these ⚡</h4>
        {fast.length ? (
          <ul className="wordlist">
            {fast.map((w) => (
              <li key={w.id}>
                <span className="zh">{w.hanzi}</span>
                <span className="en">{w.meanings[0]}</span>
                <span className="num">{fmtMs(avgRt(w.stats))}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="chalk-note">Words you click fast and right will show up here.</p>
        )}
      </section>

      <section>
        <h4>Needs practice ✎</h4>
        {complex.length ? (
          <ul className="wordlist">
            {complex.map((w) => (
              <li key={w.id}>
                <span className="zh">{w.hanzi}</span>
                <span className="en">{w.meanings[0]}</span>
                <span className="num">{fmtPct(accuracy(w.stats))}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="chalk-note">Slow or tricky words land here — and come back more often.</p>
        )}
      </section>
    </aside>
  );
}
