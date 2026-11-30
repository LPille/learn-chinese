import type { NewWord, Word } from '../types';

const HEADER = ['hanzi', 'pinyin', 'meanings', 'tags', 'example'];

function esc(v: string): string {
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function toCsv(words: Word[]): string {
  const rows = words.map((w) =>
    [w.hanzi, w.pinyin, w.meanings.join('; '), w.tags.join('; '), w.example ?? ''].map(esc).join(','),
  );
  return [HEADER.join(','), ...rows].join('\n');
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

export const splitList = (v: string | undefined) =>
  (v ?? '')
    .split(/[;|,]/)
    .map((s) => s.trim())
    .filter(Boolean);

/** Columns: hanzi, pinyin, meanings (separated by ;), tags (separated by ;), example. */
export function csvToWords(text: string): { words: NewWord[]; skipped: number } {
  const rows = parseCsv(text);
  if (rows[0]?.[0]?.trim().toLowerCase() === 'hanzi') rows.shift();
  const words: NewWord[] = [];
  let skipped = 0;
  for (const r of rows) {
    const hanzi = r[0]?.trim();
    const meanings = (r[2] ?? '').split(/[;|]/).map((s) => s.trim()).filter(Boolean);
    if (!hanzi || !meanings.length) {
      skipped++;
      continue;
    }
    words.push({ hanzi, pinyin: r[1]?.trim() ?? '', meanings, tags: splitList(r[3]), example: r[4]?.trim() || undefined });
  }
  return { words, skipped };
}

export function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
