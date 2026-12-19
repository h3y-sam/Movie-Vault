'use client';

import Link from 'next/link';
import StremioLogo from '@/components/common/StremioLogo';
import SignatureBadge from '@/components/common/SignatureBadge';
import { useSettingsStore } from '@/store/settingsStore';
import { Sun, Moon, Globe } from 'lucide-react';
import { Button } from '@heroui/react';

const FOOTER_LINKS = [
  {
    title: 'Navigate',
    links: [
      { label: 'Home',      href: '/browse' },
      { label: 'Trending',  href: '/trending' },
      { label: 'Movies',    href: '/movies' },
      { label: 'TV Shows',  href: '/series' },
      { label: 'Networks',  href: '/providers' },
      { label: 'Anime',     href: '/anime' },
    ],
  },
  {
    title: 'Categories',
    links: [
      { label: 'Bollywood',     href: '/movies?lang=hi' },
      { label: 'Hollywood',     href: '/movies' },
      { label: 'K-Drama',       href: '/series' },
      { label: 'Documentaries', href: '/movies' },
    ],
  },
  {
    title: 'Library',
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
      className="relative border-t border-white/10 mt-20 pb-24 md:pb-12 bg-[#070913] text-white overflow-hidden"
    >
      {/* Subtle top glow line */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-[1px] pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(229,9,20,0.5), rgba(124,58,237,0.4), transparent)',
        }}
      />

      <div className="max-w-[1440px] mx-auto px-6 md:px-12 pt-16 pb-8">

        {/* ── Top section: Brand + Links ── */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-10 mb-14">
          {/* Brand block */}
          <div className="col-span-2 md:col-span-3 lg:col-span-1 space-y-4">
            <StremioLogo size="sm" />
            <p className="text-gray-400 text-xs leading-relaxed max-w-xs font-medium">
              Your personal streaming universe. All movies, all series, all in one beautiful place.
            </p>
          </div>

          {/* Link columns */}
          {FOOTER_LINKS.map((section) => (
            <div key={section.title}>
              <h3 className="text-red-500 text-xs font-bold uppercase tracking-wider mb-4">
                {section.title}
              </h3>
              <ul className="space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-gray-400 hover:text-white text-xs font-semibold transition-colors duration-200"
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
        <div className="w-full h-[1px] bg-white/10 mb-8" />

        {/* ── Bottom bar ── */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">

          {/* Consistent Brand Logo */}
          <StremioLogo size="sm" />

          {/* TMDB Attribution */}
          <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 px-3.5 py-1.5 rounded-xl backdrop-blur-md shadow-sm">
            <svg width="20" height="16" viewBox="0 0 185.04 133.4" fill="none">
              <defs>
                <linearGradient id="tmdb-g" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%"   stopColor="#90cea1" />
                  <stop offset="50%"  stopColor="#3cbec9" />
                  <stop offset="100%" stopColor="#00b3e5" />
                </linearGradient>
              </defs>
              <circle cx="92.52" cy="66.7" r="50" stroke="url(#tmdb-g)" strokeWidth="8" fill="none" />
            </svg>
            <span className="text-white text-xs font-bold">TMDB</span>
          </div>

          {/* Theme Toggle + Credits */}
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <Button
              onPress={toggleTheme}
              variant="ghost"
              size="sm"
              id="footer-theme-btn"
              className="text-gray-400 hover:text-white text-xs font-semibold px-3 py-1.5 bg-white/5 border border-white/10 rounded-xl"
              aria-label="Toggle theme"
            >
              {theme === 'dark'
                ? <><Sun className="w-3.5 h-3.5 text-amber-400 mr-1.5" /> Light Mode</>
                : <><Moon className="w-3.5 h-3.5 text-indigo-400 mr-1.5" /> Dark Mode</>
              }
            </Button>

            <div className="text-center sm:text-right space-y-2">
              <p className="text-gray-400 text-[10px] font-medium">
                This product uses TMDB API but is not endorsed or certified by TMDB.
              </p>
              <SignatureBadge name="SACHIN" project="STREMIOTV" className="px-2 py-1 sm:items-end" />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
