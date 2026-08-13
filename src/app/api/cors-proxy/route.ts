import { NextRequest, NextResponse } from 'next/server';
import { rateLimit } from '@/lib/rate-limiter';

function isAllowed(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase().trim();

    // 1. SSRF Mitigation: Block loopback, broadcast, and metadata hostnames
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '0.0.0.0' ||
      hostname === '0' ||
      hostname === '[::1]' ||
      hostname === '[::]' ||
      hostname.includes('metadata.google.internal')
    ) {
      return false;
    }

    // 2. SSRF Mitigation: Block private IPv4 space, octal/hex/decimal representations, and link-local (169.254.x.x)
    const ipv4Pattern = /^(?:10\.|127\.|172\.(?:1[6-9]|2[0-9]|3[01])\.|192\.168\.|169\.254\.|0\.)/;
    if (ipv4Pattern.test(hostname)) {
      return false;
    }

    // Block integer IP / hex / octal notation (e.g. 2130706433, 0x7f000001, 0177.0.0.1)
    if (/^(?:0[0-7]+|0x[0-9a-f]+|\d+)$/i.test(hostname)) {
      return false;
    }

    // 3. SSRF Mitigation: Block local & internal domain suffixes & IPv6 link-local/unique-local
    if (
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal') ||
      hostname.startsWith('[fe80:') ||
      hostname.startsWith('[fd00:')
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

function rewriteM3u8(playlistText: string, targetUrl: string): string {
  const lines = playlistText.split('\n');
  const baseUrl = targetUrl;

  const rewrittenLines = lines.map(line => {
    const trimmed = line.trim();
    if (!trimmed) return line;

    // If it is a URI line (doesn't start with #)
    if (!trimmed.startsWith('#')) {
      try {
        const absoluteUrl = new URL(trimmed, baseUrl).href;
        return `/api/cors-proxy?url=${encodeURIComponent(absoluteUrl)}`;
      } catch {
        return line;
      }
    }

    // Check if line contains URI attribute, e.g. URI="something"
    if (trimmed.includes('URI=')) {
      return line.replace(/URI="([^"]+)"/g, (match, p1) => {
        try {
          const absoluteUrl = new URL(p1, baseUrl).href;
          const proxiedUrl = `/api/cors-proxy?url=${encodeURIComponent(absoluteUrl)}`;
          return `URI="${proxiedUrl}"`;
        } catch {
          return match;
        }
      });
    }

    return line;
  });

  return rewrittenLines.join('\n');
}

export async function GET(request: NextRequest) {
  // DDoS/Spam Protection: HLS segments make many concurrent requests. Max 120 per minute.
  if (rateLimit(request, 120)) {
    return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  let targetUrl = searchParams.get('url');

  if (!targetUrl) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
  }

  // Automatically fix DNS ENOTFOUND for obsolete amagi subdomain paths
  if (targetUrl.includes('-ci2cs.amagi.tv')) {
    targetUrl = targetUrl.replace('-ci2cs.amagi.tv', '.amagi.tv');
  }

  if (!isAllowed(targetUrl)) {
    return NextResponse.json({ error: 'URL is restricted or unauthorized' }, { status: 403 });
  }

  try {
    const response = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': '*/*',
      },
      // 4 second fast timeout to avoid blocking server on dead stream hosts
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      return NextResponse.json({ error: `Upstream returned status ${response.status}` }, { status: 502 });
    }

    const contentType = response.headers.get('content-type') || 'application/vnd.apple.mpegurl';
    const isM3u8 = targetUrl.toLowerCase().includes('.m3u8') ||
                   contentType.toLowerCase().includes('mpegurl') ||
                   contentType.toLowerCase().includes('application/x-mpegurl') ||
                   contentType.toLowerCase().includes('application/vnd.apple.mpegurl');

    let body: BodyInit;
    if (isM3u8) {
      const text = await response.text();
      body = rewriteM3u8(text, targetUrl);
    } else {
      body = await response.arrayBuffer();
    }

    return new NextResponse(body, {
      status: response.status,
      headers: {
        'Content-Type': contentType,
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Cache-Control': 'no-cache',
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    const cause = error && typeof error === 'object' && 'cause' in error ? (error as any).cause : null;
    const causeMessage = cause instanceof Error ? cause.message : (cause && typeof cause === 'object' && 'message' in cause ? String(cause.message) : '');
    const causeCode = cause && typeof cause === 'object' && 'code' in cause ? String(cause.code) : '';

    const isNetworkError = 
      message.includes('fetch failed') || 
      message.includes('timeout') || 
      causeCode.includes('TIMEOUT') || 
      causeCode.includes('CONN') ||
      causeMessage.toLowerCase().includes('timeout') ||
      causeMessage.toLowerCase().includes('connect');

    if (isNetworkError) {
      console.warn(`Proxy connection issue: ${targetUrl} (${causeMessage || causeCode || message})`);
    } else {
      console.error('Proxy error:', error);
    }

    return NextResponse.json(
      { error: 'Failed to proxy stream', detail: message, cause: causeMessage || causeCode || undefined },
      { status: 502 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
