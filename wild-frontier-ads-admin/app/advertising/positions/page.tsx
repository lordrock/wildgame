'use client';
import { useState } from 'react';
import AdPreview from '@/components/AdPreview';
import { api } from '@/lib/api';
import { Campaign, campaignState, LOCATIONS, Placement } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

export default function Positions() {
  const placements = useLoad<Placement[]>('/admin/placements');
  const campaigns = useLoad<Campaign[]>('/admin/ads');
  const [error, setError] = useState('');

  async function save(id: string, change: Partial<Placement>) {
    try {
      await api(`/admin/placements/${id}`, 'PATCH', change);
      setError('');
      placements.reload();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const failure = error || placements.error || campaigns.error;
  return (
    <>
      <h1>Positions</h1>
      {failure && <p className="error" role="alert">{failure}</p>}
      <div className="stack">
        {placements.data?.map((p) => {
          const targeting = (campaigns.data ?? []).filter((c) => c.positions.includes(p.placementId));
          const live = targeting.filter((c) => campaignState(c) === 'Live').sort((a, b) => b.priority - a.priority);
          const first = live.find((c) => c.campaignId === p.assignedCampaignId) ?? live[0];
          return (
            <section key={p.placementId} className="panel stack">
              <h2>{p.placementName}</h2>
              <label className="check">
                <input type="checkbox" checked={p.status === 'active'} onChange={(e) => save(p.placementId, { status: e.target.checked ? 'active' : 'inactive' })} />
                Position enabled
              </label>
              <label>Show first
                <select value={p.assignedCampaignId ?? ''} onChange={(e) => save(p.placementId, { assignedCampaignId: e.target.value || null })}>
                  <option value="">Highest priority</option>
                  {targeting.map((c) => <option key={c.campaignId} value={c.campaignId}>{c.title} ({campaignState(c)})</option>)}
                </select>
              </label>
              <fieldset>
                <legend>Show on</legend>
                {LOCATIONS.map((l) => (
                  <label key={l.id} className="check">
                    <input
                      type="checkbox"
                      checked={p.displayLocations.includes(l.id)}
                      onChange={(e) => save(p.placementId, { displayLocations: e.target.checked ? [...p.displayLocations, l.id] : p.displayLocations.filter((x) => x !== l.id) })}
                    />
                    {l.name}
                  </label>
                ))}
              </fieldset>
              <p className="muted">{live.length} live campaign(s) in rotation</p>
              {first && <div style={{ maxWidth: 340 }}><AdPreview {...first} /></div>}
            </section>
          );
        })}
      </div>
    </>
  );
}
