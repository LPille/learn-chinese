import { useStore } from '../store';
import type { RoundLength, Speed } from '../types';
import { canSpeak } from '../lib/speech';

interface Props {
  poolSize: number;
  onStart(): void;
}

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: [T, string][];
  onChange(v: T): void;
}) {
  return (
    <div className="segmented" role="radiogroup">
      {options.map(([v, label]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function LessonPlan({ poolSize, onStart }: Props) {
  const { settings, setSettings, allTags } = useStore();
  const catchCorrect = settings.mode === 'catch-correct';
  const ready = poolSize >= 4;

  return (
    <div className="sheet lesson">
      <h2>
        Today’s lesson <span className="hand">— pick your rules</span>
      </h2>

      <div className="rules">
        <div className={`rule-card ${catchCorrect ? 'on' : ''}`} onClick={() => setSettings({ mode: 'catch-correct' })}>
          <strong>Catch the correct</strong>
          <span>Click cards where the translation is right. Let wrong ones fade away.</span>
        </div>
        <div className={`rule-card ${!catchCorrect ? 'on' : ''}`} onClick={() => setSettings({ mode: 'catch-wrong' })}>
          <strong>Catch the wrong</strong>
          <span>Reverse: click the mistakes, let the correct ones go. Keeps you from clicking on autopilot.</span>
        </div>
      </div>

      <div className="options">
        <label>Round</label>
        <Segmented<RoundLength>
          value={settings.roundLength}
          options={[
            [60, '60 s'],
            [90, '90 s'],
            [0, 'Endless · 3 lives'],
          ]}
          onChange={(roundLength) => setSettings({ roundLength })}
        />

        <label>Pace</label>
        <Segmented<Speed>
          value={settings.speed}
          options={[
            ['relaxed', 'Relaxed'],
            ['normal', 'Normal'],
            ['fast', 'Fast'],
          ]}
          onChange={(speed) => setSettings({ speed })}
        />

        <label>Words</label>
        <div className="row">
          <select value={settings.focusTag ?? ''} onChange={(e) => setSettings({ focusTag: e.target.value || null })}>
            <option value="">All words</option>
            {allTags.map((t) => (
              <option key={t} value={t}>
                #{t}
              </option>
            ))}
          </select>
          <label className="check">
            <input type="checkbox" checked={settings.hardOnly} onChange={(e) => setSettings({ hardOnly: e.target.checked })} />
            Hard words only
          </label>
        </div>

        <label>Extras</label>
        <div className="row">
          <label className="check">
            <input type="checkbox" checked={settings.showPinyin} onChange={(e) => setSettings({ showPinyin: e.target.checked })} />
            Show pinyin
          </label>
          {canSpeak && (
            <label className="check">
              <input type="checkbox" checked={settings.speak} onChange={(e) => setSettings({ speak: e.target.checked })} />
              Read words aloud
            </label>
          )}
          <label className="check">
            Daily goal
            <select value={settings.dailyGoal} onChange={(e) => setSettings({ dailyGoal: Number(e.target.value) })}>
              {[25, 50, 100, 200].map((n) => (
                <option key={n} value={n}>
                  {n} cards
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="start-row">
        <button type="button" className="btn primary big" disabled={!ready} onClick={onStart}>
          Start round
        </button>
        <span className="muted">
          {ready ? (
            <>
              {poolSize} words in play · press <kbd>Space</kbd>
            </>
          ) : (
            'You need at least 4 words for this selection — add more under Vocabulary.'
          )}
        </span>
      </div>
    </div>
  );
}
