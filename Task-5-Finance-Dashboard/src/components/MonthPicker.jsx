import { monthLabel } from '../lib/format.js';

// MonthPicker — prev/next arrows + a native month input, so the
// user can jump straight to any month. App owns the month state;
// this component only reports the change.
export function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export default function MonthPicker({ month, onChange }) {
  return (
    <div className="month-picker" aria-label="Selected month">
      <button
        type="button"
        className="icon-btn"
        aria-label="Previous month"
        onClick={() => onChange(shiftMonth(month, -1))}
      >
        ‹
      </button>
      <label className="month-input-wrap">
        <span className="sr-only">Choose month</span>
        <input
          type="month"
          className="month-input"
          value={month}
          aria-label={`Month: ${monthLabel(month)}`}
          onChange={(e) => {
            // Clearing the input gives '' — ignore it, keep the month.
            if (/^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value)) {
              onChange(e.target.value);
            }
          }}
        />
      </label>
      <button
        type="button"
        className="icon-btn"
        aria-label="Next month"
        onClick={() => onChange(shiftMonth(month, 1))}
      >
        ›
      </button>
    </div>
  );
}
