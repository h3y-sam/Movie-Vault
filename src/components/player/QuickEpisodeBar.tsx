'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Tv, List, Play } from 'lucide-react';
import { Button, Card } from '@heroui/react';

interface QuickEpisodeBarProps {
  currentSeason: number;
  currentEpisode: number;
  seasonsData: { season_number: number; episode_count: number }[];
  episodesList: any[];
  onSelectEpisode: (season: number, episode: number) => void;
}

export default function QuickEpisodeBar({
  currentSeason,
  currentEpisode,
  seasonsData,
  episodesList,
  onSelectEpisode,
}: QuickEpisodeBarProps) {
  const [showDrawer, setShowDrawer] = useState(false);

  const currentSeasonData = seasonsData.find((s) => s.season_number === currentSeason);
  const totalEpisodesInSeason = currentSeasonData?.episode_count || episodesList.length || 24;

  const handlePrev = () => {
    if (currentEpisode > 1) {
      onSelectEpisode(currentSeason, currentEpisode - 1);
    } else if (currentSeason > 1) {
      const prevSeasonData = seasonsData.find((s) => s.season_number === currentSeason - 1);
      const prevEpCount = prevSeasonData?.episode_count || 1;
      onSelectEpisode(currentSeason - 1, prevEpCount);
    }
  };

  const handleNext = () => {
    if (currentEpisode < totalEpisodesInSeason) {
      onSelectEpisode(currentSeason, currentEpisode + 1);
    } else if (currentSeason < seasonsData.length) {
      onSelectEpisode(currentSeason + 1, 1);
    }
  };

  const isFirstEpisode = currentSeason === 1 && currentEpisode === 1;
  const isLastEpisode =
    currentSeason === seasonsData[seasonsData.length - 1]?.season_number &&
    currentEpisode === totalEpisodesInSeason;

  return (
    <div className="w-full space-y-3">
      {/* Primary Control Dock */}
      <Card variant="transparent" className="glass-card p-3 md:p-4 rounded-2xl border border-white/10 bg-gradient-to-r from-[#0d111d] via-[#161c2e] to-[#0d111d] flex flex-wrap items-center justify-between gap-3 shadow-xl">
        {/* Left: Current Ep Indicator */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-sv-red/20 border border-sv-red/40 flex items-center justify-center text-sv-red shrink-0">
            <Tv className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-white">
                Season {currentSeason} · Episode {currentEpisode}
              </span>
            </div>
            <span className="text-[10px] text-gray-400 font-medium block">
              {episodesList.find((e) => e.episode_number === currentEpisode)?.name || `Episode ${currentEpisode}`}
            </span>
          </div>
        </div>

        {/* Center: Prev / Next Navigation */}
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            isDisabled={isFirstEpisode}
            onPress={handlePrev}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs flex items-center gap-1 border border-white/10 disabled:opacity-30"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Prev Ep</span>
          </Button>

          <Button
            size="sm"
            onPress={() => setShowDrawer(!showDrawer)}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            <List className="w-4 h-4" />
            <span>Select Ep</span>
          </Button>

          <Button
            size="sm"
            isDisabled={isLastEpisode}
            onPress={handleNext}
            className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-sv-red to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-black text-xs flex items-center gap-1 shadow-md cursor-pointer disabled:opacity-30"
          >
            <span>Next Ep</span>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </Card>

      {/* Episode Selection Drawer */}
      {showDrawer && (
        <Card variant="transparent" className="glass-card p-4 rounded-2xl border border-blue-500/20 bg-[#0a0d16] space-y-3 animate-fade-in">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">
              Season {currentSeason} Episodes ({episodesList.length})
            </span>
            <button
              onClick={() => setShowDrawer(false)}
              className="text-xs text-gray-400 hover:text-white font-semibold"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-48 overflow-y-auto pr-1">
            {episodesList.map((ep) => {
              const isSelected = ep.episode_number === currentEpisode;
              return (
                <button
                  key={ep.id || ep.episode_number}
                  onClick={() => {
                    onSelectEpisode(currentSeason, ep.episode_number);
                    setShowDrawer(false);
                  }}
                  className={`p-2.5 rounded-xl border text-left text-xs transition-all flex flex-col justify-between gap-1 ${
                    isSelected
                      ? 'bg-gradient-to-r from-sv-red to-rose-600 border-red-500 text-white font-bold shadow-md'
                      : 'bg-white/5 border-white/5 text-gray-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black opacity-80">EP {ep.episode_number}</span>
                    {isSelected && <Play className="w-3 h-3 fill-white text-white" />}
                  </div>
                  <span className="truncate text-[11px] font-semibold">{ep.name || `Episode ${ep.episode_number}`}</span>
                </button>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
