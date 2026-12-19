import Link from 'next/link';
import { Play, Star } from 'lucide-react';
import { MovieBoxItem, movieBoxMediaType, movieBoxTypeLabel } from '@/lib/movieboxClient';
import { Card, Chip } from '@heroui/react';

interface MovieBoxCardProps {
  item: MovieBoxItem;
  index?: number;
}

export default function MovieBoxCard({ item, index = 0 }: MovieBoxCardProps) {
  const subjectId = String(item.subjectId || item.id || '');
  const title = item.title || 'Untitled';
  const poster = item.poster || item.cover;
  const mediaType = movieBoxMediaType(item);
  const year = String(item.releaseTime || '').match(/\d{4}/)?.[0];
  const score = Number(item.score);
  const href = `/watch/moviebox/${encodeURIComponent(subjectId)}?type=${mediaType}&season=1&episode=1`;

  const content = (
    <Card variant="transparent" className="p-0 rounded-xl overflow-hidden bg-[var(--sv-bg-card)] shadow-[var(--sv-shadow-card)]">
      <div className="relative aspect-[2/3] w-full overflow-hidden">
        {poster ? (
          <img
            src={poster}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            loading="lazy"
            decoding="async"
            onError={(e) => { e.currentTarget.src = '/no-image.svg'; }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[var(--sv-bg-elevated)] p-4 text-center text-xs font-bold text-[var(--sv-text-muted)]">
            {title}
          </div>
        )}

        {Number.isFinite(score) && score > 0 && (
          <div className="absolute left-2 top-2 z-20">
            <Chip size="sm" variant="soft" color="warning" className="h-5 px-1.5 text-[10px] font-bold bg-black/60 backdrop-blur-md text-[var(--sv-gold)]">
              <Star className="mr-0.5 inline-block h-2.5 w-2.5 fill-current" />
              {score.toFixed(1)}
            </Chip>
          </div>
        )}

        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <div className="flex h-11 w-11 scale-75 items-center justify-center rounded-full bg-white shadow-xl transition-transform duration-300 ease-out group-hover:scale-100">
            <Play className="ml-0.5 h-4 w-4 fill-black text-black" />
          </div>
        </div>

        <div className="pointer-events-none absolute inset-0 z-[15] flex flex-col justify-end bg-gradient-to-t from-black/95 via-black/40 to-transparent p-2.5">
          <h3 className="line-clamp-1 text-[11px] font-bold leading-snug tracking-tight text-white">{title}</h3>
          <p className="mt-0.5 text-[9px] font-medium text-[var(--sv-text-muted)]">
            {movieBoxTypeLabel(item)}{year ? ` • ${year}` : ''}
          </p>
        </div>
      </div>
    </Card>
  );

  return (
    <div
      className="group relative w-[140px] flex-shrink-0 snap-start sm:w-[148px] md:w-[156px] lg:w-[172px]"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      {subjectId ? (
        <Link href={href} className="block rounded-xl" aria-label={`Play ${title}`}>
          {content}
        </Link>
      ) : (
        content
      )}
    </div>
  );
}
