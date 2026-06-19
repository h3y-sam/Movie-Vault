import { LiveChannel, ChannelCategory } from '@/types/livetv';

// Map M3U group-title values to our clean category names
const GROUP_MAP: Record<string, ChannelCategory> = {
  'general': 'Entertainment',
  'entertainment': 'Entertainment',
  'hindi general': 'Entertainment',
  'hindi entertainment': 'Entertainment',
  'movies': 'Movies',
  'hindi movies': 'Movies',
  'bollywood': 'Movies',
  'sports': 'Sports',
  'kids': 'Kids',
  'children': 'Kids',
  'cartoon': 'Kids',
  'music': 'Music',
  'news': 'News',
  'hindi news': 'News',
  'regional': 'Regional',
  'south': 'Regional',
  'bengali': 'Regional',
  'telugu': 'Regional',
  'tamil': 'Regional',
};

function mapGroup(raw: string): ChannelCategory {
  const lower = raw.toLowerCase().trim();
  for (const [key, val] of Object.entries(GROUP_MAP)) {
    if (lower.includes(key)) return val;
  }
  return 'Other';
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export function parseM3U(raw: string, defaultCountry = 'IN'): LiveChannel[] {
  const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
  const channels: LiveChannel[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.startsWith('#EXTINF')) continue;

    // Extract attributes from #EXTINF line
    const nameMatch = line.match(/,(.+)$/);
    const logoMatch = line.match(/tvg-logo="([^"]+)"/);
    const groupMatch = line.match(/group-title="([^"]+)"/);
    const langMatch = line.match(/tvg-language="([^"]+)"/);
    const countryMatch = line.match(/tvg-country="([^"]+)"/);

    const name = nameMatch?.[1]?.trim() || 'Unknown';
    const logo = logoMatch?.[1] || '';
    const rawGroup = groupMatch?.[1] || 'Other';
    const language = langMatch?.[1] || (defaultCountry === 'IN' ? 'Hindi' : 'English');
    const country = countryMatch?.[1] || defaultCountry;

    // Next line is the stream URL
    const streamUrl = lines[i + 1];
    if (!streamUrl || streamUrl.startsWith('#')) continue;
    if (!streamUrl.startsWith('http')) continue;

    channels.push({
      id: slugify(name),
      name,
      logo,
      group: mapGroup(rawGroup),
      streamUrl,
      language,
      country,
      status: 'unknown',
    });
    i++; // skip stream URL line
  }

  const deduplicated: LiveChannel[] = [];
  const channelMap = new Map<string, LiveChannel>();

  for (const ch of channels) {
    const existing = channelMap.get(ch.id);
    if (existing) {
      if (existing.streamUrl !== ch.streamUrl) {
        if (!existing.alternativeUrls) {
          existing.alternativeUrls = [];
        }
        if (!existing.alternativeUrls.includes(ch.streamUrl)) {
          existing.alternativeUrls.push(ch.streamUrl);
        }
      }
    } else {
      channelMap.set(ch.id, ch);
      deduplicated.push(ch);
    }
  }

  return deduplicated;
}
