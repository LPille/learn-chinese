import { motion } from 'framer-motion';
import type { Mode, Session, Word } from '../types';
import { fmtMs, fmtPct } from '../lib/stats';
import { Pinyin } from './Pinyin';
import type { Outcome } from './Card';

export interface ReviewItem {
  wordId: string;
  shown: string;
  isCorrect: boolean;
  outcome: Outcome;
}

function grade(acc: number): string {
  if (acc >= 0.95) return 'A+';
  if (acc >= 0.85) return 'A';
  if (acc >= 0.75) return 'B';
  if (acc >= 0.6) return 'C';
  return 'D';
}

function explain(item: ReviewItem, mode: Mode): string {
  if (item.outcome === 'mistake') return item.isCorrect ? 'You clicked a correct pair' : 'You clicked a wrong pair';
  return mode === 'catch-correct' ? 'You let a correct pair go' : 'You let a wrong pair go';
}

interface Props {
  session: Session;
  review: ReviewItem[];
  wordById: Map<string, Word>;
  onAgain(): void;
  onSettings(): void;
}

export function RoundSummary({ session, review, wordById, onAgain, onSettings }: Props) {
  const acc = session.cards ? session.correct / session.cards : 0;
  const unique = [...new Map(review.map((r) => [r.wordId, r])).values()];

  return (
    <motion.div className="sheet summary" initial={{ opacity: 0, y: 30, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: 0 }}>
      <div className="summary-head">
        <div>
          <h2>Review sheet</h2>
          <p className="muted">{new Date(session.endedAt).toLocaleString()}</p>
        </div>
        <motion.div
          className="grade"
          initial={{ scale: 2.4, opacity: 0, rotate: -30 }}
          animate={{ scale: 1, opacity: 1, rotate: -12 }}
          transition={{ delay: 0.35, type: 'spring', stiffness: 260, damping: 14 }}
        >
          {session.cards ? grade(acc) : '–'}
        </motion.div>
      </div>

      <div className="summary-stats">
        <div><b>{session.score}</b><span>score</span></div>
        <div><b>{fmtPct(session.cards ? acc : null)}</b><span>accuracy</span></div>
        <div><b>{session.cards}</b><span>cards</span></div>
        <div><b>×{session.bestCombo}</b><span>best combo</span></div>
        <div><b>{fmtMs(session.avgRt)}</b><span>avg reaction</span></div>
      </div>

      <h3>Corrections</h3>
      {unique.length === 0 ? (
        <p className="hand big-note">No mistakes — excellent work! ✔</p>
      ) : (
        <ul className="corrections">
          {unique.map((r) => {
            const w = wordById.get(r.wordId);
            if (!w) return null;
            return (
              <li key={r.wordId}>
                <span className="hanzi-sm">{w.hanzi}</span>
                <Pinyin text={w.pinyin} />
                <span className={r.isCorrect ? '' : 'struck-static'}>{r.shown}</span>
                <span className="red-ink">{r.isCorrect ? '✔ correct pair' : `→ ${w.meanings.join(', ')}`}</span>
                <span className="muted small">{explain(r, session.mode)}</span>
              </li>
            );
          })}
        </ul>
      )}

      <div className="start-row">
        <button type="button" className="btn primary" onClick={onAgain}>
          Play again <kbd>Space</kbd>
        </button>
        <button type="button" className="btn" onClick={onSettings}>
          Change lesson
        </button>
      </div>
    </motion.div>
  );
}
