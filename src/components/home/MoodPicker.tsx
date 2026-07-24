'use client';

import { useRouter } from 'next/navigation';
import { Laugh, Zap, Heart, Ghost, Brain } from 'lucide-react';
import { Button } from '@heroui/react';

const MOODS = [
  {
    label:   'Funny',
    genreId: '35',
    Icon:    Laugh,
    from:    'from-amber-500/15',
    to:      'to-orange-500/15',
    hover:   'hover:from-amber-500/25 hover:to-orange-500/25',
    text:    'dark:text-amber-400 text-amber-600',
    border:  'border-amber-500/20 hover:border-amber-500/40',
    glow:    'hover:shadow-[0_0_20px_rgba(245,158,11,0.2)]',
  },
  {
    label:   'Thrilling',
    genreId: '28',
    Icon:    Zap,
    from:    'from-red-500/15',
    to:      'to-rose-600/15',
    hover:   'hover:from-red-500/25 hover:to-rose-600/25',
    text:    'dark:text-red-400 text-red-600',
    border:  'border-red-500/20 hover:border-red-500/40',
    glow:    'hover:shadow-[0_0_20px_rgba(225,29,72,0.2)]',
  },
  {
    label:   'Romantic',
    genreId: '10749',
    Icon:    Heart,
    from:    'from-pink-500/15',
    to:      'to-rose-500/15',
    hover:   'hover:from-pink-500/25 hover:to-rose-500/25',
    text:    'dark:text-pink-400 text-pink-600',
    border:  'border-pink-500/20 hover:border-pink-500/40',
    glow:    'hover:shadow-[0_0_20px_rgba(236,72,153,0.2)]',
  },
  {
    label:   'Scary',
    genreId: '27',
    Icon:    Ghost,
    from:    'from-purple-500/15',
    to:      'to-indigo-600/15',
    hover:   'hover:from-purple-500/25 hover:to-indigo-600/25',
    text:    'dark:text-purple-400 text-purple-600',
    border:  'border-purple-500/20 hover:border-purple-500/40',
    glow:    'hover:shadow-[0_0_20px_rgba(139,92,246,0.2)]',
  },
  {
    label:   'Mind-Bending',
    genreId: '878',
    Icon:    Brain,
    from:    'from-cyan-500/15',
    to:      'to-blue-600/15',
    hover:   'hover:from-cyan-500/25 hover:to-blue-600/25',
    text:    'dark:text-cyan-400 text-cyan-600',
    border:  'border-cyan-500/20 hover:border-cyan-500/40',
    glow:    'hover:shadow-[0_0_20px_rgba(6,182,212,0.2)]',
  },
];

export default function MoodPicker() {
  const router = useRouter();

  return (
    <section className="pt-8 mb-8 md:mb-10 px-6 md:px-10 lg:px-16 animate-fade-in" id="mood-picker">
      {/* Header */}
      <div className="mb-4">
        <h2 className="text-base md:text-lg font-extrabold text-[var(--sv-text-primary)] tracking-wide">
          What&apos;s your vibe today?
        </h2>
        <p className="text-xs text-[var(--sv-text-muted)] mt-0.5 font-medium">
          Pick a mood to discover perfectly matched content.
        </p>
      </div>

      {/* Mood chips */}
      <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-2">
        {MOODS.map((mood) => {
          const Icon = mood.Icon;
          return (
            <Button
              key={mood.label}
              id={`mood-${mood.label.toLowerCase().replace(/\W/g, '-')}`}
              onPress={() => router.push(`/movies?genre=${mood.genreId}`)}
              variant="ghost"
              className={`
                shrink-0 flex items-center gap-2.5 px-5 py-2.5 h-auto rounded-xl border
                bg-gradient-to-br ${mood.from} ${mood.to} ${mood.hover}
                ${mood.border} ${mood.glow}
                transition-all duration-250 cursor-pointer
                backdrop-blur-sm
                hover:-translate-y-0.5 active:translate-y-0 active:scale-95
              `}
            >
              <Icon className={`w-4 h-4 shrink-0 ${mood.text}`} strokeWidth={1.75} />
              <span className={`text-xs font-bold tracking-wide ${mood.text}`}>
                {mood.label}
              </span>
            </Button>
          );
        })}
      </div>
    </section>
  );
}
