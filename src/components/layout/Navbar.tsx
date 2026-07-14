'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search, Menu, X, Sun, Moon, User, Download } from 'lucide-react';
import { NAV_LINKS } from '@/lib/constants';
import { useSettingsStore } from '@/store/settingsStore';

export default function Navbar() {
  const [isScrolled, setIsScrolled]       = useState(false);
  const [searchOpen, setSearchOpen]       = useState(false);
  const [searchQuery, setSearchQuery]     = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen]     = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const pathname  = usePathname();
  const router    = useRouter();

  const { theme, toggleTheme, activeProfile, kidsMode, setActiveProfile } = useSettingsStore();

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstallable(false);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`PWA install choice outcome: ${outcome}`);
    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  /* Sync theme to root class */
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (searchOpen && searchRef.current) searchRef.current.focus();
  }, [searchOpen]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery('');
    }
  };

  /* Hidden on landing */
  if (pathname === '/') return null;

  return (
    <>
      <nav
        id="main-navbar"
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'navbar-blur shadow-[0_1px_40px_rgba(0,0,0,0.4)]'
            : 'bg-transparent border-b border-transparent'
        }`}
        style={{ height: 'var(--sv-navbar-height)' }}
      >
        <div
          className="flex items-center justify-between h-full px-6 md:px-10 lg:px-16"
        >
          {/* ── Logo ── */}
          <Link
            href="/"
            id="navbar-logo"
            className="flex items-center gap-2.5 shrink-0 group"
          >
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
            {kidsMode && (
              <span className="bg-emerald-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded leading-none">
                KIDS
              </span>
            )}
          </Link>

          {/* ── Desktop Nav Links ── */}
          <div className="hidden lg:flex items-center gap-7 ml-10">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  id={`nav-link-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                  className={`relative py-1 text-[13px] font-semibold tracking-wide transition-colors duration-200 hover:text-[var(--sv-text-primary)] flex flex-col items-center ${
                    isActive ? 'text-[var(--sv-text-primary)] font-bold' : 'text-[var(--sv-text-secondary)]'
                  }`}
                >
                  <span>{link.label}</span>
                  {isActive && <span className="nav-link-indicator" />}
                </Link>
              );
            })}
          </div>

          {/* ── Right Controls ── */}
          <div className="flex items-center gap-3">

            {/* Desktop Search */}
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex items-center"
              id="navbar-search-form"
            >
              <div className="flex items-center rounded-xl overflow-hidden w-56 focus-within:w-64 transition-all duration-300 bg-[var(--sv-border)] hover:bg-[var(--sv-border-hover)] border border-[var(--sv-border)] focus-within:border-[var(--sv-red)]/40">
                <Search className="w-3.5 h-3.5 text-[var(--sv-text-muted)] ml-3 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search titles..."
                  id="navbar-search-input"
                  className="bg-transparent text-[12px] text-[var(--sv-text-primary)] px-3 py-2 w-full outline-none placeholder:text-[var(--sv-text-muted)] font-medium"
                />
              </div>
            </form>

            {/* Mobile Search Toggle */}
            <div className="md:hidden relative">
              {searchOpen ? (
                <form onSubmit={handleSearchSubmit} className="flex items-center">
                  <div className="flex items-center bg-[var(--sv-bg-card)] border border-[var(--sv-border)] rounded-full overflow-hidden animate-slide-in-right">
                    <Search className="w-3.5 h-3.5 text-[var(--sv-text-muted)] ml-3" />
                    <input
                      ref={searchRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search..."
                      id="mobile-search-input"
                      className="bg-transparent text-xs text-[var(--sv-text-primary)] px-3 py-1.5 w-32 outline-none placeholder:text-[var(--sv-text-muted)]"
                    />
                    <button
                      type="button"
                      onClick={() => { setSearchOpen(false); setSearchQuery(''); }}
                      className="px-2 py-1.5 text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)] transition-colors"
                      aria-label="Close search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  onClick={() => setSearchOpen(true)}
                  id="mobile-search-btn"
                  className="p-2 text-[var(--sv-text-secondary)] hover:text-white transition-colors cursor-pointer"
                  aria-label="Open search"
                >
                  <Search className="w-4.5 h-4.5" />
                </button>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              id="navbar-theme-toggle"
              className="hidden md:flex p-2 rounded-lg text-[var(--sv-text-secondary)] hover:text-white hover:bg-white/[0.06] transition-all duration-200 cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === 'dark'
                ? <Sun className="w-4 h-4" />
                : <Moon className="w-4 h-4" />
              }
            </button>

            {/* Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                id="navbar-profile-btn"
                className="flex items-center cursor-pointer"
                aria-label="Profile menu"
                aria-expanded={profileOpen}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs text-white shadow-lg bg-gradient-to-br transition-all duration-300 ring-2 ring-transparent hover:ring-white/20 ${
                    activeProfile === 'Kids'
                      ? 'from-emerald-400 to-teal-500'
                      : 'from-[#e11d48] to-[#f43f5e]'
                  }`}
                >
                  {activeProfile[0].toUpperCase()}
                </div>
              </button>

              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
                  <div
                    id="profile-dropdown"
                    className="absolute right-0 mt-2 w-52 rounded-2xl border border-white/[0.06] shadow-2xl z-20 py-1.5 animate-scale-in overflow-hidden"
                    style={{
                      background: 'var(--sv-bg-glass)',
                      backdropFilter: 'blur(var(--sv-glass-blur))',
                    }}
                  >
                    {/* Header */}
                    <div className="px-4 py-3 border-b border-white/[0.06]">
                      <p className="font-bold text-white text-sm">Profiles</p>
                      <p className="text-[10px] text-[var(--sv-text-muted)] mt-0.5">
                        Mode: {kidsMode ? 'Kids Zone 🧒' : 'Standard View'}
                      </p>
                    </div>

                    {/* Profile switcher */}
                    <div className="py-1.5">
                      {(['Adult', 'Kids'] as const).map((profile) => (
                        <button
                          key={profile}
                          id={`profile-${profile.toLowerCase()}`}
                          onClick={() => { setActiveProfile(profile); setProfileOpen(false); }}
                          className={`w-full text-left px-4 py-2 hover:bg-white/[0.05] flex items-center gap-2.5 cursor-pointer text-xs transition-colors ${
                            activeProfile === profile
                              ? profile === 'Kids' ? 'text-emerald-400 font-bold' : 'text-[var(--sv-red)] font-bold'
                              : 'text-[var(--sv-text-secondary)]'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 rounded-full bg-gradient-to-br flex items-center justify-center text-[8px] text-white font-black ${
                              profile === 'Kids'
                                ? 'from-emerald-400 to-teal-500'
                                : 'from-[var(--sv-red)] to-[#f43f5e]'
                            }`}
                          >
                            {profile[0]}
                          </div>
                          <span>{profile} View</span>
                          {activeProfile === profile && (
                            <span className="ml-auto w-1.5 h-1.5 rounded-full bg-current" />
                          )}
                        </button>
                      ))}
                    </div>

                    <div className="border-t border-white/[0.06] my-1" />

                    {/* Theme toggle in dropdown */}
                    <button
                      onClick={() => { toggleTheme(); setProfileOpen(false); }}
                      id="profile-theme-btn"
                      className="w-full text-left px-4 py-2 hover:bg-white/[0.05] text-[var(--sv-text-secondary)] hover:text-white flex items-center justify-between cursor-pointer text-xs font-medium transition-colors"
                    >
                      <span>Theme</span>
                      <span>{theme === 'dark' ? '☀️ Light' : '🌙 Dark'}</span>
                    </button>

                    {isInstallable && (
                      <>
                        <div className="border-t border-white/[0.06] my-1" />
                        <button
                          onClick={() => { handleInstallClick(); setProfileOpen(false); }}
                          id="profile-install-btn"
                          className="w-full text-left px-4 py-2 hover:bg-white/[0.05] text-emerald-400 hover:text-emerald-300 flex items-center justify-between cursor-pointer text-xs font-bold transition-colors"
                        >
                          <span>Install Desktop App</span>
                          <span>📥</span>
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <button
              className="lg:hidden p-2 text-[var(--sv-text-secondary)] hover:text-white transition-colors cursor-pointer rounded-lg hover:bg-white/[0.06]"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              id="mobile-menu-toggle"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </nav>

      {/* ── Mobile Drawer ── */}
      {mobileMenuOpen && (
        <div
          id="mobile-menu-drawer"
          className="lg:hidden fixed top-[var(--sv-navbar-height)] left-0 right-0 z-40 border-b border-white/[0.05] animate-fade-in-down max-h-[85vh] overflow-y-auto shadow-2xl"
          style={{
            background: 'var(--sv-bg-glass)',
            backdropFilter: 'blur(var(--sv-glass-blur))',
          }}
        >
          <div className="py-4 px-6 space-y-1">
            {/* Mobile search */}
            <form onSubmit={handleSearchSubmit} className="mb-4">
              <div className="flex items-center bg-white/[0.06] border border-white/[0.06] rounded-xl overflow-hidden w-full px-3.5 py-2">
                <Search className="w-3.5 h-3.5 text-[var(--sv-text-muted)] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search titles..."
                  className="bg-transparent text-sm text-white px-3 w-full outline-none placeholder:text-[var(--sv-text-muted)]"
                />
              </div>
            </form>

            {/* Nav links */}
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                id={`mobile-nav-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                className={`block py-3 px-4 rounded-xl text-sm font-semibold transition-colors ${
                  pathname === link.href
                    ? 'text-white bg-white/[0.07] border border-white/[0.06]'
                    : 'text-[var(--sv-text-secondary)] hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                {link.label}
              </Link>
            ))}

            {/* Mobile settings */}
            <div className="border-t border-white/[0.05] pt-3 mt-3">
              <p className="text-[9px] text-[var(--sv-text-muted)] font-bold uppercase tracking-widest px-4 mb-2">
                Profile & Settings
              </p>

              <button
                id="mobile-profile-toggle"
                onClick={() => setActiveProfile(activeProfile === 'Adult' ? 'Kids' : 'Adult')}
                className="w-full flex items-center justify-between py-2.5 px-4 rounded-xl text-sm text-[var(--sv-text-secondary)] hover:text-white hover:bg-white/[0.04] cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5" />
                  Active Profile
                </span>
                <span
                  className={`text-[9px] px-2 py-0.5 rounded font-black text-white ${
                    activeProfile === 'Kids' ? 'bg-emerald-500' : 'bg-[var(--sv-red)]'
                  }`}
                >
                  {activeProfile.toUpperCase()}
                </span>
              </button>

              <button
                id="mobile-theme-toggle"
                onClick={() => toggleTheme()}
                className="w-full flex items-center justify-between py-2.5 px-4 rounded-xl text-sm text-[var(--sv-text-secondary)] hover:text-white hover:bg-white/[0.04] cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2">
                  {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  Theme
                </span>
                <span className="text-xs font-semibold text-white">
                  {theme === 'dark' ? '🌙 Dark' : '☀️ Light'}
                </span>
              </button>

              {isInstallable && (
                <button
                  id="mobile-install-app"
                  onClick={() => { handleInstallClick(); setMobileMenuOpen(false); }}
                  className="w-full flex items-center justify-between py-2.5 px-4 rounded-xl text-sm text-emerald-400 hover:text-emerald-300 hover:bg-white/[0.04] cursor-pointer font-bold transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Download className="w-3.5 h-3.5" />
                    Install App
                  </span>
                  <span>📥</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
