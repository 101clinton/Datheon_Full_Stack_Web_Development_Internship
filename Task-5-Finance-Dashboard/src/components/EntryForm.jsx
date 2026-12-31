import { useEffect, useState } from 'react';
import { categoriesFor, validateEntry } from '../lib/validateEntry.js';

// A sensible default date inside the month being viewed: today when
// viewing the current month, otherwise the 1st of that month — so a
// new entry lands in the month on screen.
export function defaultDateForMonth(month) {
  const today = new Date();
  const todayIso = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');
  return todayIso.startsWith(`${month}-`) ? todayIso : `${month}-01`;
}

// EntryForm — controlled form. All rules live in validateEntry()
// (pure + tested); this component collects input and shows errors.
export default function EntryForm({ month, onAdd }) {
  const [type, setType] = useState('spending');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [date, setDate] = useState(() => defaultDateForMonth(month));
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});

  // When the viewed month changes, aim the date at that month so the
  // entry the user adds appears in the month they are looking at.
  useEffect(() => {
    setDate(defaultDateForMonth(month));
  }, [month]);

  const chooseType = (next) => {
    setType(next);
    // Keep the category only if it exists for the new type.
    if (!categoriesFor(next).includes(category)) {
      setCategory(categoriesFor(next)[0]);
    }
    setErrors((prev) => ({ ...prev, type: undefined, category: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = validateEntry({ type, amount, category, date, note });
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    onAdd(result.entry);
    // Reset for the next entry, keeping type, category and date —
    // recording several entries in a row stays fast.
    setAmount('');
    setNote('');
    setErrors({});
  };

  const fieldError = (name) =>
    errors[name] ? (
      <span className="field-error" id={`error-${name}`} role="alert">
        {errors[name]}
      </span>
    ) : null;

  return (
    <section className="panel form-panel" aria-label="Add entry">
      <div className="panel-head">
        <div>
          <h2>Add entry</h2>
          <p>Record income or spending</p>
        </div>
      </div>
      <form onSubmit={handleSubmit} noValidate>
        <div className="type-toggle" role="group" aria-label="Entry type">
          <button
            type="button"
            className={`toggle${type === 'spending' ? ' active-spending' : ''}`}
            aria-pressed={type === 'spending'}
            onClick={() => chooseType('spending')}
          >
            Spending
          </button>
          <button
            type="button"
            className={`toggle${type === 'income' ? ' active-income' : ''}`}
            aria-pressed={type === 'income'}
            onClick={() => chooseType('income')}
          >
            Income
          </button>
        </div>

        <label>
          Amount
          <span className={`amount-field${errors.amount ? ' has-error' : ''}`}>
            <span>$</span>
            <input
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? 'error-amount' : undefined}
              onChange={(e) => {
                setAmount(e.target.value);
                setErrors((prev) => ({ ...prev, amount: undefined }));
              }}
            />
          </span>
          {fieldError('amount')}
        </label>

        <div className="form-row">
          <label>
            Category
            <select
              value={category}
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? 'error-category' : undefined}
              onChange={(e) => {
                setCategory(e.target.value);
                setErrors((prev) => ({ ...prev, category: undefined }));
              }}
            >
              {categoriesFor(type).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {fieldError('category')}
          </label>
          <label>
            Date
            <input
              type="date"
              value={date}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? 'error-date' : undefined}
              onChange={(e) => {
                setDate(e.target.value);
                setErrors((prev) => ({ ...prev, date: undefined }));
              }}
            />
            {fieldError('date')}
          </label>
        </div>

        <label>
          <span>Note <span className="optional">(optional)</span></span>
          <input
            placeholder="What was this for?"
            value={note}
            maxLength={90}
            aria-invalid={Boolean(errors.note)}
            aria-describedby={errors.note ? 'error-note' : undefined}
            onChange={(e) => {
              setNote(e.target.value);
              setErrors((prev) => ({ ...prev, note: undefined }));
            }}
          />
          {fieldError('note')}
        </label>

        <button type="submit" className="submit-btn">
          Add {type}
        </button>
      </form>
    </section>
  );
}
