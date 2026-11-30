import { useState, type FormEvent } from 'react';
import type { NewWord, Word } from '../types';
import { splitList } from '../lib/csv';
import { useStore } from '../store';
import { Pinyin } from './Pinyin';

interface Props {
  initial?: Word;
  onSave(word: NewWord): void;
  onCancel?(): void;
}

export function WordForm({ initial, onSave, onCancel }: Props) {
  const { hasHanzi } = useStore();
  const [hanzi, setHanzi] = useState(initial?.hanzi ?? '');
  const [pinyin, setPinyin] = useState(initial?.pinyin ?? '');
  const [meanings, setMeanings] = useState(initial?.meanings.join('; ') ?? '');
  const [tags, setTags] = useState(initial?.tags.join(', ') ?? '');
  const [example, setExample] = useState(initial?.example ?? '');

  const duplicate = !initial && hasHanzi(hanzi);
  const meaningList = meanings.split(';').map((m) => m.trim()).filter(Boolean);
  const valid = hanzi.trim() && meaningList.length && !duplicate;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onSave({ hanzi, pinyin, meanings: meaningList, tags: splitList(tags), example });
    if (!initial) {
      setHanzi('');
      setPinyin('');
      setMeanings('');
      setExample('');
    }
  };

  return (
    <form className="word-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="f-hanzi">Characters *</label>
        <input id="f-hanzi" className="zh-input" value={hanzi} onChange={(e) => setHanzi(e.target.value)} placeholder="学习" autoFocus />
        {duplicate && <small className="red-ink">Already in your deck</small>}
      </div>
      <div className="field">
        <label htmlFor="f-pinyin">Pinyin</label>
        <input id="f-pinyin" value={pinyin} onChange={(e) => setPinyin(e.target.value)} placeholder="xuéxí  (or xue2xi2)" />
        {pinyin && <small>Preview: <Pinyin text={pinyin} /></small>}
      </div>
      <div className="field wide">
        <label htmlFor="f-mean">English meanings * <span className="muted">separate with ;</span></label>
        <input id="f-mean" value={meanings} onChange={(e) => setMeanings(e.target.value)} placeholder="to study; to learn" />
      </div>
      <div className="field">
        <label htmlFor="f-tags">Tags <span className="muted">comma separated</span></label>
        <input id="f-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="school, verbs" />
      </div>
      <div className="field">
        <label htmlFor="f-ex">Example sentence</label>
        <input id="f-ex" value={example} onChange={(e) => setExample(e.target.value)} placeholder="我喜欢学习汉语。" />
      </div>
      <div className="form-actions">
        <button type="submit" className="btn primary" disabled={!valid}>
          {initial ? 'Save changes' : 'Add word'}
        </button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
