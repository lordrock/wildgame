'use client';
import { useRouter } from 'next/navigation';
import { ChangeEvent, FormEvent, useState } from 'react';
import { api } from '@/lib/api';
import { Campaign, POSITIONS } from '@/lib/types';
import AdPreview from './AdPreview';

// datetime-local works in the browser's local time; the API stores UTC.
function toLocal(iso: string | null | undefined) {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function CampaignForm({ campaign }: { campaign?: Campaign }) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: campaign?.title ?? '',
    description: campaign?.description ?? '',
    imageUrl: campaign?.imageUrl ?? '',
    destinationUrl: campaign?.destinationUrl ?? '',
    status: campaign?.status ?? 'inactive',
    startDate: toLocal(campaign?.startDate ?? new Date().toISOString()),
    endDate: toLocal(campaign?.endDate),
    priority: campaign?.priority ?? 0,
    positions: campaign?.positions ?? ['position-01'],
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function upload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const body = new FormData();
    body.append('image', file);
    void run(async () => set('imageUrl', (await api<{ url: string }>('/admin/uploads', 'POST', body)).url));
  }

  function save(e: FormEvent) {
    e.preventDefault();
    if (!form.positions.length) return setError('Select at least one position');
    void run(async () => {
      const body = {
        ...form,
        startDate: new Date(form.startDate).toISOString(),
        endDate: form.endDate ? new Date(form.endDate).toISOString() : null,
      };
      await api(campaign ? `/admin/ads/${campaign.campaignId}` : '/admin/ads', campaign ? 'PATCH' : 'POST', body);
      router.push('/advertising/campaigns');
    });
  }

  function remove() {
    if (!campaign || !window.confirm(`Delete "${campaign.title}"? Its analytics are kept.`)) return;
    void run(async () => {
      await api(`/admin/ads/${campaign.campaignId}`, 'DELETE');
      router.push('/advertising/campaigns');
    });
  }

  return (
    <div className="split">
      <form className="stack panel" onSubmit={save}>
        <label>Title<input required maxLength={60} value={form.title} onChange={(e) => set('title', e.target.value)} /></label>
        <label>Message<textarea required maxLength={140} rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} /></label>
        <label>Image (PNG, JPEG, WebP or GIF, up to 2 MB)<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={upload} /></label>
        <label>Image URL<input required type="url" value={form.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} /></label>
        <label>Destination URL<input required type="url" value={form.destinationUrl} onChange={(e) => set('destinationUrl', e.target.value)} /></label>
        <fieldset>
          <legend>Positions</legend>
          {POSITIONS.map((p) => (
            <label key={p.id} className="check">
              <input
                type="checkbox"
                checked={form.positions.includes(p.id)}
                onChange={(e) => set('positions', e.target.checked ? [...form.positions, p.id] : form.positions.filter((x) => x !== p.id))}
              />
              {p.name}
            </label>
          ))}
        </fieldset>
        <label>Starts<input required type="datetime-local" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} /></label>
        <label>Expires (blank for no expiry)<input type="datetime-local" value={form.endDate} onChange={(e) => set('endDate', e.target.value)} /></label>
        <label>Priority (higher shows first)<input type="number" min={0} max={1000} value={form.priority} onChange={(e) => set('priority', Number(e.target.value))} /></label>
        <label>Status
          <select value={form.status} onChange={(e) => set('status', e.target.value as Campaign['status'])}>
            <option value="inactive">Inactive</option>
            <option value="active">Active</option>
          </select>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button disabled={busy}>{campaign ? 'Save changes' : 'Create campaign'}</button>
          {campaign && <button type="button" className="danger" disabled={busy} onClick={remove}>Delete</button>}
        </div>
      </form>
      <section>
        <h2>Preview</h2>
        <AdPreview {...form} />
      </section>
    </div>
  );
}
