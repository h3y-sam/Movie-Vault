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
  Flame,
  Film,
  Tv,
  Castle,
  Tv2,
  Trophy,
  Gamepad2,
  Sparkles,
  Globe,
  Radio,
  Bookmark,
  ChevronDown,
} from 'lucide-react';
import { useDynamicNavLinks } from '@/hooks/useDynamicNavLinks';
import { useSettingsStore } from '@/store/settingsStore';
import StremioLogo from '@/components/common/StremioLogo';
import UserStatsModal from '@/components/profile/UserStatsModal';
import { Button, Dropdown, Header, Label, Separator } from '@heroui/react';

const NAV_ITEM_ICONS: Record<string, any> = {
  'Home': Home,
  'Trending': Flame,
  'Movies': Film,
  'TV Shows': Tv,
  'Networks': Globe,
  'Anime': Castle,
  'Live TV': Tv2,
  'Sports': Trophy,
  'Games': Gamepad2,
};

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const { theme, toggleTheme, activeProfile, kidsMode, setActiveProfile } = useSettingsStore();
  const { coreLinks, genreLinks } = useDynamicNavLinks();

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
        style={{ height: 'clamp(58px, 14vw, var(--sv-navbar-height))' }}
      >
        <div className="flex items-center justify-between h-full px-3 sm:px-6 md:px-10 lg:px-12 max-w-[1536px] mx-auto gap-2 sm:gap-4">
          {/* ── Left: menu + logo ── */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              onPress={() => setMobileMenuOpen(!mobileMenuOpen)}
              id="mobile-menu-toggle"
              className="lg:hidden p-2 min-w-10 min-h-10 text-[var(--sv-text-secondary)] hover:text-white rounded-lg hover:bg-white/[0.06]"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
            <div className="shrink-0 origin-left scale-[0.88] sm:scale-100">
              <StremioLogo kidsMode={kidsMode} size="md" />
            </div>
          </div>

          {/* ── Floating Minimal Navigation Bar ── */}
          <nav className="hidden xl:flex items-center p-1 rounded-full bg-white/[0.04] backdrop-blur-xl border border-white/[0.08] gap-1 mx-2 shrink-0">
            {coreLinks.map((link) => {
              const isActive = pathname === link.href;
              const IconComp = NAV_ITEM_ICONS[link.label] || Home;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  id={`nav-link-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                    isActive
                      ? 'bg-white text-black font-extrabold shadow-sm'
                      : 'text-neutral-300 hover:text-white hover:bg-white/[0.08]'
                  }`}
                >
                  <IconComp className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-black' : 'text-neutral-400'}`} />
                  <span>{link.label}</span>
                </Link>
              );
            })}

            {genreLinks.length > 0 && (
              <Dropdown>
                <Button
                  size="sm"
                  variant="ghost"
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap text-neutral-300 hover:text-white hover:bg-white/[0.08] cursor-pointer"
                  aria-label="Browse live genres"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0 text-neutral-400" />
                  <span>Genres</span>
                  <ChevronDown className="w-3 h-3 shrink-0 text-neutral-400" />
                </Button>
                <Dropdown.Popover className="z-50 min-w-[200px]">
                  <Dropdown.Menu
                    onAction={(key) => router.push(String(key))}
                    className="bg-[var(--sv-bg-card)] border border-white/[0.08] shadow-2xl rounded-2xl p-1.5 backdrop-blur-xl max-h-[70vh] overflow-y-auto"
                  >
                    <Dropdown.Section>
                      {genreLinks.map((genre) => (
                        <Dropdown.Item
                          key={genre.href}
                          id={genre.href}
                          textValue={genre.label}
                          className="rounded-xl px-3 py-2 text-xs text-[var(--sv-text-secondary)] hover:text-white hover:bg-white/[0.06] cursor-pointer"
                        >
                          <Label className="text-xs">{genre.label}</Label>
                        </Dropdown.Item>
                      ))}
                    </Dropdown.Section>
                  </Dropdown.Menu>
                </Dropdown.Popover>
              </Dropdown>
            )}
          </nav>

          {/* ── Right Controls ── */}
          <div className="flex items-center gap-1.5 sm:gap-3 ml-auto">
            {/* Desktop Search */}
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex items-center"
              id="navbar-search-form"
            >
              <div className="relative flex items-center rounded-full overflow-hidden w-48 focus-within:w-60 transition-all duration-300 bg-white/[0.05] hover:bg-white/[0.08] border border-white/10 focus-within:border-red-500/50 px-3 py-1">
                <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search titles..."
                  id="navbar-search-input"
                  className="bg-transparent text-xs text-white px-2 py-1 w-full outline-none border-none placeholder:text-neutral-400 font-medium"
                />
              </div>
            </form>



            {/* Movie Buff Stats & Badges Trigger */}
            <UserStatsModal />

            {/* Adult / Kids Mode Quick Switcher Button */}
            <button
              onClick={() => setActiveProfile(activeProfile === 'Kids' ? 'Adult' : 'Kids')}
              id="navbar-kids-switcher"
              className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95 shrink-0 ${
                kidsMode
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-white/5 border-white/10 text-neutral-300 hover:text-white hover:bg-white/10'
              }`}
              title={kidsMode ? "Switch to Adult Mode" : "Switch to Kids Mode"}
            >
              {kidsMode ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span>Kids Mode</span>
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
              className="hidden md:flex min-w-10 min-h-10 text-[var(--sv-text-secondary)] hover:text-white hover:bg-white/[0.06]"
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
                className="rounded-full p-0 min-w-10 min-h-10 w-10 h-10 flex items-center justify-center cursor-pointer"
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


          </div>
        </div>
      </nav>

      {/* ── Mobile Drawer Backdrop & Drawer ── */}
      {mobileMenuOpen && (
        <>
          <div
            className="lg:hidden fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <aside
            id="mobile-menu-drawer"
            className="lg:hidden fixed top-0 left-0 bottom-0 z-[70] w-[min(86vw,340px)] border-r border-white/10 bg-[#0c0f1e]/96 backdrop-blur-2xl shadow-2xl shadow-black/60 animate-slide-in-left"
            aria-label="Mobile menu"
          >
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-xl bg-[var(--sv-red)]/15 flex items-center justify-center text-[var(--sv-red)]">
                    <Menu className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-white leading-none">Menu</p>
                    <p className="text-[10px] text-white/40 mt-0.5">Quick access</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.05] text-white/80 hover:bg-white/10"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1.5 pb-8">
                {/* Mobile search input inside drawer */}
                <form onSubmit={handleSearchSubmit} className="mb-3">
                  <div className="flex items-center gap-2 bg-white/[0.06] border border-white/10 rounded-xl overflow-hidden w-full px-3 py-2.5 focus-within:border-[var(--sv-red)]/50 transition-colors">
                    <Search className="w-4 h-4 text-[var(--sv-text-muted)] shrink-0" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search movies, series..."
                      className="bg-transparent text-sm text-white px-1 w-full outline-none border-none placeholder:text-[var(--sv-text-muted)] font-medium min-w-0"
                      autoComplete="off"
                      enterKeyHint="search"
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-lg bg-[var(--sv-red)] px-3 py-1.5 text-xs font-bold text-white active:scale-95"
                      aria-label="Search"
                    >
                      Go
                    </button>
                  </div>
                </form>

                {/* Nav links with icons */}
                {coreLinks.map((link) => {
                  const IconComponent = NAV_ITEM_ICONS[link.label] || Home;
                  const isActive = pathname === link.href;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      id={`mobile-nav-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                      onClick={() => setMobileMenuOpen(false)}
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

                {genreLinks.length > 0 && (
                  <>
                    <p className="text-[10px] text-[var(--sv-text-muted)] font-bold uppercase tracking-widest px-4 pt-3 pb-1">
                      Genres
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 px-1">
                      {genreLinks.map((genre) => (
                        <Link
                          key={genre.href}
                          href={genre.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold text-[var(--sv-text-secondary)] hover:text-white hover:bg-white/[0.05] transition-all"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[var(--sv-text-muted)]" />
                          <span className="truncate">{genre.label}</span>
                        </Link>
                      ))}
                    </div>
                  </>
                )}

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
          </aside>
        </>
      )}
    </>
  );
}
