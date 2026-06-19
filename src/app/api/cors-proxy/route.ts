import { NextRequest, NextResponse } from 'next/server';

function isAllowed(url: string): boolean {
  // Basic security: only proxy http/https URLs
  if (!url.startsWith('http')) return false;
  return true;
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
  const { searchParams } = new URL(request.url);
  const targetUrl = searchParams.get('url');

  if (!targetUrl) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
  }

  if (!isAllowed(targetUrl)) {
    return NextResponse.json({ error: 'URL not allowed' }, { status: 403 });
  }

  try {
    const response = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; StremioTV/1.0)',
        'Referer': '',
        'Origin': '',
      },
      // 15 second timeout
      signal: AbortSignal.timeout(15000),
    });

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
