import { useRef } from 'react';
import { useStore } from '../store';
import type { Word } from '../types';
import { csvToWords, download, toCsv } from '../lib/csv';

export function ImportExport({ onDone }: { onDone(msg: string): void }) {
  const { words, sessions, addWords, importBackup, resetProgress } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const stamp = new Date().toISOString().slice(0, 10);

  const onFile = async (file: File) => {
    const text = await file.text();
    try {
      if (file.name.toLowerCase().endsWith('.json')) {
        const data = JSON.parse(text);
        const list: Word[] = Array.isArray(data) ? data : data.words;
        if (!Array.isArray(list)) throw new Error('no words');
        const n = importBackup(list);
        onDone(`Imported ${n} word${n === 1 ? '' : 's'} (duplicates skipped)`);
      } else {
        const { words: parsed, skipped } = csvToWords(text);
        const n = addWords(parsed);
        onDone(`Imported ${n} word${n === 1 ? '' : 's'}${skipped ? `, ${skipped} rows skipped` : ''} (duplicates skipped)`);
      }
    } catch {
      onDone('Could not read that file — is it a CSV or a Snap Cards JSON backup?');
    }
  };

  return (
    <div className="io">
      <div className="io-block">
        <h4>Export</h4>
        <p className="muted small">Back up your words or share a list with a friend.</p>
        <div className="row">
          <button type="button" className="btn" onClick={() => download(`snapcards-words-${stamp}.csv`, toCsv(words), 'text/csv')}>
            Words as CSV
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => download(`snapcards-backup-${stamp}.json`, JSON.stringify({ words, sessions }, null, 2), 'application/json')}
          >
            Full backup (JSON, with progress)
          </button>
        </div>
      </div>

      <div className="io-block">
        <h4>Import</h4>
        <p className="muted small">
          CSV columns: <code>hanzi, pinyin, meanings, tags, example</code> — separate several meanings or tags with <code>;</code>.
          A header row is optional. JSON backups keep their progress.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.txt,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onFile(f);
            e.target.value = '';
          }}
        />
        <button type="button" className="btn primary" onClick={() => fileRef.current?.click()}>
          Choose file…
        </button>
      </div>

      <div className="io-block danger">
        <h4>Start over</h4>
        <p className="muted small">Keeps your words but forgets all scores, rounds and streaks.</p>
        <button
          type="button"
          className="btn"
          onClick={() => {
            if (confirm('Reset all progress? Your words stay, your stats are cleared.')) {
              resetProgress();
              onDone('Progress reset');
            }
          }}
        >
          Reset all progress
        </button>
      </div>
    </div>
  );
}
