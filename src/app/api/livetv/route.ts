import { NextResponse } from 'next/server';
import { parseM3U } from '@/lib/m3u-parser';
import { LiveChannel } from '@/types/livetv';

// Verified direct high-speed HLS .m3u8 streams for top Indian live channels
const BUILTIN_VERIFIED_CHANNELS: LiveChannel[] = [
  {
    id: 'aajtak-hd',
    name: 'Aaj Tak HD',
    group: 'News',
    country: 'IN',
    language: 'Hindi',
    status: 'live',
    streamUrl: 'https://feeds.intoday.in/aajtak/api/aajtakhd/master.m3u8',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/2/28/Aaj_Tak_logo.svg',
  },
  {
    id: 'abp-news',
    name: 'ABP News',
    group: 'News',
    country: 'IN',
    language: 'Hindi',
    status: 'live',
    streamUrl: 'https://d2l4ar6y3mrs4k.cloudfront.net/live-streaming/abpnews-livetv/master.m3u8',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/ABP_News_logo.svg/1200px-ABP_News_logo.svg.png',
  },
  {
    id: '9x-jhakaas',
    name: '9X Jhakaas',
    group: 'Music',
    country: 'IN',
    language: 'Marathi',
    status: 'live',
    streamUrl: 'https://amg01281-9xmediapvtltd-9xjhakaas-samsungin-ci2cs.amagi.tv/playlist/amg01281-9xmediapvtltd-9xjhakaas-samsungin/playlist.m3u8',
    logo: 'https://images.samsung.com/is/image/samsung/assets/in/tizen-tv-apps/9x-jhakaas.png',
  },
  {
    id: 'goldmines-2',
    name: 'Goldmines 2 Movies',
    group: 'Movies',
    country: 'IN',
    language: 'Hindi',
    status: 'live',
    streamUrl: 'https://cdn-2.pishow.tv/live/1460/master.m3u8',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Goldmines_Telefilms_logo.png/1200px-Goldmines_Telefilms_logo.png',
  },
  {
    id: 'manoranjan-grand',
    name: 'Manoranjan Grand',
    group: 'Entertainment',
    country: 'IN',
    language: 'Hindi',
    status: 'live',
    streamUrl: 'https://cdn-1.pishow.tv/live/1011/master.m3u8',
    logo: 'https://images.samsung.com/is/image/samsung/assets/in/tizen-tv-apps/manoranjan-grand.png',
  },
  {
    id: 'sony-yay',
    name: 'Sony YAY! (Kids)',
    group: 'Kids',
    country: 'IN',
    language: 'Hindi',
    status: 'live',
    streamUrl: 'https://s3.itcnbd.live/channel/b22941f1341d7243.m3u8',
    logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/3/36/Sony_YAY%21_logo.png/1200px-Sony_YAY%21_logo.png',
  },
  {
    id: 'wow-kidz-hindi',
    name: 'WOW Kidz Hindi',
    group: 'Kids',
    country: 'IN',
    language: 'Hindi',
    status: 'live',
    streamUrl: 'https://yuppparoriglin.akamaized.net/181224/smil:wowkidzhindi.smil/playlist.m3u8?hdnts=st=1735898689~exp=1835898688~acl=*~hmac=f5fe24724fe05481e3841f9eb5ab8efdee0a3dd83645ae9dcf45703f525bab7b',
    logo: 'https://d229kpbsb5jevy.cloudfront.net/yupptvnew/content/common/channel/logos/wowkidzhindi.png',
  },
];

// Country playlists
const COUNTRY_SOURCES = [
  { code: 'IN', url: 'https://iptv-org.github.io/iptv/countries/in.m3u' },
  { code: 'US', url: 'https://iptv-org.github.io/iptv/countries/us.m3u' },
  { code: 'GB', url: 'https://iptv-org.github.io/iptv/countries/gb.m3u' },
  { code: 'CA', url: 'https://iptv-org.github.io/iptv/countries/ca.m3u' },
  { code: 'AU', url: 'https://iptv-org.github.io/iptv/countries/au.m3u' },
];

const FALLBACK_IN_SOURCE = 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_in.m3u8';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category') || 'All';

  let allChannels: LiveChannel[] = BUILTIN_VERIFIED_CHANNELS.map(ch => ({
    ...ch,
    sourceType: 'direct',
  }));
  let loadedAny = true;

  // 1. Fetch ITCN BD official Live Playlist (High Quality Direct Streams)
  try {
    const itcnRes = await fetch('https://s3.itcnbd.live/playlist.m3u', {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
      cache: 'no-store' as RequestCache,
    });
    if (itcnRes.ok) {
      const itcnText = await itcnRes.text();
      const itcnChannels = parseM3U(itcnText, 'IN').map(ch => ({
        ...ch,
        sourceType: 'direct' as const,
      }));
      allChannels = [...allChannels, ...itcnChannels];
    }
  } catch (err) {
    console.warn('Failed to fetch ITCN BD playlist:', err);
  }

  // 2. Fetch each country M3U and parse it
  for (const source of COUNTRY_SOURCES) {
    try {
      const res = await fetch(source.url, {
        headers: { 'User-Agent': 'StremioTV/1.0' },
        cache: 'no-store' as RequestCache,
      });
      if (res.ok) {
        const rawM3U = await res.text();
        const channels = parseM3U(rawM3U, source.code).map(ch => ({
          ...ch,
          sourceType: 'iptv' as const,
        }));
        allChannels = [...allChannels, ...channels];
        loadedAny = true;
      } else if (source.code === 'IN') {
        // Fallback for India specifically if the main one fails
        const fallbackRes = await fetch(FALLBACK_IN_SOURCE, {
          headers: { 'User-Agent': 'StremioTV/1.0' },
          cache: 'no-store' as RequestCache,
        });
        if (fallbackRes.ok) {
          const rawM3U = await fallbackRes.text();
          const channels = parseM3U(rawM3U, 'IN').map(ch => ({
            ...ch,
            sourceType: 'iptv' as const,
          }));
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
