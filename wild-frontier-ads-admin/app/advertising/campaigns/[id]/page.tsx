'use client';
import { useParams } from 'next/navigation';
import CampaignForm from '@/components/CampaignForm';
import type { Campaign } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

export default function EditCampaign() {
  const params = useParams<{ id: string }>();
  const { data, error } = useLoad<Campaign>(`/admin/ads/${encodeURIComponent(params.id)}`);
  return (
    <>
      <h1>Edit campaign</h1>
      {error && <p className="error">{error}</p>}
      {data ? <CampaignForm campaign={data} /> : !error && <p>Loading…</p>}
    </>
  );
}
