import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../store';
import { WordList } from './WordList';
import { WordForm } from './WordForm';
import { PackBrowser } from './PackBrowser';
import { ImportExport } from './ImportExport';
import { Sidebar } from './Sidebar';

type Tab = 'words' | 'add' | 'packs' | 'io';
const TABS: [Tab, string][] = [
  ['words', 'My words'],
  ['add', 'Add a word'],
  ['packs', 'Starter packs'],
  ['io', 'Import / export'],
];

export function VocabPage() {
  const { addWords } = useStore();
  const [tab, setTab] = useState<Tab>('words');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <div className="layout">
      <section className="stage">
        <div className="sheet">
          <nav className="tabs">
            {TABS.map(([id, label]) => (
              <button key={id} type="button" className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </nav>
          {tab === 'words' && <WordList />}
          {tab === 'add' && (
            <WordForm onSave={(w) => setToast(addWords([w]) ? `Added “${w.hanzi}” ✔` : 'Already in your deck')} />
          )}
          {tab === 'packs' && <PackBrowser onAdded={setToast} />}
          {tab === 'io' && <ImportExport onDone={setToast} />}
        </div>
      </section>
      <Sidebar />
      <AnimatePresence>
        {toast && (
          <motion.div className="toast" initial={{ y: 40, opacity: 0, rotate: -2 }} animate={{ y: 0, opacity: 1, rotate: -1 }} exit={{ y: 40, opacity: 0 }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
