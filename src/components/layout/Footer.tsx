'use client';

import Link from 'next/link';
import { useSettingsStore } from '@/store/settingsStore';
import { Film, Sun, Moon } from 'lucide-react';
import { Button } from '@heroui/react';

const FOOTER_LINKS = [
  {
    title: 'Navigate',
    links: [
      { label: 'Home',      href: '/' },
      { label: 'Movies',    href: '/movies' },
      { label: 'TV Series', href: '/series' },
      { label: 'Anime',     href: '/anime' },
    ],
  },
  {
    title: 'Categories',
    links: [
      { label: 'Bollywood',     href: '/bollywood' },
      { label: 'Hollywood',     href: '/movies' },
      { label: 'K-Drama',       href: '/series' },
      { label: 'Documentaries', href: '/movies' },
    ],
  },
  {
    title: 'My Library',
    links: [
      { label: 'My Watchlist', href: '/watchlist' },
      { label: 'Live TV',      href: '/livetv' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy',   href: '/privacy-policy' },
      { label: 'Terms of Service', href: '/terms-of-service' },
      { label: 'DMCA',             href: '/dmca' },
    ],
  },
];

export default function Footer() {
  const { theme, toggleTheme } = useSettingsStore();

  return (
    <footer
      id="site-footer"
      className="relative border-t border-[var(--sv-border)] mt-20 pb-24 md:pb-8 overflow-hidden"
      style={{ background: 'var(--sv-bg-secondary)' }}
    >
      {/* Subtle top glow */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[1px] pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(225,29,72,0.3), rgba(124,58,237,0.2), transparent)',
        }}
      />

      <div className="sv-container" style={{ paddingTop: '4.5rem', paddingBottom: '3rem' }}>

        {/* ── Top section: Brand + Links ── */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-10 mb-12">
          {/* Brand block */}
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Link href="/" className="flex items-center gap-3 mb-4 group">
              <img
                src="/logo/stremiotv logo .png"
                alt="StremioTV Logo"
                className="w-10 h-10 object-contain transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_0_12px_rgba(225,29,72,0.4)]"
              />
              <span className="font-black text-xl tracking-tight text-white font-display">
                Stremio<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#e11d48] to-[#f43f5e]">TV</span>
              </span>
            </Link>
            <p className="text-[var(--sv-text-muted)] text-xs leading-relaxed max-w-xs font-medium">
              Your personal streaming universe. All movies, all series, all in one beautiful place.
            </p>
          </div>

          {/* Link columns */}
          {FOOTER_LINKS.map((section) => (
            <div key={section.title}>
              <h3 className="text-[var(--sv-text-secondary)] text-[11px] font-black uppercase tracking-widest mb-4">
                {section.title}
              </h3>
              <ul className="space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-[var(--sv-text-muted)] text-xs hover:text-white hover:translate-x-0.5 inline-block transition-all duration-200 font-semibold"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* ── Divider ── */}
        <div className="section-divider mb-8" />

        {/* ── Bottom bar ── */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-5">

          {/* Logo */}
          <Link href="/" id="footer-logo" className="flex items-center gap-2.5 group">
            <img
              src="/logo/stremiotv logo .png"
              alt="StremioTV"
              className="w-7 h-7 object-contain transition-transform duration-300 group-hover:scale-110"
            />
            <span className="text-white font-black text-sm font-display tracking-wide">
              STREMIO<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#e11d48] to-[#f43f5e]">TV</span>
            </span>
          </Link>

          {/* TMDB Attribution */}
          <div className="flex items-center gap-2.5 bg-[#032541]/70 border border-[#032541] px-3 py-1.5 rounded-lg backdrop-blur-sm">
            <svg width="18" height="16" viewBox="0 0 185.04 133.4" fill="none">
              <defs>
                <linearGradient id="tmdb-g" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%"   stopColor="#90cea1" />
                  <stop offset="50%"  stopColor="#3cbec9" />
                  <stop offset="100%" stopColor="#00b3e5" />
                </linearGradient>
              </defs>
              <circle cx="92.52" cy="66.7" r="50" stroke="url(#tmdb-g)" strokeWidth="8" fill="none" />
            </svg>
            <span className="text-white text-[11px] font-bold">TMDB</span>
          </div>

          {/* Theme + copyright */}
          <div className="flex flex-col md:flex-row items-center gap-4">
            <Button
              onPress={toggleTheme}
              variant="ghost"
              size="sm"
              id="footer-theme-btn"
              className="text-[var(--sv-text-muted)] hover:text-white text-xs font-medium"
              aria-label="Toggle theme"
            >
              {theme === 'dark'
                ? <><Sun className="w-3.5 h-3.5" /> Light Mode</>
                : <><Moon className="w-3.5 h-3.5" /> Dark Mode</>
              }
            </Button>

            <div className="flex flex-col items-center md:items-end gap-1">
              <p className="text-[var(--sv-text-dim)] text-[10px] font-medium">
                This product uses the TMDB API but is not endorsed by TMDB.
              </p>
              <p className="text-[var(--sv-red)] text-[10px] font-black uppercase tracking-widest">
                Made with ❤️ by h3y-Sam
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
