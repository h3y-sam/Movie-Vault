import { NextResponse } from 'next/server';
import { parseM3U } from '@/lib/m3u-parser';
import { LiveChannel } from '@/types/livetv';

// We fetch multiple country playlists and merge them.
// India is primary. US, UK, Canada, Australia are added alongside it.
const COUNTRY_SOURCES = [
  { code: 'IN', url: 'https://iptv-org.github.io/iptv/countries/in.m3u' },
  { code: 'US', url: 'https://iptv-org.github.io/iptv/countries/us.m3u' },
  { code: 'GB', url: 'https://iptv-org.github.io/iptv/countries/gb.m3u' },
  { code: 'CA', url: 'https://iptv-org.github.io/iptv/countries/ca.m3u' },
  { code: 'AU', url: 'https://iptv-org.github.io/iptv/countries/au.m3u' },
];

const FALLBACK_IN_SOURCE = 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_in.m3u8';

export const revalidate = 21600; // Cache for 6 hours

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category') || 'All';

  let allChannels: LiveChannel[] = [];
  let loadedAny = false;

  // Fetch each country M3U and parse it
  for (const source of COUNTRY_SOURCES) {
    try {
      const res = await fetch(source.url, {
        headers: { 'User-Agent': 'StremioTV/1.0' },
        next: { revalidate: 21600 },
      });
      if (res.ok) {
        const rawM3U = await res.text();
        const channels = parseM3U(rawM3U, source.code);
        allChannels = [...allChannels, ...channels];
        loadedAny = true;
      } else if (source.code === 'IN') {
        // Fallback for India specifically if the main one fails
        const fallbackRes = await fetch(FALLBACK_IN_SOURCE, {
          headers: { 'User-Agent': 'StremioTV/1.0' },
          next: { revalidate: 21600 },
        });
        if (fallbackRes.ok) {
          const rawM3U = await fallbackRes.text();
          const channels = parseM3U(rawM3U, 'IN');
          allChannels = [...allChannels, ...channels];
          loadedAny = true;
        }
      }
    } catch (err) {
      console.warn(`Failed to fetch country M3U for ${source.code}:`, err);
    }
  }

  if (!loadedAny || allChannels.length === 0) {
    return NextResponse.json({ error: 'Failed to fetch channel list' }, { status: 503 });
  }

  // Deduplicate merged list by ID to ensure clean results
  const channelMap = new Map<string, LiveChannel>();
  const deduplicated: LiveChannel[] = [];

  for (const ch of allChannels) {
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

  let filtered = deduplicated;
  // Filter by category if requested
  if (category !== 'All') {
    filtered = filtered.filter(ch => ch.group === category);
  }

  return NextResponse.json({
    channels: filtered,
    total: filtered.length,
    source: 'iptv-org-multi',
    cached: true,
  });
}
