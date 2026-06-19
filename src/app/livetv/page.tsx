import { Metadata } from 'next';
import ChannelGrid from '@/components/livetv/ChannelGrid';

export const metadata: Metadata = {
  title: 'Live TV — StremioTV',
  description: 'Watch free live Indian & global TV channels — Entertainment, Movies, Sports, Kids, Music, News and Regional channels. No subscription required.',
  keywords: [
    'live tv free',
    'watch live channels online',
    'free tv live stream',
    'free iptv list',
    'live streaming channels',
  ],
};

export default function LiveTVPage() {
  return (
    <main className="min-h-screen bg-[#0b0b0f] pb-16" style={{ paddingTop: '96px' }}>
      {/* Page header */}
      <div className="max-w-7xl mx-auto px-6 md:px-10 mb-10">
        <div className="flex items-center gap-3 mb-2 flex-wrap">
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight animate-fade-in">Live TV</h1>
          <span className="px-2.5 py-0.5 bg-sv-red text-white text-xs font-bold rounded uppercase tracking-wider shadow">
            FREE
          </span>
        </div>
        <p className="text-[#9ca3af] text-sm max-w-xl animate-fade-in">
          Watch Indian &amp; Global live TV channels — Entertainment, Movies, Sports, Kids, Music, News &amp; Regional. No subscription required.
        </p>
      </div>

      {/* Channel grid with search & filter */}
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        <ChannelGrid />
      </div>
    </main>
  );
}
