import type { Counts } from '@/lib/types';

export const percent = (ctr: number | null) => (ctr === null ? '–' : `${(ctr * 100).toFixed(2)}%`);

export default function CountsTable({ heading, rows, bars }: { heading: string; rows: (Counts & { key: string; label: string })[]; bars?: boolean }) {
  if (!rows.length) return <p className="muted">No activity in this period.</p>;
  const max = Math.max(1, ...rows.map((r) => r.viewableImpressions));
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr><th>{heading}</th><th>Impressions</th><th>Viewable</th><th>Clicks</th><th>CTR</th>{bars && <th style={{ width: '30%' }}>Viewable trend</th>}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <td>{r.label}</td>
              <td>{r.impressions}</td>
              <td>{r.viewableImpressions}</td>
              <td>{r.clicks}</td>
              <td>{percent(r.ctr)}</td>
              {bars && <td><div className="bar" style={{ width: `${(r.viewableImpressions / max) * 100}%` }} /></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
