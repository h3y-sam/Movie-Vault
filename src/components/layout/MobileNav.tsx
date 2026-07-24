'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Film, Tv, Radio, Bookmark } from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Home',     href: '/browse',    icon: Home },
  { label: 'Movies',   href: '/movies',    icon: Film },
  { label: 'Series',   href: '/series',    icon: Tv },
  { label: 'Live TV',  href: '/livetv',    icon: Radio },
  { label: 'My List',  href: '/watchlist', icon: Bookmark },
];

export default function MobileNav() {
  const pathname = usePathname();

  // Hide on landing page, watch player page, and watch party rooms for unimpeded viewing
  if (!pathname || pathname === '/' || pathname.startsWith('/watch') || pathname.startsWith('/room')) {
    return null;
  }

  return (
    <nav
      id="mobile-bottom-nav"
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        background: 'rgba(7, 9, 26, 0.88)',
        backdropFilter: 'blur(20px) saturate(1.8)',
        WebkitBackdropFilter: 'blur(20px) saturate(1.8)',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        boxShadow: '0 -4px 30px rgba(0, 0, 0, 0.6)',
      }}
    >
      <div className="flex items-center justify-around h-16 px-2 pb-[env(safe-area-inset-bottom,0px)]">
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const isActive = pathname === href || (href !== '/browse' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              id={`mobile-nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
              className="relative flex flex-col items-center justify-center flex-1 py-1.5 px-1 transition-all duration-200"
            >
              {isActive && (
                <span
                  className="absolute inset-x-1 top-1 bottom-1 rounded-xl bg-gradient-to-b from-[var(--sv-red)]/20 to-transparent border border-[var(--sv-red)]/25"
                  aria-hidden="true"
                />
              )}

              <Icon
                className={`w-5 h-5 transition-all duration-200 ${
                  isActive ? 'text-[var(--sv-red)] scale-110' : 'text-[#94a3b8]'
                }`}
                strokeWidth={isActive ? 2.5 : 1.75}
              />

              <span
                className={`text-[10px] font-bold mt-0.5 transition-colors duration-200 ${
                  isActive ? 'text-white' : 'text-[#64748b]'
                }`}
              >
                {label}
              </span>

              {isActive && (
                <span
                  className="absolute bottom-1 w-1 h-1 rounded-full bg-[var(--sv-red)]"
                  style={{ boxShadow: '0 0 8px rgba(225, 29, 72, 1)' }}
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
