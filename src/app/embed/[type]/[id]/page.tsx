'use client';

import { use, useState, useEffect } from 'react';
import { PersonalPlayer } from '@/components/player/PersonalPlayer';
import { PROVIDER_REGISTRY } from '@/lib/providers/streamRegistry';
import { getNextWorkingServerIndex } from '@/lib/serverPredictor';

interface EmbedPageProps {
  params: Promise<{ type: string; id: string }>;
  searchParams: Promise<{ s?: string; e?: string }>;
}

export default function StandaloneEmbedPage({ params, searchParams }: EmbedPageProps) {
  const resolvedParams = use(params);
  const resolvedSearchParams = use(searchParams);

  const type = (resolvedParams.type === 'tv' ? 'tv' : 'movie') as 'movie' | 'tv';
  const tmdbId = parseInt(resolvedParams.id, 10);
  const season = parseInt(resolvedSearchParams.s || '1', 10);
  const episode = parseInt(resolvedSearchParams.e || '1', 10);

  const [activeSourceIndex, setActiveSourceIndex] = useState(0);
  const [iframeLoading, setIframeLoading] = useState(true);
  const [serverFailoverWarning, setServerFailoverWarning] = useState(false);
  const [clickShieldActive, setClickShieldActive] = useState(true);
  const [unhealthyServers, setUnhealthyServers] = useState<Record<number, boolean>>({});

  const currentProvider = PROVIDER_REGISTRY[activeSourceIndex] || PROVIDER_REGISTRY[0];
  const embedUrl = currentProvider.getUrl(tmdbId, type, season, episode);

  const availableServers = PROVIDER_REGISTRY.map((p, idx) => ({
    id: String(idx),
    name: p.name,
    url: p.getUrl(tmdbId, type, season, episode),
    languages: p.languages,
  }));

  const handleSwitchServer = () => {
    setActiveSourceIndex((prev) => {
      const nextUnhealthy = { ...unhealthyServers, [prev]: true };
      setUnhealthyServers(nextUnhealthy);
      return getNextWorkingServerIndex(PROVIDER_REGISTRY.length, prev, nextUnhealthy);
    });
    setIframeLoading(true);
  };

  return (
    <div className="w-screen h-screen bg-black overflow-hidden m-0 p-0">
      <PersonalPlayer
        embedUrl={embedUrl}
        title={`TMDB #${tmdbId}`}
        serverName={currentProvider.name}
        onIframeLoad={() => setIframeLoading(false)}
        iframeLoading={iframeLoading}
        onDismissLoading={() => setIframeLoading(false)}
        serverFailoverWarning={serverFailoverWarning}
        onDismissFailover={() => setServerFailoverWarning(false)}
        onSwitchServer={handleSwitchServer}
        clickShieldActive={clickShieldActive}
        clickShieldRef={{ current: null }}
        onDeactivateClickShield={() => setClickShieldActive(false)}
        availableServers={availableServers}
        onSelectServer={(_url, name) => {
          const idx = PROVIDER_REGISTRY.findIndex((p) => p.name === name);
          if (idx !== -1) {
            setActiveSourceIndex(idx);
            setIframeLoading(true);
          }
        }}
      />
    </div>
  );
}
