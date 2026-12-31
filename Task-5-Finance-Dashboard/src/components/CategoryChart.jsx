import { money } from '../lib/format.js';
// Hand-rolled SVG donut instead of a chart library (Recharts etc.):
// the data is one small breakdown, so ~30 lines of SVG keep the app
// dependency-light, theme-aware via CSS variables, and fully under
// our control. The brief lists a chart library as a recommendation,
// not a requirement — decision documented in the README.
// Theme tokens (see index.css) so segments stay readable in dark mode.
const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)'];
export default function CategoryChart({ byCategory, totalSpending }) {
  const R = 62, C = 2 * Math.PI * R;
  let offset = 0;
  const segments = byCategory.map((row, i) => {
    const frac = totalSpending ? row.total / totalSpending : 0;
    const seg = { ...row, color: COLORS[i % COLORS.length], dash: frac * C, offset: -offset * C };
    offset += frac;
    return seg;
  });
  return (
    <section className="panel chart-panel" aria-label="Spending by category">
      <div className="panel-head">
        <div><h2>Spending by category</h2><p>Where the money went this month</p></div>
      </div>
      {byCategory.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">No spending yet</p>
          <p>When you record spending this month, the category breakdown appears here.</p>
        </div>
      ) : (
      <div className="chart-body">
        <div className="donut-wrap">
          <svg viewBox="0 0 160 160" className="donut" role="img" aria-label="Category donut chart">
            <circle cx="80" cy="80" r={R} fill="none" style={{ stroke: 'var(--donut-track)' }} strokeWidth="20" />
            {segments.map((s) => (
              <circle key={s.category} cx="80" cy="80" r={R} fill="none" style={{ stroke: s.color }} strokeWidth="20"
                strokeDasharray={`${Math.max(s.dash - 2, 0)} ${C}`} strokeDashoffset={s.offset}
                transform="rotate(-90 80 80)" />
            ))}
          </svg>
          <div className="donut-centre"><span>Total</span><strong>{money(totalSpending)}</strong></div>
        </div>
        <ul className="legend">
          {segments.map((s) => (
            <li key={s.category}>
              <span className="swatch" style={{ background: s.color }} />
              <span className="legend-name">{s.category}</span>
              <span className="legend-pct">{s.percentage}%</span>
              <span className="legend-amt">{money(s.total)}</span>
              <span className="bar"><span style={{ width: `${s.percentage}%`, background: s.color }} /></span>
            </li>
          ))}
        </ul>
      </div>
      )}
    </section>
  );
}
