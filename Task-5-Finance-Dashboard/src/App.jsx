// App owns state: entries[] + month (+ theme, delete-undo toast).
// Components never do maths — App calls summarise() once per render
// and passes finished numbers down as props. One source of truth,
// same lesson as Tasks 2–4, now in React.
import { useEffect, useMemo, useRef, useState } from 'react';
import { summarise } from './lib/summarise.js';
import { sampleEntries } from './lib/sampleData.js';
import { loadInitialEntries, saveEntries } from './lib/storage.js';
import { money, monthLabel } from './lib/format.js';
import MonthPicker from './components/MonthPicker.jsx';
import SummaryCards from './components/SummaryCards.jsx';
import CategoryChart from './components/CategoryChart.jsx';
import EntryList from './components/EntryList.jsx';
import EntryForm from './components/EntryForm.jsx';

const THEME_KEY = 'northledger-theme';
const MONTH_KEY = 'northledger-month';

// The inline script in index.html sets data-theme before first paint
// (saved choice, else prefers-color-scheme). React just adopts it.
function initialTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

// Which month opens first?
// 1. The month the user was last viewing (saved) — reloads and
//    return visits land where they left off.
// 2. Otherwise the month of the newest entry, so the first view
//    shows real numbers (December 2026 for the sample seed)
//    instead of an empty current month.
// 3. No entries at all → current month.
function initialMonth(entries) {
  try {
    const saved = window.localStorage.getItem(MONTH_KEY);
    if (saved && /^\d{4}-(0[1-9]|1[0-2])$/.test(saved)) return saved;
  } catch (e) { /* fall through to entry-based default */ }
  const dates = entries
    .map((e) => e?.date)
    .filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  return dates.length ? dates[dates.length - 1].slice(0, 7) : currentMonth();
}

function ThemeToggle({ theme, onToggle }) {
  const dark = theme === 'dark';
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={onToggle}
      aria-pressed={dark}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {dark ? (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      )}
    </button>
  );
}

export default function App() {
  const [theme, setTheme] = useState(initialTheme);
  // Lazy initialisers: storage is read once, on first render.
  // First visit seeds the labelled samples; after that, whatever
  // the user saved (even an empty list) is respected forever.
  const [entries, setEntries] = useState(() => loadInitialEntries(sampleEntries).entries);
  const [month, setMonth] = useState(() => initialMonth(entries));
  const [toast, setToast] = useState(null); // { message, undoEntry? }
  const toastTimer = useRef(null);

  const summary = useMemo(() => summarise(entries, month), [entries, month]);
  const hasSamples = entries.some((e) => e.sample);

  // Persist after every change (add / delete / undo / clear).
  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  // Remember the viewed month for the next visit.
  useEffect(() => {
    try {
      window.localStorage.setItem(MONTH_KEY, month);
    } catch (e) { /* non-fatal */ }
  }, [month]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.documentElement.style.background = theme === 'dark' ? '#0b1220' : '#f5f7fa';
  }, [theme]);

  // Only an explicit toggle is saved — a first visit that merely followed
  // prefers-color-scheme keeps following the system until Clinton chooses.
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch (e) { /* private mode etc. — theme still applies for this visit */ }
  };

  const showToast = (next) => {
    window.clearTimeout(toastTimer.current);
    setToast(next);
    toastTimer.current = window.setTimeout(() => setToast(null), 6000);
  };

  const addEntry = (entry) => {
    const withId = {
      ...entry,
      id: window.crypto?.randomUUID ? window.crypto.randomUUID() : `e-${Date.now()}`,
    };
    setEntries((prev) => [...prev, withId]);
    // Jump to the entry's month so the user sees it land.
    setMonth(entry.date.slice(0, 7));
    showToast({
      message: `${entry.type === 'income' ? 'Income' : 'Spending'} added: ${money(entry.amount)} · ${entry.category}`,
    });
  };

  const deleteEntry = (entry) => {
    setEntries((prev) => prev.filter((e) => e.id !== entry.id));
    showToast({
      message: `Deleted ${entry.note || entry.category} (${money(entry.amount)})`,
      undoEntry: entry,
    });
  };

  const undoDelete = () => {
    if (toast?.undoEntry) {
      setEntries((prev) => [...prev, toast.undoEntry]);
    }
    window.clearTimeout(toastTimer.current);
    setToast(null);
  };

  const clearAll = () => {
    if (!window.confirm('Delete ALL entries, including sample data? This cannot be undone.')) {
      return;
    }
    setEntries([]);
    showToast({ message: 'All entries cleared. Sample data will not come back.' });
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">N</span>
            <span>
              <strong>NorthLedger</strong>
              <small>Personal finance</small>
            </span>
          </div>
          <div className="topbar-actions">
            {hasSamples && (
              <span className="sample-chip" title="Seeded example entries — delete them to start fresh">
                Sample data
              </span>
            )}
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <MonthPicker month={month} onChange={setMonth} />
          </div>
        </div>
      </header>

      <main className="page">
        <div className="page-head">
          <div>
            <h1>{monthLabel(month).split(' ')[0]} overview</h1>
            <p>
              Income, spending and balance for {monthLabel(month)} — calculated
              by the tested summarise() function and saved in your browser.
            </p>
          </div>
        </div>

        <SummaryCards summary={summary} />

        <div className="main-grid">
          <div className="main-col">
            <CategoryChart byCategory={summary.byCategory} totalSpending={summary.totalSpending} />
            <EntryList
              entries={summary.entries}
              monthLabelText={monthLabel(month)}
              onDelete={deleteEntry}
              onClearAll={clearAll}
              hasAnyEntries={entries.length > 0}
            />
          </div>
          <EntryForm month={month} onAdd={addEntry} />
        </div>

        <footer className="footer">NorthLedger · Built by Clinton Likuka · Datheon Task 5</footer>
      </main>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span>{toast.message}</span>
          {toast.undoEntry && (
            <button type="button" className="toast-undo" onClick={undoDelete}>
              Undo
            </button>
          )}
          <button
            type="button"
            className="toast-close"
            aria-label="Dismiss"
            onClick={() => setToast(null)}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
