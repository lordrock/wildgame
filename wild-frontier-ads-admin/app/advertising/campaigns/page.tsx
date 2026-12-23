'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { Campaign, campaignState, POSITIONS } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

export default function Campaigns() {
  const { data, error, reload } = useLoad<Campaign[]>('/admin/ads');
  const [failure, setFailure] = useState('');

  async function toggle(c: Campaign) {
    try {
      await api(`/admin/ads/${c.campaignId}/status`, 'PATCH', { status: c.status === 'active' ? 'inactive' : 'active' });
      setFailure('');
      reload();
    } catch (e) {
      setFailure((e as Error).message);
    }
  }

  return (
    <>
      <div className="row">
        <h1>Campaigns</h1>
        <Link className="button" href="/advertising/campaigns/new">New campaign</Link>
      </div>
      {(error || failure) && <p className="error" role="alert">{error || failure}</p>}
      {!data ? <p>Loading…</p> : !data.length ? <p>No campaigns yet. Create one to start showing ads.</p> : (
        <div className="scroll">
          <table>
            <thead><tr><th>Campaign</th><th>Positions</th><th>State</th><th>Expires</th><th /></tr></thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.campaignId}>
                  <td><Link href={`/advertising/campaigns/${c.campaignId}`}>{c.title}</Link></td>
                  <td>{POSITIONS.filter((p) => c.positions.includes(p.id)).map((p) => p.name).join(', ')}</td>
                  <td>{campaignState(c)}</td>
                  <td>{c.endDate ? new Date(c.endDate).toLocaleString() : 'Never'}</td>
                  <td><button className="secondary" onClick={() => toggle(c)}>{c.status === 'active' ? 'Deactivate' : 'Activate'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
