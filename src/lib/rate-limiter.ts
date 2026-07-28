import { NextRequest } from 'next/server';

interface RateLimitEntry {
  count: number;
  lastReset: number;
}

const ipCache = new Map<string, RateLimitEntry>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute window
const DEFAULT_MAX_REQUESTS = 60; // Max 60 requests per minute

function getClientIp(request: NextRequest): string {
  // 1. Check x-real-ip first (set by reverse proxies like Vercel, Nginx, Cloudflare)
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();

  // 2. Check x-forwarded-for (take last IP if multiple proxy hops exist)
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const ips = forwardedFor.split(',').map((ip) => ip.trim());
    // The rightmost non-private IP is the closest proxy untampered client IP
    const clientIp = ips[ips.length - 1];
    if (clientIp) return clientIp;
  }

  return '127.0.0.1';
}

function cleanExpiredEntries(now: number) {
  if (ipCache.size > 5000) {
    for (const [ip, entry] of ipCache.entries()) {
      if (now - entry.lastReset > RATE_LIMIT_WINDOW) {
        ipCache.delete(ip);
      }
    }
  }
}

/**
 * Standard server-side request rate-limiter to protect routes against DDoS and spamming.
 * @returns true if the client has exceeded their limit, false otherwise.
 */
export function rateLimit(request: NextRequest, maxRequests: number = DEFAULT_MAX_REQUESTS): boolean {
  const ip = getClientIp(request);
  const now = Date.now();

  cleanExpiredEntries(now);

  const entry = ipCache.get(ip);

  if (!entry) {
    ipCache.set(ip, { count: 1, lastReset: now });
    return false;
  }

  if (now - entry.lastReset > RATE_LIMIT_WINDOW) {
    ipCache.set(ip, { count: 1, lastReset: now });
    return false;
  }

  if (entry.count >= maxRequests) {
    return true;
  }

  entry.count += 1;
  return false;
}
