import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'VaultPlayer — Embeddable TMDB Streaming Engine',
  description: 'High-performance embeddable HTML5 & iframe video player powered by TMDB IDs.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-black text-white overflow-hidden">{children}</body>
    </html>
  );
}
