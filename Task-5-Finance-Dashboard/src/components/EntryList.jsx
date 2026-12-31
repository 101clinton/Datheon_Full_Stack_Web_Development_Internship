import { money, dayLabel } from '../lib/format.js';

// EntryList — this month's entries, newest first (summarise sorted
// them). Delete is one click; App offers Undo in a toast, so no
// confirm dialog interrupting the flow.
export default function EntryList({ entries, monthLabelText, onDelete, onClearAll, hasAnyEntries }) {
  return (
    <section className="panel" aria-label="Entries">
      <div className="panel-head panel-head-row">
        <div>
          <h2>Entries</h2>
          <p>
            {entries.length === 0
              ? `Nothing recorded for ${monthLabelText} yet`
              : `${entries.length} this month, newest first`}
          </p>
        </div>
        {hasAnyEntries && (
          <button type="button" className="clear-btn" onClick={onClearAll}>
            Clear all
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">No entries this month</p>
          <p>
            Add your first income or spending with the form, or pick another
            month above.
          </p>
        </div>
      ) : (
        <ul className="entry-list">
          {entries.map((e) => (
            <li key={e.id} className="entry-row">
              <span className={`entry-mark ${e.type}`} aria-hidden="true">
                {e.type === 'income' ? '↓' : '↑'}
              </span>
              <span className="entry-main">
                <strong>{e.note || e.category}</strong>
                <small>
                  {e.category} · {dayLabel(e.date)}
                  {e.sample ? ' · sample' : ''}
                </small>
              </span>
              <span className={`entry-amount ${e.type}`}>
                {e.type === 'income' ? '+' : '−'}
                {money(e.amount)}
              </span>
              <button
                type="button"
                className="delete-btn"
                aria-label={`Delete ${e.note || e.category}, ${money(e.amount)}`}
                title="Delete entry"
                onClick={() => onDelete(e)}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
