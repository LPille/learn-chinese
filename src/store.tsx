import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { NewWord, Session, Settings, Word } from './types';
import { applyResult, newStats } from './lib/srs';
import { uid } from './lib/id';
import { PACKS, STARTER_PACK_ID } from './data/packs';

const KEY = 'snapcards.v1';

export const DEFAULT_SETTINGS: Settings = {
  showPinyin: true,
  roundLength: 60,
  speed: 'normal',
  speak: false,
  dailyGoal: 50,
  focusTag: null,
  hardOnly: false,
};

interface Persisted {
  words: Word[];
  settings: Settings;
  sessions: Session[];
}

const normalize = (s: string) => s.trim();

function makeWord(w: NewWord): Word {
  return {
    id: uid(),
    hanzi: normalize(w.hanzi),
    pinyin: w.pinyin.trim(),
    meanings: w.meanings.map((m) => m.trim()).filter(Boolean),
    tags: [...new Set(w.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))],
    example: w.example?.trim() || undefined,
    createdAt: Date.now(),
    stats: newStats(),
  };
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Persisted>;
      // Drop the old "mode" field (removed game mode) from earlier saves.
      const { mode: _oldMode, ...savedSettings } = (p.settings ?? {}) as Partial<Settings> & { mode?: unknown };
      return {
        words: Array.isArray(p.words) ? p.words : [],
        settings: { ...DEFAULT_SETTINGS, ...savedSettings },
        sessions: Array.isArray(p.sessions) ? p.sessions.map(({ mode: _m, ...s }: Session & { mode?: unknown }) => s) : [],
      };
    }
  } catch {
    // storage blocked or corrupt — start fresh
  }
  const starter = PACKS.find((p) => p.id === STARTER_PACK_ID)!;
  return {
    words: starter.words.map((w) => makeWord({ ...w, tags: [starter.tag] })),
    settings: DEFAULT_SETTINGS,
    sessions: [],
  };
}

interface Store extends Persisted {
  /** Adds words, skipping any whose characters already exist. Returns how many were added. */
  addWords(items: NewWord[]): number;
  /** Restores a JSON backup (keeps progress); skips duplicates. */
  importBackup(items: Word[]): number;
  updateWord(id: string, patch: NewWord): void;
  deleteWord(id: string): void;
  resetProgress(id?: string): void;
  recordJudgement(wordId: string, correct: boolean, rt: number | null): void;
  addSession(s: Session): void;
  setSettings(patch: Partial<Settings>): void;
  hasHanzi(hanzi: string): boolean;
  allTags: string[];
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(load);
  // Latest state, so add/import can report how many words they actually added.
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // ignore quota / private mode
    }
  }, [state]);

  const addWords = useCallback((items: NewWord[]) => {
    const existing = new Set(stateRef.current.words.map((w) => w.hanzi));
    const fresh: Word[] = [];
    for (const item of items) {
      const h = normalize(item.hanzi);
      if (!h || existing.has(h) || !item.meanings.length) continue;
      existing.add(h);
      fresh.push(makeWord(item));
    }
    if (fresh.length) {
      stateRef.current = { ...stateRef.current, words: [...stateRef.current.words, ...fresh] };
      setState((s) => ({ ...s, words: [...s.words, ...fresh] }));
    }
    return fresh.length;
  }, []);

  const importBackup = useCallback((items: Word[]) => {
    const existing = new Set(stateRef.current.words.map((w) => w.hanzi));
    const fresh: Word[] = [];
    for (const w of items) {
      if (!w || typeof w.hanzi !== 'string' || !Array.isArray(w.meanings) || existing.has(w.hanzi.trim())) continue;
      existing.add(w.hanzi.trim());
      fresh.push({
        ...makeWord({ hanzi: w.hanzi, pinyin: w.pinyin ?? '', meanings: w.meanings, tags: w.tags ?? [], example: w.example }),
        stats: { ...newStats(), ...w.stats },
      });
    }
    if (fresh.length) {
      stateRef.current = { ...stateRef.current, words: [...stateRef.current.words, ...fresh] };
      setState((s) => ({ ...s, words: [...s.words, ...fresh] }));
    }
    return fresh.length;
  }, []);

  const updateWord = useCallback((id: string, patch: NewWord) => {
    setState((s) => ({
      ...s,
      words: s.words.map((w) => (w.id === id ? { ...makeWord(patch), id, createdAt: w.createdAt, stats: w.stats } : w)),
    }));
  }, []);

  const deleteWord = useCallback((id: string) => {
    setState((s) => ({ ...s, words: s.words.filter((w) => w.id !== id) }));
  }, []);

  const resetProgress = useCallback((id?: string) => {
    setState((s) => ({
      ...s,
      words: s.words.map((w) => (!id || w.id === id ? { ...w, stats: newStats() } : w)),
      sessions: id ? s.sessions : [],
    }));
  }, []);

  const recordJudgement = useCallback((wordId: string, correct: boolean, rt: number | null) => {
    const now = Date.now();
    setState((s) => ({
      ...s,
      words: s.words.map((w) => (w.id === wordId ? { ...w, stats: applyResult(w.stats, correct, rt, now) } : w)),
    }));
  }, []);

  const addSession = useCallback((session: Session) => {
    setState((s) => ({ ...s, sessions: [...s.sessions, session].slice(-500) }));
  }, []);

  const setSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const value = useMemo<Store>(() => {
    const hanziSet = new Set(state.words.map((w) => w.hanzi));
    return {
      ...state,
      addWords,
      importBackup,
      updateWord,
      deleteWord,
      resetProgress,
      recordJudgement,
      addSession,
      setSettings,
      hasHanzi: (h) => hanziSet.has(normalize(h)),
      allTags: [...new Set(state.words.flatMap((w) => w.tags))].sort(),
    };
  }, [state, addWords, importBackup, updateWord, deleteWord, resetProgress, recordJudgement, addSession, setSettings]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
