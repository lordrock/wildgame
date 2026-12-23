import type { ReactNode } from 'react';
import './globals.css';

export const metadata = { title: 'Advertising Manager · Wild Frontier' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
