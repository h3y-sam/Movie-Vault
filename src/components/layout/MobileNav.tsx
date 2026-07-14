'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Search, Film, Tv, Bookmark } from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Home',    href: '/',          icon: Home },
  { label: 'Search',  href: '/search',    icon: Search },
  { label: 'Movies',  href: '/movies',    icon: Film },
  { label: 'Series',  href: '/series',    icon: Tv },
  { label: 'My List', href: '/watchlist', icon: Bookmark },
];

export default function MobileNav() {
  const pathname = usePathname();

  if (pathname === '/') return null;

  return (
    <nav
      id="mobile-bottom-nav"
      className="md:hidden fixed bottom-0 left-0 right-0 z-50"
      style={{
        background: 'var(--sv-bg-glass)',
        backdropFilter: 'blur(var(--sv-glass-blur)) saturate(1.6)',
        WebkitBackdropFilter: 'blur(var(--sv-glass-blur)) saturate(1.6)',
        borderTop: '1px solid var(--sv-border)',
      }}
    >
      {/* Safe area padding for iPhone */}
      <div className="flex items-center justify-around h-16 px-2 pb-safe">
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const isActive = pathname === href || (href !== '/' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              id={`mobile-nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
              className="relative flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition-all duration-200"
            >
              {/* Active glow pill */}
              {isActive && (
                <span
                  className="absolute inset-0 rounded-xl"
                  style={{
                    background: 'radial-gradient(ellipse at 50% 80%, rgba(225,29,72,0.18) 0%, transparent 70%)',
                  }}
                  aria-hidden="true"
                />
              )}

              <Icon
                className={`w-5 h-5 transition-colors duration-200 ${
                  isActive ? 'text-[var(--sv-red)]' : 'text-[var(--sv-text-muted)]'
                }`}
                strokeWidth={isActive ? 2.25 : 1.5}
              />

              <span
                className={`text-[10px] font-semibold transition-colors duration-200 ${
                  isActive ? 'text-[var(--sv-red)]' : 'text-[var(--sv-text-muted)]'
                }`}
              >
                {label}
              </span>

              {/* Active dot indicator */}
              {isActive && (
                <span
                  className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[var(--sv-red)]"
                  style={{ boxShadow: '0 0 6px rgba(225,29,72,0.8)' }}
                  aria-hidden="true"
                />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
