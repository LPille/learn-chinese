import { useState } from 'react';
import { GamePage } from './components/Game';
import { VocabPage } from './components/VocabPage';
import { useTheme } from './lib/theme';

type Page = 'play' | 'vocab';

export function App() {
  const [page, setPage] = useState<Page>('play');
  const [theme, toggleTheme] = useTheme();
  return (
    <>
      <header className="topbar">
        <div className="brand">
          <span className="brand-zh">词卡</span>
          <span className="brand-en">Snap Cards</span>
          <span className="brand-sub hand">Chinese → English</span>
        </div>
        <div className="topbar-right">
          <nav className="main-nav">
            <button type="button" className={page === 'play' ? 'on' : ''} onClick={() => setPage('play')}>
              Play
            </button>
            <button type="button" className={page === 'vocab' ? 'on' : ''} onClick={() => setPage('vocab')}>
              Vocabulary
            </button>
          </nav>
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </div>
      </header>
      <main>{page === 'play' ? <GamePage /> : <VocabPage />}</main>
    </>
  );
}
