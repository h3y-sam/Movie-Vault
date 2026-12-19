'use client';

import { useEffect, useState } from 'react';
import { NAV_LINKS } from '@/lib/constants';

export interface DynamicNavLink {
  label: string;
  href: string;
  icon: string;
  group: 'core' | 'genre';
}

const FALLBACK_LINKS: DynamicNavLink[] = NAV_LINKS.map((link) => ({
  ...link,
  icon: '',
  group: 'core' as const,
}));

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Keeps the navbar taxonomy in sync with live data.
 * Fetches /api/nav (no-store) on mount, when the tab becomes visible again,
 * and every few minutes, so category entries update without a reload.
 */
export function useDynamicNavLinks() {
  const [links, setLinks] = useState<DynamicNavLink[]>(FALLBACK_LINKS);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;

    const load = async () => {
      controller?.abort();
      controller = new AbortController();
      try {
        const res = await fetch('/api/nav', { cache: 'no-store', signal: controller.signal });
        if (!res.ok) return;
        const data = await res.json();
        if (!active || !Array.isArray(data?.links) || data.links.length === 0) return;
        setLinks(data.links);
        setUpdatedAt(data.updatedAt || null);
      } catch {
        // Keep the last known links (or the stable fallback) on failure.
      }
    };

    load();
    const interval = setInterval(load, REFRESH_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      controller?.abort();
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return {
    links,
    coreLinks: links.filter((link) => link.group === 'core'),
    genreLinks: links.filter((link) => link.group === 'genre'),
    updatedAt,
  };
}
