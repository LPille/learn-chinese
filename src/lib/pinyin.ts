const MARKS: [string, number][] = [
  ['āēīōūǖ', 1],
  ['áéíóúǘ', 2],
  ['ǎěǐǒǔǚ', 3],
  ['àèìòùǜ', 4],
];
const TONE_OF = new Map<string, number>();
for (const [chars, tone] of MARKS) for (const c of chars) TONE_OF.set(c, tone);

const V = 'aeiouüvāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ';
const SYLLABLE = new RegExp(
  `(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?[${V}]+(?:ng(?![${V}])|n(?![${V}g])|r(?![${V}]))?[1-5]?`,
  'giu',
);

export interface Syllable {
  text: string;
  tone: number; // 1-4, 5 = neutral, 0 = not a syllable (spaces, punctuation)
}

function toneOf(syl: string): number {
  for (const c of syl.toLowerCase()) {
    const t = TONE_OF.get(c);
    if (t) return t;
  }
  const digit = syl.match(/[1-5]$/);
  return digit ? Number(digit[0]) : 5;
}

/** Split pinyin like "Zhōngguó" into syllables with their tone, for tone colouring. */
export function splitPinyin(text: string): Syllable[] {
  const out: Syllable[] = [];
  let last = 0;
  for (const m of text.matchAll(SYLLABLE)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ text: text.slice(last, i), tone: 0 });
    out.push({ text: m[0], tone: toneOf(m[0]) });
    last = i + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), tone: 0 });
  return out;
}
