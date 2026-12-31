import { money } from '../lib/format.js';
export default function SummaryCards({ summary }) {
  const cards = [
    { label: 'Income', value: summary.totalIncome, tone: 'income', sub: `${summary.counts.income} entries` },
    { label: 'Spending', value: summary.totalSpending, tone: 'spending', sub: `${summary.counts.spending} entries` },
    { label: 'Balance', value: summary.balance, tone: 'balance', sub: 'Income minus spending' },
  ];
  return (
    <section className="summary-grid" aria-label="Monthly summary">
      {cards.map((c) => (
        <article key={c.label} className={`summary-card tone-${c.tone}`}>
          <p className="card-label">{c.label}</p>
          <p className="card-value">{money(c.value)}</p>
          <p className="card-sub">{c.sub}</p>
        </article>
      ))}
    </section>
  );
}
