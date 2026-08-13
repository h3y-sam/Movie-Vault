export interface LiveChannel {
  id: string;           // slugified channel name, e.g. "star-plus"
  name: string;         // "Star Plus"
  logo?: string;        // logo URL from M3U tvg-logo attribute
  group: string;        // category: "Entertainment" | "Movies" | "Sports" | "Kids" | "Music" | "News" | "Regional" | "Other"
  streamUrl: string;    // original HLS .m3u8 URL
  alternativeUrls?: string[]; // fallback HLS URLs from duplicate entries
  language: string;     // from tvg-language
  country: string;      // from tvg-country
  status: 'live' | 'unknown' | 'dead';
  sourceType?: 'direct' | 'iptv';
}

export interface EPGProgram {
  channelId: string;
  title: string;
  startTime: string;
  endTime: string;
  description?: string;
}

export type ChannelCategory =
  | 'All'
  | 'Entertainment'
  | 'Movies'
  | 'Sports'
  | 'Kids'
  | 'Music'
  | 'News'
  | 'Regional'
  | 'Other';
