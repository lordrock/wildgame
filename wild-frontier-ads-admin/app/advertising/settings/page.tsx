'use client';
import { FormEvent, useState } from 'react';
import { api } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';

export default function Settings() {
  const { data, error } = useLoad<{ rotationIntervalSeconds: number }>('/admin/settings');
  const [message, setMessage] = useState('');

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const seconds = Number(new FormData(e.currentTarget).get('seconds'));
    try {
      await api('/admin/settings', 'PATCH', { rotationIntervalSeconds: seconds });
      setMessage('Saved. Players pick this up at their next rotation.');
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  return (
    <>
      <h1>Settings</h1>
      {error && <p className="error">{error}</p>}
      {data && (
        <form className="stack panel" onSubmit={save}>
          <label>Rotation interval in seconds (10 to 3600)
            <input name="seconds" type="number" min={10} max={3600} required defaultValue={data.rotationIntervalSeconds} />
          </label>
          <div><button>Save</button></div>
          <p role="status">{message}</p>
        </form>
      )}
    </>
  );
}
