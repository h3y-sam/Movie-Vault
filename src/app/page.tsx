'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Shield,
  Tv2,
  Compass,
  Users,
  Layers,
  ChevronDown,
  Play,
  Download,
  Volume2,
  Film,
  Star,
  Check,
  ArrowRight,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import StremioLogo from '@/components/common/StremioLogo';
import LogoRevealSplash from '@/components/common/LogoRevealSplash';
import GenreCloudBanner from '@/components/content/GenreCloudBanner';
import { getImageUrl, tmdb } from '@/lib/tmdb';
import { MediaItem } from '@/types/tmdb.types';

/* ─── Stats data ─── */
const CATALOG_LINKS = [
  { value: 'Movies', label: 'New releases and favorites', href: '/movies' },
  { value: 'Series', label: 'Stories to follow', href: '/series' },
  { value: 'Anime', label: 'A world of animation', href: '/anime' },
  { value: 'Live TV', label: 'Channels and sports', href: '/livetv' },
];

/* ─── Feature cards ─── */
const FEATURES = [
  {
    icon: Shield,
    title: 'Click Shield™',
    desc: 'Proprietary ad-blocking engine intercepts popups, window-hijacks, and click-redirects before they ever fire — no extensions needed.',
    color: 'text-sv-red',
  },
  {
    icon: Tv2,
    title: '12+ Failover Servers',
    desc: 'Intelligent 12-second load checker rotates across 12+ stream sources automatically. 99.9% uptime guaranteed.',
    color: 'text-sv-violet',
  },
  {
    icon: Volume2,
    title: 'Dual-Audio Tracks',
    desc: 'Toggle between original English, Hindi Audio, and Japanese tracks. Auto-detected and seamlessly switched.',
    color: 'text-sv-gold',
  },
  {
    icon: Users,
    title: 'Watch Together',
    desc: 'Create synchronized rooms and watch in perfect sync with friends. Pause, seek, and react together in real-time.',
    color: 'text-sv-red',
  },
  {
    icon: Compass,
    title: 'Otaku & Bollywood Hubs',
    desc: 'Dedicated zones for Japanese anime and Bollywood, sorted dynamically by popularity, rating, and release.',
    color: 'text-sv-violet',
  },
  {
    icon: Layers,
    title: 'Smart Watchlist',
    desc: 'Track progress with continue-watching bars. Your history is auto-saved locally — no account required.',
    color: 'text-sv-gold',
  },
];

/* ─── FAQ data ─── */
const FAQS = [
  {
    q: 'What is StremioTV (StremioTV)?',
    a: 'StremioTV is a next-generation streaming aggregator that brings movies, TV series, anime, and Bollywood into one high-fidelity platform. It connects with 12+ failover stream providers for instant access in high resolution — completely free.',
  },
  {
    q: 'How does the built-in Ad & Popup Blocker work?',
    a: 'StremioTV uses a proprietary client-side Click Shield™ system and browser-level window override blockers. It intercepts malicious redirects, popups, and click-hijacks found on 3rd-party media players, ensuring a clean viewing experience.',
  },
  {
    q: 'Do I need a browser extension?',
    a: 'No! Unlike other streaming sites that require uBlock or AdBlock Plus, StremioTV\'s SecurityProvider blocks everything right out of the box — directly within the web app.',
  },
  {
    q: 'What are the failover servers?',
    a: 'When a server is overloaded or goes down, our 12-second automated health checker switches sources dynamically. Server redundancy guarantees 99.9% streaming uptime across 12+ providers.',
  },
  {
    q: 'Are Hindi audio dubs and anime subtitles supported?',
    a: 'Yes! Trending blockbusters, action shows, and series feature Hindi Audio toggles. A dedicated Japanese Otaku zone serves anime fans with accurate subtitle tracks.',
  },
  {
    q: 'How does Watch Together work?',
    a: 'Click "Watch Together" on any detail page to host a sync room. Share the generated code with friends, and everyone\'s playback — seeks, pauses, resumes — syncs in real-time.',
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [featuredItems, setFeaturedItems] = useState<MediaItem[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone: boolean }).standalone ||
        document.referrer.includes('android-app://');

      if (isStandalone) {
        router.replace('/browse');
      }
    }
  }, [router]);

  useEffect(() => {
    let active = true;

    tmdb.getTrending('all', 'week')
      .then((response) => {
        if (active) {
          setFeaturedItems(
            response.results
              .filter((item) => item.poster_path && (!('adult' in item) || !item.adult))
              .slice(0, 3)
          );
        }
      })
      .catch((error: unknown) => {
        console.error('Landing page featured titles failed to load:', error);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[var(--sv-bg-primary)] text-[var(--sv-text-primary)] overflow-x-hidden select-none">
      <LogoRevealSplash />

      {/* ── Premium Top Header ── */}
      <header className="relative z-20 w-full max-w-7xl mx-auto px-6 md:px-10 lg:px-16 h-20 flex items-center justify-between pointer-events-auto">
        <StremioLogo size="md" />

        <Link
          href="/browse"
          className="flex items-center gap-1.5 bg-gradient-to-r from-[#e11d48] to-[#be123c] text-white font-bold text-xs px-4.5 py-2.5 rounded-xl shadow-lg shadow-[#e11d48]/20 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer"
        >
          <span>Launch Portal</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </header>

      {/* ══════════════ HERO ══════════════ */}
      <section
        className="relative z-10 grid min-h-[min(680px,calc(100svh-5rem))] w-full max-w-7xl grid-cols-1 items-center gap-12 px-6 py-14 sm:px-8 md:px-10 md:py-20 lg:grid-cols-[1fr_0.9fr] lg:gap-16 lg:px-16"
      >
        <div className="relative">
          <p className="mb-6 flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[var(--sv-text-secondary)]">
            <span className="h-px w-8 bg-[var(--sv-red)]" />
            A BETTER WAY TO FIND YOUR NEXT WATCH
          </p>
          <h1
            className="mb-6 max-w-3xl text-5xl font-bold leading-[1.02] tracking-[-0.045em] sm:text-6xl md:text-7xl"
            id="hero-headline"
          >
            Stories worth
            <br className="hidden sm:block" /> staying in for.
          </h1>
          <p
            className="mb-9 max-w-xl text-base leading-7 text-[var(--sv-text-secondary)] md:text-lg"
            id="hero-subtitle"
          >
            Find movies, series, anime, and live TV in one place. Pick a title,
            choose a stream, and settle in.
          </p>

          <div
            className="mb-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
            id="hero-cta"
          >
            <Link
              href="/browse"
              id="cta-start-streaming"
              className="btn-primary min-h-12 w-full justify-center whitespace-nowrap px-6 sm:w-auto"
            >
              <Play className="h-4 w-4 fill-current" />
              Explore catalog
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="https://github.com/h3y-sam/Movie-Vault/releases/latest/download/stremio-tv-mobile.apk"
              id="cta-download-apk"
              className="btn-secondary min-h-12 w-full justify-center whitespace-nowrap px-6 sm:w-auto"
            >
              <Download className="h-4 w-4" />
              Download Android app
            </a>
          </div>

          <p className="text-xs text-[var(--sv-text-muted)]">
            Movies · Series · Anime · Live TV
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-xl lg:mx-0">
          <div className="absolute -inset-8 -z-10 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(225,29,72,0.13),transparent_68%)]" />
          <div className="overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#0a0b10] p-5 shadow-[0_32px_100px_rgba(0,0,0,0.45)] sm:p-7">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--sv-text-muted)]">
                  THE NIGHT’S PICKS
                </p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-white">
                  Find your next favorite
                </h2>
              </div>
              <Link
                href="/trending"
                className="shrink-0 text-xs font-semibold text-neutral-300 transition-colors hover:text-white"
              >
                Trending <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
              </Link>
            </div>

            {featuredItems.length > 0 ? (
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {featuredItems.map((item, index) => {
                  const mediaType = 'title' in item ? 'movie' : 'tv';
                  const title = 'title' in item ? item.title : item.name;

                  return (
                    <Link
                      key={item.id}
                      href={`/detail/${mediaType}/${item.id}`}
                      className={`group relative overflow-hidden rounded-xl bg-[#17191f] transition-transform duration-300 hover:-translate-y-1 ${
                        index === 1 ? 'sm:-translate-y-3 sm:hover:-translate-y-4' : ''
                      }`}
                    >
                      <Image
                        src={getImageUrl(item.poster_path, 'w342')}
                        alt={title}
                        width={342}
                        height={513}
                        unoptimized
                        className="aspect-[2/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent px-2.5 pb-3 pt-10 sm:px-3.5">
                        <p className="line-clamp-1 text-xs font-semibold text-white sm:text-sm">
                          {title}
                        </p>
                        <p className="mt-1 text-[10px] text-white/65">
                          {mediaType === 'movie' ? 'Film' : 'Series'}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="flex aspect-[1.6/1] items-end rounded-xl bg-[linear-gradient(145deg,#191b22,#0d0e13_65%)] p-5">
                <p className="max-w-xs text-sm leading-6 text-neutral-400">
                  A handpicked mix of movies, series, and new discoveries—ready when you are.
                </p>
              </div>
            )}

            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-[11px] text-neutral-400">
              <span>One place for your next watch</span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Updated weekly
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════ CATALOG SHORTCUTS ══════════════ */}
      <section className="relative z-10 border-y border-white/10 bg-white/[0.02]" id="catalog-section">
        <div className="sv-container">
          <div className="grid grid-cols-2 divide-x divide-white/10 md:grid-cols-4">
            {CATALOG_LINKS.map((item) => (
              <Link
                key={item.value}
                href={item.href}
                className="group py-7 pl-4 pr-3 transition-colors hover:bg-white/[0.03] sm:px-6 md:py-8"
              >
                <span className="block text-lg font-semibold tracking-tight text-white transition-colors group-hover:text-rose-300 md:text-xl">
                  {item.value}
                </span>
                <span className="mt-1 block text-xs text-[var(--sv-text-muted)]">
                  {item.label}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════ FEATURES ══════════════ */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 py-20 sm:px-8 md:px-10 md:py-24 lg:px-16" id="features-section">
        {/* Section header */}
        <div className="mb-12 grid gap-5 md:grid-cols-[1fr_0.7fr] md:items-end">
          <div>
            <p className="mb-3 text-xs font-semibold tracking-[0.14em] text-[var(--sv-red)]">
              MADE FOR THE WAY YOU WATCH
            </p>
            <h2 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
            Less searching. <span className="text-[var(--sv-text-secondary)]">More settling in.</span>
          </h2>
          </div>
          <p className="text-[var(--sv-text-secondary)] text-sm md:text-base leading-relaxed">
            Pick a title, find a stream, and keep the things you want to watch close at hand.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-x-10 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <article
                key={feat.title}
                className="border-t border-white/10 py-6"
              >
                <div className="mb-3 flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${feat.color}`} aria-hidden="true" />
                  <h3 className="text-base font-semibold text-[var(--sv-text-primary)]">
                    {feat.title}
                  </h3>
                </div>
                <p className="max-w-md text-sm leading-6 text-[var(--sv-text-secondary)]">
                  {feat.desc}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* ══════════════ DIVIDER ══════════════ */}
      <div className="section-divider mx-auto max-w-7xl px-6 md:px-10 lg:px-16" />

      {/* ══════════════ WE LOVE THIS - GENRE CLOUD MARQUEE ══════════════ */}
      <GenreCloudBanner />

      {/* ══════════════ FAQ ══════════════ */}
      <section
        className="relative z-10 max-w-4xl mx-auto px-6 md:px-10 py-24"
        id="faq-section"
      >
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 text-[var(--sv-text-muted)] text-xs font-black uppercase tracking-widest mb-4">
            <Star className="w-3.5 h-3.5 text-sv-gold" />
            FAQ
          </div>
          <h2 className="text-3xl md:text-5xl font-black mb-4">
            Questions? <span className="text-gradient-red">Answered.</span>
          </h2>
          <p className="text-sm text-[var(--sv-text-muted)]">
            Everything you need to know about streaming on StremioTV.
          </p>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = activeFaq === idx;
            return (
              <div
                key={idx}
                className={`faq-item ${isOpen ? 'active' : ''}`}
              >
                <button
                  id={`faq-btn-${idx}`}
                  onClick={() => setActiveFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between p-5 text-left font-bold text-sm md:text-base text-[var(--sv-text-primary)] hover:bg-white/[0.03] transition-colors cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[var(--sv-text-muted)] transition-transform duration-300 ml-4 shrink-0 ${
                      isOpen ? 'rotate-180 text-sv-red' : ''
                    }`}
                  />
                </button>
                <div
                  className={`transition-all duration-300 ease-in-out overflow-hidden ${
                    isOpen ? 'max-h-60 opacity-100' : 'max-h-0 opacity-0'
                  }`}
                >
                  <div className="border-t border-[var(--sv-border)]" />
                  <p className="px-5 py-4 text-xs md:text-sm text-[var(--sv-text-secondary)] leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ══════════════ CTA FOOTER ══════════════ */}
      <section
        className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 pb-28"
        id="cta-section"
      >
        <div className="relative rounded-3xl overflow-hidden">
          {/* Background gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-[var(--sv-bg-card)] via-[var(--sv-bg-elevated)] to-[var(--sv-bg-card)]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--sv-red)]/[0.06] via-transparent to-[var(--sv-violet)]/[0.06]" />
          {/* Border */}
          <div className="absolute inset-0 rounded-3xl border border-white/[0.06]" style={{ animation: 'border-glow-pulse 4s ease-in-out infinite' }} />

          {/* Content */}
          <div className="relative flex flex-col items-center text-center p-12 md:p-20">
            {/* Film icon with glow */}
            <div className="w-16 h-16 rounded-2xl bg-[var(--sv-red)]/10 flex items-center justify-center mb-8 animate-float">
              <Film className="w-8 h-8 text-[var(--sv-red)]" />
            </div>

            <h2 className="text-3xl md:text-5xl font-black mb-5 max-w-2xl leading-tight">
              Ready for Seamless{' '}
              <span className="text-gradient-brand">Streaming?</span>
            </h2>

            <p className="text-sm md:text-base text-[var(--sv-text-secondary)] max-w-md mb-10 leading-relaxed">
              Join thousands of users enjoying ad-free movies, TV shows, and anime today — no account, no payment, no limits.
            </p>

            {/* Feature checkmarks */}
            <div className="flex flex-wrap justify-center gap-4 mb-10 text-xs font-semibold text-[var(--sv-text-secondary)]">
              {['No registration', 'No subscription', 'No ads', 'Always free'].map(f => (
                <span key={f} className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[var(--sv-red)]" />
                  {f}
                </span>
              ))}
            </div>

            {/* CTA */}
            <Link href="/browse" id="cta-footer-launch" className="btn-primary group">
              Launch Web Portal
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
