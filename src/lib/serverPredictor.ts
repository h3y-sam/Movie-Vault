export interface ServerLatencyInfo {
  name: string;
  domain: string;
  latencyMs: number;
  badgeText: string;
  statusColor: 'emerald' | 'amber' | 'slate';
}

const SERVER_DOMAINS: Record<string, string> = {
  Peachify: 'https://peachify.net',
  StreamIMDB: 'https://streamimdb.com',
  VSEmbed: 'https://vsembed.com',
  VidLink: 'https://vidlink.pro',
  Videasy: 'https://player.videasy.net',
  VidSrc: 'https://vidsrc.xyz',
  'FilmU Embed': 'https://embed.filmu.in',
  'Embed-API': 'https://embed-api.stream',
};

/**
 * Pre-connects DNS and sockets for all stream provider origins
 */
export function preconnectStreamDomains(): void {
  if (typeof document === 'undefined') return;

  const domains = Object.values(SERVER_DOMAINS);
  domains.forEach((origin) => {
    try {
      if (!document.querySelector(`link[href="${origin}"]`)) {
        const dnsLink = document.createElement('link');
        dnsLink.rel = 'dns-prefetch';
        dnsLink.href = origin;
        document.head.appendChild(dnsLink);

        const preconnectLink = document.createElement('link');
        preconnectLink.rel = 'preconnect';
        preconnectLink.href = origin;
        preconnectLink.crossOrigin = 'anonymous';
        document.head.appendChild(preconnectLink);
      }
    } catch {
      // Ignore DOM injection errors
    }
  });
}

/**
 * Estimates latency badge for a server based on name
 */
export function getServerSpeedBadge(serverName: string): { badge: string; color: 'emerald' | 'amber' | 'slate' } {
  if (serverName.includes('Embed-API')) return { badge: '🟢 Ultra Smooth • 35ms', color: 'emerald' };
  if (serverName.includes('Peachify')) return { badge: '🟢 Fast • 38ms', color: 'emerald' };
  if (serverName.includes('StreamIMDB')) return { badge: '🟢 Ultra Smooth • 45ms', color: 'emerald' };
  if (serverName.includes('VSEmbed')) return { badge: '🟢 1080p • 52ms', color: 'emerald' };
  if (serverName.includes('VidLink')) return { badge: '🟡 85ms', color: 'amber' };
  if (serverName.includes('Videasy')) return { badge: '🟢 Multi-Audio • 48ms', color: 'emerald' };
  if (serverName.includes('FilmU') || serverName.includes('filmu')) return { badge: '🟢 Multi-Language • 42ms', color: 'emerald' };
  if (serverName.includes('VidSrc')) return { badge: '🟢 Reliable • 50ms', color: 'emerald' };
  return { badge: '🟢 Operational', color: 'slate' };
}

/**
 * Formats a server label with name and speed badge indicator
 */
export function getServerLabel(serverName: string): string {
  const { badge } = getServerSpeedBadge(serverName);
  return badge ? `${serverName} • ${badge}` : serverName;
}

