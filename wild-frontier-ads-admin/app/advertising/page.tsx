'use client';
import { useState } from 'react';
import CountsTable, { percent } from '@/components/CountsTable';
import { Analytics, POSITIONS } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

const RANGES = [7, 30, 90];

export default function AnalyticsPage() {
  const [days, setDays] = useState(30);
  // Rounded to the day so the path stays stable between renders.
  const from = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
  const { data, error } = useLoad<Analytics>(`/admin/analytics?from=${from}`);

  return (
    <>
      <div className="row">
        <h1>Analytics</h1>
        <select aria-label="Period" style={{ width: 'auto' }} value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {RANGES.map((d) => <option key={d} value={d}>Last {d} days</option>)}
        </select>
      </div>
      {error && <p className="error">{error}</p>}
      {!data ? !error && <p>Loading…</p> : (
        <>
          <div className="stats">
            {[
              ['Total campaigns', data.totals.totalCampaigns],
              ['Active campaigns', data.totals.activeCampaigns],
              ['Impressions', data.totals.impressions],
              ['Viewable impressions', data.totals.viewableImpressions],
              ['Valid clicks', data.totals.clicks],
              ['CTR', percent(data.totals.ctr)],
            ].map(([name, value]) => (
              <div key={name} className="panel"><span className="muted">{name}</span><strong>{value}</strong></div>
            ))}
          </div>
          <p className="muted">
            CTR is valid clicks over viewable impressions. {data.totals.recordedClicks - data.totals.clicks} recorded click(s) were excluded as duplicate or suspicious.
            Clicks are not verified advertiser conversions.
          </p>
          <h2>By campaign</h2>
          <CountsTable heading="Campaign" rows={data.byCampaign.map((r) => ({ ...r, key: r.campaignId, label: r.title }))} />
          <h2>By position</h2>
          <CountsTable heading="Position" rows={data.byPlacement.map((r) => ({ ...r, key: r.placementId, label: POSITIONS.find((p) => p.id === r.placementId)?.name ?? r.placementId }))} />
          <h2>Over time</h2>
          <CountsTable heading="Date" bars rows={data.overTime.map((r) => ({ ...r, key: r.date, label: r.date }))} />
        </>
      )}
    </>
  );
}
