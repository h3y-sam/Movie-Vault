'use client';

import { getImageUrl } from '@/lib/tmdb';

interface AmbientGlowProps {
  backdropPath?: string;
  posterPath?: string;
  className?: string;
}

export default function AmbientGlow({ backdropPath, posterPath, className }: AmbientGlowProps) {
  const imageUrl = backdropPath
    ? getImageUrl(backdropPath, 'w780')
    : posterPath
    ? getImageUrl(posterPath, 'w500')
    : null;

  if (!imageUrl) return null;

  return (
    <div className={`absolute -inset-4 sm:-inset-8 pointer-events-none rounded-3xl md:rounded-[36px] z-0 transition-all duration-1000 ${className || ''}`}>
      {/* Blurred Backdrop Aura Layer 1 */}
      <div
        className="absolute inset-0 bg-cover bg-center blur-2xl opacity-80 scale-110 animate-pulse"
        style={{
          backgroundImage: `url(${imageUrl})`,
          animationDuration: '8s',
        }}
      />
      {/* Secondary Soft Glow Layer */}
      <div
        className="absolute inset-0 bg-cover bg-center blur-3xl opacity-60 scale-125"
        style={{
          backgroundImage: `url(${imageUrl})`,
        }}
      />

      {/* Soft Vignette Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#040508]/80 via-transparent to-[#040508]/50" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#040508]/60 via-transparent to-[#040508]/60" />
    </div>
  );
}
