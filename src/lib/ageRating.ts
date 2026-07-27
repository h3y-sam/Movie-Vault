// Age Rating & Content Filtering Utility for StreamVault

export interface AgeRatingResult {
  isAdult: boolean;
  reason?: string;
  ratingLabel?: string;
}

const MATURE_KEYWORDS = [
  '365 days',
  '365 dni',
  'erotic',
  'hentai',
  'ecchi',
  '18+',
  'fifty shades',
  'sex/life',
  'nymphomaniac',
  'adults only',
  'porn',
  'hardcore',
  'gory',
  'human centipede',
];

const MATURE_RATINGS = new Set(['R', 'NC-17', 'TV-MA', '18+', '18', 'A', 'MATURE', 'X']);

/**
 * Checks if a given media item is 18+/adult rated or restricted in Kids Mode.
 */
export function checkIsAdultContent(item: any): AgeRatingResult {
  if (!item) return { isAdult: false };

  // 1. Explicit TMDB adult flag
  if (item.adult === true) {
    return { isAdult: true, reason: 'Marked as adult 18+ in database', ratingLabel: '18+' };
  }

  // 2. Keyword check in title & overview
  const title = (item.title || item.name || '').toLowerCase();
  const overview = (item.overview || '').toLowerCase();

  for (const kw of MATURE_KEYWORDS) {
    if (title.includes(kw) || overview.includes(kw)) {
      return { isAdult: true, reason: 'Contains 18+ mature content', ratingLabel: '18+' };
    }
  }

  // 3. Certification ratings check (US/Global release dates)
  if (item.release_dates?.results) {
    const dates = item.release_dates.results;
    for (const r of dates) {
      const certs = r.release_dates || [];
      for (const c of certs) {
        const cert = c.certification?.toUpperCase()?.trim();
        if (cert && MATURE_RATINGS.has(cert)) {
          return { isAdult: true, reason: `Rated ${cert}`, ratingLabel: cert };
        }
      }
    }
  }

  // 4. TV content ratings
  if (item.content_ratings?.results) {
    const ratings = item.content_ratings.results;
    for (const r of ratings) {
      const cert = r.rating?.toUpperCase()?.trim();
      if (cert && MATURE_RATINGS.has(cert)) {
        return { isAdult: true, reason: `Rated ${cert}`, ratingLabel: cert };
      }
    }
  }

  return { isAdult: false };
}

/**
 * Filter items for display:
 * - Adult Mode (isKidsMode = false): Returns ALL items without restriction!
 * - Kids Mode (isKidsMode = true): Filters out 18+ content & prioritizes cartoons/underage family shows.
 */
export function filterMediaForMode<T extends Record<string, any>>(items: T[], isKidsMode: boolean): T[] {
  if (!isKidsMode) return items; // Adult Mode: NO restriction, show all!

  return items.filter((item) => {
    // Exclude adult / 18+ items
    const rating = checkIsAdultContent(item);
    if (rating.isAdult) return false;

    // Include cartoons, animation (16), family (10751), kids (10762) & general non-adult titles
    const genres = item.genre_ids || [];
    if (genres.length > 0) {
      const isKidsFamily = genres.some((id: number) => [16, 10751, 10762, 35, 12, 14].includes(id));
      if (isKidsFamily) return true;
    }

    return !rating.isAdult;
  });
}
