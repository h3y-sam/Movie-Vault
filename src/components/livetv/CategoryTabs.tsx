'use client';

import { ChannelCategory } from '@/types/livetv';
import { Button, Chip } from '@heroui/react';

const CATEGORIES: ChannelCategory[] = [
  'All', 'Entertainment', 'Movies', 'Sports', 'Kids', 'Music', 'News', 'Regional', 'Other'
];

const CATEGORY_ICONS: Record<ChannelCategory, string> = {
  'All': '📺',
  'Entertainment': '🎭',
  'Movies': '🎬',
  'Sports': '⚽',
  'Kids': '🧒',
  'Music': '🎵',
  'News': '📰',
  'Regional': '🗺️',
  'Other': '📡',
};

interface CategoryTabsProps {
  active: ChannelCategory;
  onChange: (cat: ChannelCategory) => void;
  counts: Partial<Record<ChannelCategory, number>>;
}

export default function CategoryTabs({ active, onChange, counts }: CategoryTabsProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
      {CATEGORIES.map(cat => (
        <Button
          key={cat}
          onPress={() => onChange(cat)}
          variant={active === cat ? 'primary' : 'ghost'}
          size="sm"
          className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 cursor-pointer h-auto ${
            active === cat
              ? 'bg-[var(--sv-red)] text-white shadow-lg'
              : 'bg-[var(--sv-bg-card)] text-[var(--sv-text-secondary)] hover:bg-[var(--sv-bg-card-hover)] hover:text-white border border-[var(--sv-border)]'
          }`}
        >
          <span>{CATEGORY_ICONS[cat]}</span>
          <span>{cat}</span>
          {counts[cat] !== undefined && (
            <Chip
              size="sm"
              variant="soft"
              className={`text-xs px-1.5 py-0.5 rounded-full ${
                active === cat
                  ? 'bg-white/20 text-white'
                  : 'bg-[var(--sv-bg-elevated)] text-[var(--sv-text-muted)]'
              }`}
            >
              {counts[cat]}
            </Chip>
          )}
        </Button>
      ))}
    </div>
  );
}
