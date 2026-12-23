'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { api } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';

const LINKS = [
  ['/advertising', 'Analytics'],
  ['/advertising/campaigns', 'Campaigns'],
  ['/advertising/positions', 'Positions'],
  ['/advertising/settings', 'Settings'],
];

export default function AdvertisingLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { data: user, error } = useLoad<{ email: string; role: string }>('/auth/me');

  async function signOut() {
    await api('/auth/logout', 'POST');
    window.location.assign('/login');
  }

  if (!user) return <main>{error ? <p className="error">{error}</p> : 'Loading…'}</main>;
  return (
    <>
      <header>
        <strong>Advertising Manager</strong>
        <nav>
          {LINKS.map(([href, name]) => (
            <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>{name}</Link>
          ))}
        </nav>
        <span className="muted">{user.email}{user.role === 'viewer' && ' (read-only)'}</span>
        <button className="secondary" onClick={signOut}>Sign out</button>
      </header>
      <main>{children}</main>
    </>
  );
}
