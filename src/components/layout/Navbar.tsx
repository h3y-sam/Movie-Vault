'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search,
  Menu,
  X,
  Sun,
  Moon,
  User,
  Download,
  Check,
  Home,
  Film,
  Tv,
  Sparkles,
  Globe,
  Radio,
  Bookmark,
} from 'lucide-react';
import { NAV_LINKS } from '@/lib/constants';
import { useSettingsStore } from '@/store/settingsStore';
import UserStatsModal from '@/components/profile/UserStatsModal';
import { Button, Dropdown, Header, Label, Separator } from '@heroui/react';

const NAV_ICONS: Record<string, any> = {
  '/browse': Home,
  '/movies': Film,
  '/series': Tv,
  '/anime': Sparkles,
  '/bollywood': Globe,
  '/livetv': Radio,
  '/watchlist': Bookmark,
};

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  const router = useRouter();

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

  /* Lock body scroll when mobile drawer is open */
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setMobileMenuOpen(false);
      setSearchQuery('');
    }
  };

  /* Hidden on landing and full-screen watch party rooms */
  if (pathname === '/' || pathname.startsWith('/room')) return null;

  return (
    <>
      <nav
        id="main-navbar"
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'navbar-blur shadow-[0_1px_40px_rgba(0,0,0,0.5)] bg-[#07091a]/85 backdrop-blur-xl border-b border-white/10'
            : 'bg-transparent border-b border-transparent'
        }`}
        style={{ height: 'var(--sv-navbar-height)' }}
      >
        <div className="flex items-center justify-between h-full px-4 sm:px-6 md:px-10 lg:px-16 max-w-[1536px] mx-auto">
          {/* ── Logo ── */}
          <Link
            href="/"
            id="navbar-logo"
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <img
              src="/logo/stremiotv logo .png"
              alt="StremioTV Logo"
              className="w-7 h-7 sm:w-8 sm:h-8 object-contain transition-transform duration-300 group-hover:scale-110"
            />
            <span className="font-black text-base sm:text-lg tracking-tight text-[var(--sv-text-primary)] font-display">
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
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Desktop Search */}
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex items-center"
              id="navbar-search-form"
            >
              <div className="relative flex items-center rounded-xl overflow-hidden w-52 focus-within:w-64 transition-all duration-300 bg-[var(--sv-border)] hover:bg-[var(--sv-border-hover)] border border-[var(--sv-border)] focus-within:border-[var(--sv-red)]/40 px-2 py-1">
                <Search className="w-3.5 h-3.5 text-[var(--sv-text-muted)] ml-1 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search titles..."
                  id="navbar-search-input"
                  className="bg-transparent text-[12px] text-white px-2 py-1 w-full outline-none border-none placeholder:text-[var(--sv-text-muted)] font-medium"
                />
              </div>
            </form>

            {/* Mobile Search Toggle */}
            <div className="md:hidden relative">
              {searchOpen ? (
                <form onSubmit={handleSearchSubmit} className="flex items-center">
                  <div className="flex items-center bg-[var(--sv-bg-card)] border border-[var(--sv-border)] rounded-full overflow-hidden animate-slide-in-right px-2">
                    <Search className="w-3.5 h-3.5 text-[var(--sv-text-muted)] ml-1 shrink-0" />
                    <input
                      ref={searchRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search..."
                      id="mobile-search-input"
                      className="bg-transparent text-xs text-white px-2 py-1 w-36 sm:w-44 outline-none border-none placeholder:text-[var(--sv-text-muted)]"
                    />
                    <Button
                      isIconOnly
                      size="sm"
                      variant="ghost"
                      onPress={() => { setSearchOpen(false); setSearchQuery(''); }}
                      className="p-1 text-[var(--sv-text-muted)] hover:text-[var(--sv-text-primary)]"
                      aria-label="Close search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </form>
              ) : (
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  onPress={() => setSearchOpen(true)}
                  id="mobile-search-btn"
                  className="p-2 text-[var(--sv-text-secondary)] hover:text-white"
                  aria-label="Open search"
                >
                  <Search className="w-4.5 h-4.5" />
                </Button>
              )}
            </div>

            {/* Movie Buff Stats & Badges Trigger */}
            <UserStatsModal />

            {/* Adult / Kids Mode Quick Switcher Button */}
            <button
              onClick={() => setActiveProfile(activeProfile === 'Kids' ? 'Adult' : 'Kids')}
              id="navbar-kids-switcher"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-black transition-all cursor-pointer shadow-md active:scale-95 shrink-0 ${
                kidsMode
                  ? 'bg-gradient-to-r from-emerald-500/25 via-teal-500/20 to-emerald-600/25 border-emerald-500/50 text-emerald-300 shadow-emerald-950/40'
                  : 'bg-white/5 border-white/10 text-gray-300 hover:text-white hover:bg-white/10'
              }`}
              title={kidsMode ? "Switch to Adult Mode" : "Switch to Kids Mode"}
            >
              {kidsMode ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span>🧒 Kids Mode</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-[var(--sv-red)] shrink-0" />
                  <span>Adult</span>
                </>
              )}
            </button>

            {/* Theme Toggle Button */}
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              onPress={toggleTheme}
              id="navbar-theme-toggle"
              className="hidden md:flex text-[var(--sv-text-secondary)] hover:text-white hover:bg-white/[0.06]"
              aria-label="Toggle theme"
            >
              {theme === 'dark'
                ? <Sun className="w-4 h-4" />
                : <Moon className="w-4 h-4" />
              }
            </Button>

            {/* Profile Dropdown */}
            <Dropdown>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                id="navbar-profile-btn"
                className="rounded-full p-0 min-w-0 w-8 h-8 flex items-center justify-center cursor-pointer"
                aria-label="Profile menu"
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
              </Button>
              <Dropdown.Popover className="min-w-[210px] z-50">
                <Dropdown.Menu
                  onAction={(key) => {
                    const actionKey = String(key);
                    if (actionKey === 'profile-adult') setActiveProfile('Adult');
                    else if (actionKey === 'profile-kids') setActiveProfile('Kids');
                    else if (actionKey === 'theme-toggle') toggleTheme();
                    else if (actionKey === 'install-app') handleInstallClick();
                  }}
                  className="bg-[var(--sv-bg-card)] border border-white/[0.08] shadow-2xl rounded-2xl p-1.5 backdrop-blur-xl"
                >
                  <Dropdown.Section>
                    <Header className="px-3 py-2 text-xs font-bold text-white">
                      Profiles
                      <span className="block text-[10px] font-normal text-[var(--sv-text-muted)] mt-0.5">
                        Mode: {kidsMode ? 'Kids Zone 🧒' : 'Standard View'}
                      </span>
                    </Header>
                    <Dropdown.Item id="profile-adult" textValue="Adult View" className="rounded-xl px-3 py-2 text-xs text-[var(--sv-text-secondary)] hover:text-white hover:bg-white/[0.06] cursor-pointer">
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-2.5">
                          <div className="w-5 h-5 rounded-full bg-gradient-to-br from-[var(--sv-red)] to-[#f43f5e] flex items-center justify-center text-[8px] text-white font-black">
                            A
                          </div>
                          <Label className="text-xs">Adult View</Label>
                        </div>
                        {activeProfile === 'Adult' && <Check className="w-3.5 h-3.5 text-[var(--sv-red)]" />}
                      </div>
                    </Dropdown.Item>
                    <Dropdown.Item id="profile-kids" textValue="Kids View" className="rounded-xl px-3 py-2 text-xs text-[var(--sv-text-secondary)] hover:text-white hover:bg-white/[0.06] cursor-pointer">
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-2.5">
                          <div className="w-5 h-5 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-[8px] text-white font-black">
                            K
                          </div>
                          <Label className="text-xs">Kids View</Label>
                        </div>
                        {activeProfile === 'Kids' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                    </Dropdown.Item>
                  </Dropdown.Section>

                  <Separator className="my-1 border-white/[0.06]" />

                  <Dropdown.Section>
                    <Dropdown.Item id="theme-toggle" textValue="Toggle Theme" className="rounded-xl px-3 py-2 text-xs text-[var(--sv-text-secondary)] hover:text-white hover:bg-white/[0.06] cursor-pointer">
                      <div className="flex items-center justify-between w-full">
                        <Label className="text-xs">Theme</Label>
                        <span className="text-[11px] text-[var(--sv-text-muted)] font-semibold">{theme === 'dark' ? '☀️ Light' : '🌙 Dark'}</span>
                      </div>
                    </Dropdown.Item>

                    {isInstallable && (
                      <Dropdown.Item id="install-app" textValue="Install App" className="rounded-xl px-3 py-2 text-xs text-emerald-400 hover:bg-white/[0.06] cursor-pointer font-bold">
                        <div className="flex items-center justify-between w-full">
                          <Label className="text-xs text-emerald-400 font-bold">Install Desktop App</Label>
                          <span>📥</span>
                        </div>
                      </Dropdown.Item>
                    )}
                  </Dropdown.Section>
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown>

            {/* Mobile Menu Toggle Button */}
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              onPress={() => setMobileMenuOpen(!mobileMenuOpen)}
              id="mobile-menu-toggle"
              className="lg:hidden p-2 text-[var(--sv-text-secondary)] hover:text-white rounded-lg hover:bg-white/[0.06]"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>
      </nav>

      {/* ── Mobile Drawer Backdrop & Drawer ── */}
      {mobileMenuOpen && (
        <>
          <div
            className="lg:hidden fixed inset-0 z-40 bg-black/70 backdrop-blur-md transition-opacity duration-300"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <div
            id="mobile-menu-drawer"
            className="lg:hidden fixed top-[var(--sv-navbar-height)] left-0 right-0 z-40 border-b border-white/10 max-h-[calc(100vh-var(--sv-navbar-height))] overflow-y-auto shadow-2xl bg-[#0c0f1e]/95 backdrop-blur-2xl animate-fade-in-down"
          >
            <div className="py-4 px-5 space-y-1.5 pb-8">
              {/* Mobile search input inside drawer */}
              <form onSubmit={handleSearchSubmit} className="mb-3">
                <div className="flex items-center bg-white/[0.06] border border-white/10 rounded-xl overflow-hidden w-full px-3.5 py-1.5 focus-within:border-[var(--sv-red)]/50 transition-colors">
                  <Search className="w-4 h-4 text-[var(--sv-text-muted)] shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search movies, series, anime..."
                    className="bg-transparent text-sm text-white px-3 w-full outline-none border-none placeholder:text-[var(--sv-text-muted)] font-medium"
                  />
                </div>
              </form>

              {/* Nav links with icons */}
              {NAV_LINKS.map((link) => {
                const IconComponent = NAV_ICONS[link.href] || Home;
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    id={`mobile-nav-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                    className={`flex items-center gap-3 py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
                      isActive
                        ? 'text-white bg-gradient-to-r from-[var(--sv-red)]/20 to-transparent border border-[var(--sv-red)]/30 font-bold'
                        : 'text-[var(--sv-text-secondary)] hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    <IconComponent
                      className={`w-4 h-4 ${isActive ? 'text-[var(--sv-red)]' : 'text-[var(--sv-text-muted)]'}`}
                    />
                    <span>{link.label}</span>
                  </Link>
                );
              })}

              {/* Mobile settings */}
              <div className="border-t border-white/10 pt-4 mt-3">
                <p className="text-[10px] text-[var(--sv-text-muted)] font-bold uppercase tracking-widest px-4 mb-2">
                  Profile & Settings
                </p>

                <Button
                  id="mobile-profile-toggle"
                  variant="ghost"
                  onPress={() => setActiveProfile(activeProfile === 'Adult' ? 'Kids' : 'Adult')}
                  className="w-full flex items-center justify-between py-3 px-4 rounded-xl text-sm text-[var(--sv-text-secondary)] hover:text-white hover:bg-white/[0.04]"
                >
                  <span className="flex items-center gap-2.5">
                    <User className="w-4 h-4 text-[var(--sv-text-muted)]" />
                    Active Mode
                  </span>
                  <span
                    className={`text-[10px] px-2.5 py-0.5 rounded-full font-black text-white ${
                      activeProfile === 'Kids' ? 'bg-emerald-500' : 'bg-[var(--sv-red)]'
                    }`}
                  >
                    {activeProfile.toUpperCase()}
                  </span>
                </Button>

                <Button
                  id="mobile-theme-toggle"
                  variant="ghost"
                  onPress={() => toggleTheme()}
                  className="w-full flex items-center justify-between py-3 px-4 rounded-xl text-sm text-[var(--sv-text-secondary)] hover:text-white hover:bg-white/[0.04]"
                >
                  <span className="flex items-center gap-2.5">
                    {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-400" />}
                    Theme
                  </span>
                  <span className="text-xs font-bold text-white">
                    {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
                  </span>
                </Button>

                {isInstallable && (
                  <Button
                    id="mobile-install-app"
                    variant="ghost"
                    onPress={() => { handleInstallClick(); setMobileMenuOpen(false); }}
                    className="w-full flex items-center justify-between py-3 px-4 rounded-xl text-sm text-emerald-400 hover:text-emerald-300 hover:bg-white/[0.04] font-bold"
                  >
                    <span className="flex items-center gap-2.5">
                      <Download className="w-4 h-4" />
                      Install App
                    </span>
                    <span>📥</span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
