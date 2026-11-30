import { useMemo, useState } from 'react';
import { useStore } from '../store';
import type { Word } from '../types';
import { accuracy, avgRt, difficulty, level, LEVELS, mastery, type Level } from '../lib/srs';
import { fmtMs, fmtPct } from '../lib/stats';
import { canSpeak, speak } from '../lib/speech';
import { Pinyin } from './Pinyin';
import { WordForm } from './WordForm';

type Sort = 'hardest' | 'newest' | 'mastery' | 'az';

export function WordList() {
  const { words, allTags, updateWord, deleteWord, resetProgress } = useStore();
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const [lv, setLv] = useState<Level | ''>('');
  const [sort, setSort] = useState<Sort>('hardest');
  const [editing, setEditing] = useState<Word | null>(null);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = words.filter(
      (w) =>
        (!needle ||
          w.hanzi.includes(needle) ||
          w.pinyin.toLowerCase().includes(needle) ||
          w.meanings.some((m) => m.toLowerCase().includes(needle))) &&
        (!tag || w.tags.includes(tag)) &&
        (!lv || level(w.stats) === lv),
    );
    const by: Record<Sort, (a: Word, b: Word) => number> = {
      hardest: (a, b) => (b.stats.seen ? difficulty(b.stats) : -1) - (a.stats.seen ? difficulty(a.stats) : -1),
      newest: (a, b) => b.createdAt - a.createdAt,
      mastery: (a, b) => mastery(b.stats) - mastery(a.stats),
      az: (a, b) => a.pinyin.localeCompare(b.pinyin),
    };
    return out.sort(by[sort]);
  }, [words, q, tag, lv, sort]);

  return (
    <div>
      <div className="filters">
        <input type="search" placeholder="Search characters, pinyin or English…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={tag} onChange={(e) => setTag(e.target.value)}>
          <option value="">All tags</option>
          {allTags.map((t) => (
            <option key={t} value={t}>#{t}</option>
          ))}
        </select>
        <select value={lv} onChange={(e) => setLv(e.target.value as Level | '')}>
          <option value="">All levels</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="hardest">Hardest first</option>
          <option value="mastery">Best known first</option>
          <option value="newest">Newest first</option>
          <option value="az">A–Z (pinyin)</option>
        </select>
      </div>

      {editing && (
        <div className="edit-panel">
          <h4>Edit “{editing.hanzi}”</h4>
          <WordForm
            initial={editing}
            onSave={(w) => {
              updateWord(editing.id, w);
              setEditing(null);
            }}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      <p className="muted small">{list.length} of {words.length} words</p>
      <div className="table-wrap">
        <table className="words">
          <thead>
            <tr>
              <th>Word</th>
              <th>Meaning</th>
              <th>Level</th>
              <th className="num">Accuracy</th>
              <th className="num">Avg click</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((w) => {
              const l = level(w.stats);
              return (
                <tr key={w.id}>
                  <td>
                    <span className="hanzi-sm">{w.hanzi}</span>
                    <Pinyin text={w.pinyin} />
                  </td>
                  <td>
                    {w.meanings.join(', ')}
                    {w.tags.length > 0 && <div className="tags">{w.tags.map((t) => <span key={t}>#{t}</span>)}</div>}
                    {w.example && <div className="muted small">{w.example}</div>}
                  </td>
                  <td>
                    <span className={`badge lv-${l}`}>{l}</span>
                    <div className="mini-bar"><div style={{ width: `${mastery(w.stats)}%` }} /></div>
                  </td>
                  <td className="num">{fmtPct(accuracy(w.stats))}</td>
                  <td className="num">{fmtMs(avgRt(w.stats))}</td>
                  <td className="actions">
                    {canSpeak && <button type="button" title="Listen" onClick={() => speak(w.hanzi)}>🔊</button>}
                    <button type="button" title="Edit" onClick={() => setEditing(w)}>✎</button>
                    <button type="button" title="Reset progress" onClick={() => resetProgress(w.id)}>↺</button>
                    <button
                      type="button"
                      title="Delete"
                      onClick={() => confirm(`Delete “${w.hanzi}” from your deck?`) && deleteWord(w.id)}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
