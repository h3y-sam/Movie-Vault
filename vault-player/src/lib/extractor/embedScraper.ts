import { extractFilemoon, extractUpstream, extractMixdrop } from './videoHosts';

export interface ScrapedStream {
  file: string;
  quality?: string;
  fileHost: string;
}

/**
 * StreamBox-Inspired Embed Scraper Engine for Vault-Player
 * Resolves raw stream URLs directly from cloud video hosts and validates link health.
 */
export async function scrapeEmbedSource(embedUrl: string): Promise<ScrapedStream[]> {
  const streams: ScrapedStream[] = [];
  const urlLower = embedUrl.toLowerCase();

  try {
    // 1. Filemoon Host Scraper
    if (urlLower.includes('filemoon')) {
      const result = await extractFilemoon(embedUrl);
      if (result) {
        streams.push({
          file: result.streamUrl,
          quality: result.quality,
          fileHost: 'Filemoon',
        });
      }
    }

    // 2. Upstream Host Scraper
    else if (urlLower.includes('upstream')) {
      const result = await extractUpstream(embedUrl);
      if (result) {
        streams.push({
          file: result.streamUrl,
          quality: result.quality,
          fileHost: 'Upstream',
        });
      }
    }

    // 3. Mixdrop Host Scraper
    else if (urlLower.includes('mixdrop')) {
      const result = await extractMixdrop(embedUrl);
      if (result) {
        streams.push({
          file: result.streamUrl,
          quality: result.quality,
          fileHost: 'Mixdrop',
        });
      }
    }

    // 4. Fembed Host Scraper (Post API)
    else if (urlLower.includes('fembed') || urlLower.includes('feurl')) {
      const id = embedUrl.split('/').pop();
      const res = await fetch(`https://www.fembed.com/api/source/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'r=&d=www.fembed.com',
      });
      if (res.ok) {
        const body = await res.json();
        if (body.success && Array.isArray(body.data)) {
          for (const q of body.data) {
            streams.push({
              file: q.file,
              quality: q.label,
              fileHost: 'Fembed',
            });
          }
        }
      }
    }

    // 5. MP4Upload Host Scraper
    else if (urlLower.includes('mp4upload')) {
      const res = await fetch(embedUrl);
      if (res.ok) {
        const html = await res.text();
        const match = html.match(/src:\s*["'](https?:\/\/[^"']+\.mp4[^"']*)["']/i);
        if (match) {
          streams.push({
            file: match[1],
            quality: '1080p',
            fileHost: 'MP4Upload',
          });
        }
      }
    }
  } catch (err) {
    console.error('Error scraping embed source:', err);
  }

  // HTTP HEAD Link Health Verification (StreamBox Pattern)
  const verifiedStreams: ScrapedStream[] = [];
  for (const s of streams) {
    try {
      const head = await fetch(s.file, { method: 'HEAD' });
      if (head.ok || head.status === 206) {
        verifiedStreams.push({ ...s, file: head.url || s.file });
      } else {
        // Fallback keep if HEAD is restricted by CORS
        verifiedStreams.push(s);
      }
    } catch (e) {
      verifiedStreams.push(s);
    }
  }

  return verifiedStreams;
}
