import { motion } from 'framer-motion';
import type { Word } from '../types';
import { Pinyin } from './Pinyin';

export type Outcome = 'hit' | 'mistake' | 'missed' | 'ignored';

export interface CardInst {
  key: string;
  slot: number;
  wordId: string;
  shown: string;
  isCorrect: boolean;
  spawnAt: number;
  life: number;
  tilt: number;
  outcome?: Outcome;
  resolvedAt?: number;
  points?: number;
}

interface Props {
  card: CardInst;
  word: Word;
  showPinyin: boolean;
  onPick(key: string): void;
}

const spring = { type: 'spring', stiffness: 380, damping: 26 } as const;

export function Card({ card, word, showPinyin, onPick }: Props) {
  const o = card.outcome;
  const exit =
    o === 'missed'
      ? { x: 160, rotate: card.tilt + 18, opacity: 0, transition: { duration: 0.45 } }
      : o === 'ignored'
        ? { opacity: 0, scale: 0.94, transition: { duration: 0.3 } }
        : { opacity: 0, y: -18, transition: { duration: 0.3 } };

  return (
    <motion.button
      type="button"
      className={`card${o ? ` is-${o}` : ''}`}
      aria-label={`${word.hanzi} means ${card.shown}`}
      disabled={!!o}
      onClick={() => onPick(card.key)}
      initial={{ opacity: 0, y: -50, rotate: card.tilt - 6, scale: 0.92 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        rotate: card.tilt,
        x: o === 'mistake' ? [0, -9, 9, -6, 6, 0] : 0,
      }}
      exit={exit}
      transition={{ default: spring, x: { duration: 0.4 } }}
      whileHover={o ? undefined : { y: -4, rotate: 0 }}
      whileTap={o ? undefined : { scale: 0.97 }}
    >
      <span className="card-num">{card.slot + 1}</span>
      <span className="hanzi">{word.hanzi}</span>
      {showPinyin && <Pinyin text={word.pinyin} className="card-pinyin" />}
      <span className="card-rule" />
      <span className={`meaning${o === 'mistake' && !card.isCorrect ? ' struck' : ''}`}>{card.shown}</span>
      {o === 'mistake' && (
        <span className="correction">{card.isCorrect ? 'that one was right!' : `→ ${word.meanings.join(', ')}`}</span>
      )}
      {o === 'missed' && <span className="correction soft">missed</span>}
      {!o && <span className="timer" style={{ animationDuration: `${card.life}ms` }} />}
      {(o === 'hit' || o === 'mistake') && <span className={`stamp stamp-${o}`}>{o === 'hit' ? '✔' : '✘'}</span>}
      {o === 'hit' && card.points ? <span className="points">+{card.points}</span> : null}
    </motion.button>
  );
}
