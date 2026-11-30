import { useState } from 'react';
import { motion } from 'framer-motion';
import { PACKS } from '../data/packs';
import { useStore } from '../store';
import type { Pack } from '../types';
import { Pinyin } from './Pinyin';

export function PackBrowser({ onAdded }: { onAdded(msg: string): void }) {
  const { hasHanzi, addWords } = useStore();
  const [open, setOpen] = useState<Pack | null>(null);
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set());

  const add = (pack: Pack, only?: (h: string) => boolean) => {
    const items = pack.words.filter((w) => !hasHanzi(w.hanzi) && (!only || only(w.hanzi))).map((w) => ({ ...w, tags: [pack.tag] }));
    const n = addWords(items);
    onAdded(n ? `Added ${n} word${n > 1 ? 's' : ''} from “${pack.title}”` : 'Nothing new to add');
  };

  if (open) {
    const fresh = open.words.filter((w) => !hasHanzi(w.hanzi));
    const selected = fresh.filter((w) => !unchecked.has(w.hanzi));
    const toggle = (h: string) =>
      setUnchecked((s) => {
        const n = new Set(s);
        if (n.has(h)) n.delete(h);
        else n.add(h);
        return n;
      });
    return (
      <div className="pack-detail">
        <button type="button" className="btn ghost small" onClick={() => setOpen(null)}>
          ← All packs
        </button>
        <h3>
          {open.title} <span className="level-chip">{open.level}</span>
        </h3>
        <p className="muted">{open.description}</p>
        <ul className="pack-words">
          {open.words.map((w) => {
            const owned = hasHanzi(w.hanzi);
            return (
              <li key={w.hanzi} className={owned ? 'owned' : ''}>
                <label>
                  <input type="checkbox" disabled={owned} checked={!owned && !unchecked.has(w.hanzi)} onChange={() => toggle(w.hanzi)} />
                  <span className="hanzi-sm">{w.hanzi}</span>
                  <Pinyin text={w.pinyin} />
                  <span>{w.meanings.join(', ')}</span>
                  {owned && <span className="muted small">in deck</span>}
                </label>
              </li>
            );
          })}
        </ul>
        <div className="start-row">
          <button type="button" className="btn primary" disabled={!selected.length} onClick={() => add(open, (h) => !unchecked.has(h))}>
            Add selected ({selected.length})
          </button>
          <button type="button" className="btn" disabled={!fresh.length} onClick={() => add(open)}>
            Add all new ({fresh.length})
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="packs">
      {PACKS.map((p, i) => {
        const owned = p.words.filter((w) => hasHanzi(w.hanzi)).length;
        const done = owned === p.words.length;
        return (
          <motion.div
            key={p.id}
            className="pack"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            style={{ rotate: i % 2 ? 0.6 : -0.6 }}
          >
            <div className="pack-top">
              <span className="level-chip">{p.level}</span>
              <span className="muted small">
                {owned}/{p.words.length} in deck
              </span>
            </div>
            <h4>{p.title}</h4>
            <p className="pack-sample">{p.words.slice(0, 5).map((w) => w.hanzi).join(' · ')}</p>
            <p className="muted small">{p.description}</p>
            <div className="pack-actions">
              <button type="button" className="btn small" onClick={() => { setUnchecked(new Set()); setOpen(p); }}>
                Preview
              </button>
              <button type="button" className="btn primary small" disabled={done} onClick={() => add(p)}>
                {done ? 'Added ✔' : 'Add these'}
              </button>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
