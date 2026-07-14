'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Shield,
  Tv2,
  Compass,
  Sparkles,
  Users,
  Layers,
  ChevronDown,
  Play,
  Download,
  Volume2,
  Film,
  Zap,
  Star,
  Check,
  ArrowRight,
} from 'lucide-react';
import { useRouter } from 'next/navigation';

/* ─── Stats data ─── */
const STATS = [
  { value: '50K+', label: 'Titles Available', color: 'text-gradient-red' },
  { value: '12+',  label: 'Backup Servers',   color: 'text-gradient-brand' },
  { value: '99.9%',label: 'Uptime',           color: 'text-gradient-purple' },
  { value: '0',    label: 'Ads. Ever.',        color: 'text-gradient-red' },
];

/* ─── Feature cards ─── */
const FEATURES = [
  {
    icon: Shield,
    title: 'Click Shield™',
    desc: 'Proprietary ad-blocking engine intercepts popups, window-hijacks, and click-redirects before they ever fire — no extensions needed.',
    color: 'text-sv-red',
    bg: 'bg-sv-red/10',
    cardClass: '',
  },
  {
    icon: Tv2,
    title: '12+ Failover Servers',
    desc: 'Intelligent 12-second load checker rotates across 12+ stream sources automatically. 99.9% uptime guaranteed.',
    color: 'text-sv-violet',
    bg: 'bg-sv-violet/10',
    cardClass: 'glass-card-purple',
  },
  {
    icon: Volume2,
    title: 'Dual-Audio Tracks',
    desc: 'Toggle between original English, Hindi Audio, and Japanese tracks. Auto-detected and seamlessly switched.',
    color: 'text-sv-gold',
    bg: 'bg-sv-gold/10',
    cardClass: 'glass-card-gold',
  },
  {
    icon: Users,
    title: 'Watch Together',
    desc: 'Create synchronized rooms and watch in perfect sync with friends. Pause, seek, and react together in real-time.',
    color: 'text-sv-red',
    bg: 'bg-sv-red/10',
    cardClass: '',
  },
  {
    icon: Compass,
    title: 'Otaku & Bollywood Hubs',
    desc: 'Dedicated zones for Japanese anime and Bollywood, sorted dynamically by popularity, rating, and release.',
    color: 'text-sv-violet',
    bg: 'bg-sv-violet/10',
    cardClass: 'glass-card-purple',
  },
  {
    icon: Layers,
    title: 'Smart Watchlist',
    desc: 'Track progress with continue-watching bars. Your history is auto-saved locally — no account required.',
    color: 'text-sv-gold',
    bg: 'bg-sv-gold/10',
    cardClass: 'glass-card-gold',
  },
];

/* ─── FAQ data ─── */
const FAQS = [
  {
    q: 'What is StremioTV (StreamVault)?',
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
  const [isAndroid, setIsAndroid] = useState(false);
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone: boolean }).standalone ||
        document.referrer.includes('android-app://');

      if (isStandalone) {
        router.replace('/browse');
        return;
      }

      const ua = window.navigator.userAgent.toLowerCase();
      setIsAndroid(/android/.test(ua));
    }
  }, [router]);

  return (
    <div className="min-h-screen bg-[var(--sv-bg-primary)] text-[var(--sv-text-primary)] overflow-hidden select-none">

      {/* ── Premium Top Header ── */}
      <header className="relative z-20 w-full max-w-7xl mx-auto px-6 md:px-10 lg:px-16 h-20 flex items-center justify-between pointer-events-auto">
        <Link href="/" className="flex items-center gap-2.5 group">
          <img
            src="/logo/stremiotv logo .png"
            alt="StremioTV Logo"
            className="w-8 h-8 object-contain transition-transform duration-300 group-hover:scale-110"
          />
          <span className="font-black text-lg tracking-tight text-[var(--sv-text-primary)] font-display">
            Stremio
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#e11d48] to-[#f43f5e]">
              TV
            </span>
          </span>
        </Link>

        <Link
          href="/browse"
          className="flex items-center gap-1.5 bg-gradient-to-r from-[#e11d48] to-[#be123c] text-white font-bold text-xs px-4.5 py-2.5 rounded-xl shadow-lg shadow-[#e11d48]/20 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer"
        >
          <span>Launch Portal</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </header>

      {/* ── Ambient Background Orbs ── */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div
          className="bg-orb bg-orb-red"
          style={{ width: 800, height: 600, top: '-10%', left: '40%' }}
        />
        <div
          className="bg-orb bg-orb-purple"
          style={{ width: 600, height: 500, bottom: '10%', left: '-5%' }}
        />
        <div
          className="bg-orb bg-orb-cyan"
          style={{ width: 400, height: 400, top: '40%', right: '-5%' }}
        />
        {/* Grid texture */}
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px),
                              linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      {/* ══════════════ HERO ══════════════ */}
      <section
        ref={heroRef}
        className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 pt-32 pb-24 flex flex-col items-center text-center"
      >
        {/* Release Badge */}
        <div
          className="badge-brand mb-8 animate-fade-in"
          id="hero-badge"
        >
          <Sparkles className="w-3.5 h-3.5" />
          No Ads · No Popups · 100% Free
        </div>

        {/* H1 */}
        <h1
          className="text-5xl sm:text-7xl md:text-8xl font-black tracking-tight leading-[1.06] max-w-5xl mb-6 animate-fade-in-up stagger-1"
          id="hero-headline"
        >
          Stream Everything
          <br />
          <span className="text-gradient-brand">Ad&#8209;Free</span>
        </h1>

        {/* Subtitle */}
        <p
          className="text-[var(--sv-text-secondary)] text-base md:text-xl max-w-2xl mb-10 leading-relaxed animate-fade-in-up stagger-2"
          id="hero-subtitle"
        >
          The ultimate web streaming aggregator. Search thousands of movies, TV series,
          anime, and Bollywood hits with 12+ backup servers, dual-audio tracks, and
          real&#8209;time sync rooms.
        </p>

        {/* CTA Buttons */}
        <div
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16 w-full max-w-sm animate-fade-in-up stagger-3"
          id="hero-cta"
        >
          {isAndroid ? (
            <>
              <a
                href="/stremio-tv.apk"
                download
                id="cta-download-apk"
                className="btn-primary w-full sm:w-auto"
              >
                <Download className="w-4 h-4" />
                Download Android APK
              </a>
              <Link href="/browse" id="cta-stream-browser" className="btn-secondary w-full sm:w-auto">
                <Play className="w-4 h-4 fill-current" />
                Stream in Browser
              </Link>
            </>
          ) : (
            <>
              <Link href="/browse" id="cta-start-streaming" className="btn-primary w-full sm:w-auto">
                <Play className="w-4 h-4 fill-current" />
                Start Streaming Now
              </Link>
              <a
                href="/stremio-tv.apk"
                download
                id="cta-get-apk"
                className="btn-secondary w-full sm:w-auto"
              >
                <Download className="w-4 h-4 text-[var(--sv-red)]" />
                Get Android APK
              </a>
            </>
          )}
        </div>

        {/* ── App Preview Mockup ── */}
        <div
          className="relative w-full max-w-5xl animate-fade-in-up stagger-4"
          id="hero-mockup"
        >
          {/* Glow halo */}
          <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-[var(--sv-red)]/10 via-[var(--sv-violet)]/8 to-transparent blur-2xl pointer-events-none" />

          {/* Frame */}
          <div className="relative rounded-2xl border border-white/[0.07] bg-[var(--sv-bg-card)]/80 p-2 shadow-2xl backdrop-blur-sm">
            {/* Titlebar dots */}
            <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-white/[0.05]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
              <span className="ml-auto text-[10px] text-[var(--sv-text-muted)] font-mono">stremiostv.com/browse</span>
            </div>

            {/* Preview image */}
            <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-black">
              <img
                src="/mockup-backdrop.png"
                alt="StremioTV browse interface preview"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-transparent to-transparent" />

              {/* Content overlay */}
              <div className="absolute inset-0 flex flex-col justify-end p-6 md:p-8 text-left max-w-lg">
                <span className="text-[9px] bg-[var(--sv-red)] text-white font-black px-2 py-0.5 rounded w-fit mb-2 tracking-widest">
                  LIVE PREVIEW
                </span>
                <h3 className="text-lg md:text-2xl font-black text-white mb-1.5 text-shadow-sm">
                  Watch Hindi Dubbed Content Seamlessly
                </h3>
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  StremioTV auto-injects secure overlays to suppress player popups, loading high-quality audio dubs in full definition instantly.
                </p>
              </div>

              {/* Play button overlay */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center animate-pulse-glow hover:scale-110 transition-transform duration-300 cursor-pointer">
                  <Play className="w-6 h-6 text-white fill-white ml-0.5" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Trusted Providers micro-text ── */}
        <p className="mt-8 text-[11px] text-[var(--sv-text-muted)] uppercase tracking-widest animate-fade-in stagger-5">
          Powered by 12+ stream providers · Powered by TMDB
        </p>
      </section>

      {/* ══════════════ STATS ══════════════ */}
      <section className="relative z-10 border-y border-[var(--sv-border)] bg-[var(--sv-bg-card)]/30 backdrop-blur-sm" id="stats-section">
        <div className="sv-container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-0 divide-x divide-[var(--sv-border)]">
            {STATS.map((s, i) => (
              <div key={s.label} className={`py-10 px-6 text-center animate-fade-in stagger-${i + 1}`}>
                <div className={`text-4xl md:text-5xl font-black mb-1 ${s.color}`}>
                  {s.value}
                </div>
                <div className="text-xs text-[var(--sv-text-muted)] font-semibold uppercase tracking-wider">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════ FEATURES ══════════════ */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 py-24" id="features-section">
        {/* Section header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 text-[var(--sv-red)] text-xs font-black uppercase tracking-widest mb-4">
            <Zap className="w-3.5 h-3.5" />
            Why StremioTV
          </div>
          <h2 className="text-3xl md:text-5xl font-black mb-5 leading-tight">
            Built for <span className="text-gradient-brand">Real Streamers</span>
          </h2>
          <p className="text-[var(--sv-text-secondary)] text-sm md:text-base leading-relaxed">
            We solve the biggest frustrations of online streaming: aggressive ads,
            broken players, missing language tracks, and buffering.
          </p>
        </div>

        {/* Cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feat, i) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className={`glass-card ${feat.cardClass} p-7 animate-fade-in-up`}
                style={{ animationDelay: `${i * 0.08}s` }}
              >
                {/* Icon */}
                <div className={`icon-badge ${feat.bg} ${feat.color} mb-5`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold mb-3 text-[var(--sv-text-primary)]">
                  {feat.title}
                </h3>
                <p className="text-sm text-[var(--sv-text-secondary)] leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ══════════════ DIVIDER ══════════════ */}
      <div className="section-divider mx-auto max-w-7xl px-6 md:px-10 lg:px-16" />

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
            {isAndroid ? (
              <a
                href="/stremio-tv.apk"
                download
                id="cta-footer-apk"
                className="btn-primary"
              >
                <Download className="w-4 h-4" />
                Download Android APK
              </a>
            ) : (
              <Link href="/browse" id="cta-footer-launch" className="btn-primary group">
                Launch Web Portal
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
