export type Mode = 'catch-correct' | 'catch-wrong';
export type Speed = 'relaxed' | 'normal' | 'fast';
export type RoundLength = 60 | 90 | 0; // 0 = endless (3 lives)

export interface WordStats {
  seen: number;
  correct: number;
  wrong: number;
  /** Sum / count of reaction times (ms) for cards the player clicked correctly. */
  rtSum: number;
  rtCount: number;
  /** Leitner box 0..5 — higher means known better, shown less often. */
  box: number;
  dueAt: number;
  lastSeen: number;
}

export interface Word {
  id: string;
  hanzi: string;
  pinyin: string;
  meanings: string[];
  tags: string[];
  example?: string;
  createdAt: number;
  stats: WordStats;
}

export interface NewWord {
  hanzi: string;
  pinyin: string;
  meanings: string[];
  tags: string[];
  example?: string;
}

export interface Settings {
  mode: Mode;
  showPinyin: boolean;
  roundLength: RoundLength;
  speed: Speed;
  speak: boolean;
  dailyGoal: number;
  focusTag: string | null;
  hardOnly: boolean;
}

export interface Session {
  id: string;
  endedAt: number;
  durationMs: number;
  mode: Mode;
  cards: number;
  correct: number;
  mistakes: number;
  score: number;
  bestCombo: number;
  avgRt: number | null;
}

export interface Pack {
  id: string;
  title: string;
  level: string;
  description: string;
  tag: string;
  words: Omit<NewWord, 'tags'>[];
}
