import { useState } from 'react';
import { GamePage } from './components/Game';
import { VocabPage } from './components/VocabPage';

type Page = 'play' | 'vocab';

export function App() {
  const [page, setPage] = useState<Page>('play');
  return (
    <>
      <header className="topbar">
        <div className="brand">
          <span className="brand-zh">词卡</span>
          <span className="brand-en">Snap Cards</span>
          <span className="brand-sub hand">Chinese → English</span>
        </div>
        <nav className="main-nav">
          <button type="button" className={page === 'play' ? 'on' : ''} onClick={() => setPage('play')}>
            Play
          </button>
          <button type="button" className={page === 'vocab' ? 'on' : ''} onClick={() => setPage('vocab')}>
            Vocabulary
          </button>
        </nav>
      </header>
      <main>{page === 'play' ? <GamePage /> : <VocabPage />}</main>
    </>
  );
}
