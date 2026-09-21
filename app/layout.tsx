import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'felixludos',
  description: 'Research, code, games, and essays by Felix Leeb.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
