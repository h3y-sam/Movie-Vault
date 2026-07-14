import { NextRequest } from 'next/server';

interface RateLimitEntry {
  count: number;
  lastReset: number;
}

const ipCache = new Map<string, RateLimitEntry>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute window
const DEFAULT_MAX_REQUESTS = 60; // Max 60 requests per minute

/**
 * Standard server-side request rate-limiter to protect routes against DDoS and spamming.
 * @returns true if the client has exceeded their limit, false otherwise.
 */
export function rateLimit(request: NextRequest, maxRequests: number = DEFAULT_MAX_REQUESTS): boolean {
  const ip = request.headers.get('x-forwarded-for') || 
             request.headers.get('x-real-ip') || 
             '127.0.0.1';
             
  const now = Date.now();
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
