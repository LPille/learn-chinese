import { splitPinyin } from '../lib/pinyin';

export function Pinyin({ text, className = '' }: { text: string; className?: string }) {
  return (
    <span className={`pinyin ${className}`}>
      {splitPinyin(text).map((s, i) =>
        s.tone ? (
          <span key={i} className={`tone-${s.tone}`}>
            {s.text}
          </span>
        ) : (
          s.text
        ),
      )}
    </span>
  );
}
