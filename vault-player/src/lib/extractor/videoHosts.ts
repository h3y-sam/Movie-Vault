import { unpackJS, extractMediaUrl } from './jsUnpacker';

export interface ExtractedStream {
  hostName: string;
  quality: string;
  streamUrl: string;
  headers?: Record<string, string>;
}

/**
 * Direct Video Host Extractor: Filemoon
 */
export async function extractFilemoon(embedUrl: string): Promise<ExtractedStream | null> {
  try {
    const res = await fetch(embedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': embedUrl,
      },
    });

    if (!res.ok) return null;
    const html = await res.text();
    const unpacked = unpackJS(html);
    const streamUrl = extractMediaUrl(unpacked) || extractMediaUrl(html);

    if (streamUrl) {
      return {
        hostName: 'Filemoon Direct Node',
        quality: '1080p Master HLS',
        streamUrl,
        headers: { Referer: 'https://filemoon.sx/' },
      };
    }
  } catch (e) {
    console.error('Filemoon extraction failed:', e);
  }
  return null;
}

/**
 * Direct Video Host Extractor: Upstream
 */
export async function extractUpstream(embedUrl: string): Promise<ExtractedStream | null> {
  try {
    const res = await fetch(embedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://upstream.to/',
      },
    });

    if (!res.ok) return null;
    const html = await res.text();
    const streamUrl = extractMediaUrl(html);

    if (streamUrl) {
      return {
        hostName: 'Upstream Direct Node',
        quality: '1080p HD',
        streamUrl,
        headers: { Referer: 'https://upstream.to/' },
      };
    }
  } catch (e) {
    console.error('Upstream extraction failed:', e);
  }
  return null;
}

/**
 * Direct Video Host Extractor: Mixdrop
 */
export async function extractMixdrop(embedUrl: string): Promise<ExtractedStream | null> {
  try {
    const res = await fetch(embedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    if (!res.ok) return null;
    const html = await res.text();
    const unpacked = unpackJS(html);
    const streamUrl = extractMediaUrl(unpacked);

    if (streamUrl) {
      return {
        hostName: 'Mixdrop Direct Storage',
        quality: '1080p Ultra',
        streamUrl: streamUrl.startsWith('//') ? `https:${streamUrl}` : streamUrl,
        headers: { Referer: 'https://mixdrop.ag/' },
      };
    }
  } catch (e) {
    console.error('Mixdrop extraction failed:', e);
  }
  return null;
}
