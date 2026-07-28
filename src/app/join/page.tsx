'use client';

import Link from 'next/link';
import { Video, Home, Sparkles, ExternalLink, Volume2 } from 'lucide-react';
import { Button } from '@heroui/react';

export default function JoinPage() {
  const handleOpenGoogleMeet = () => {
    window.open('https://meet.google.com/new', '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen bg-[#040508] flex flex-col items-center justify-center p-4 text-white">
      <div className="relative w-full max-w-lg bg-[#0d111d] border border-white/15 rounded-3xl overflow-hidden shadow-2xl p-8 space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-emerald-500 flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20">
            <Video className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <span>Watch Together via Google Meet</span>
            <Sparkles className="w-5 h-5 text-amber-400 fill-amber-400" />
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Stream any movie or TV show together in HD with video call & system audio
          </p>
        </div>

        <Button
          onPress={handleOpenGoogleMeet}
          className="w-full py-4 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold rounded-2xl text-sm flex items-center justify-center gap-2 shadow-xl shadow-emerald-600/30 cursor-pointer"
        >
          <Video className="w-5 h-5" />
          <span>Start Instant Google Meet</span>
          <ExternalLink className="w-4 h-4 opacity-80" />
        </Button>

        <div className="space-y-3 pt-2 text-xs">
          <span className="font-bold text-gray-300 uppercase tracking-wider block">Quick Guide:</span>
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/5 space-y-1.5 text-gray-300">
            <p className="font-bold text-white">1. Open Google Meet</p>
            <p className="text-[11px] text-gray-400">Click the green button above to open a free meeting room.</p>
          </div>
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/5 space-y-1.5 text-gray-300">
            <p className="font-bold text-white">2. Share Movie Page & Meet Link</p>
            <p className="text-[11px] text-gray-400">Send your Google Meet link and movie URL to your friends.</p>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 space-y-1.5 text-emerald-200">
            <p className="font-bold text-emerald-300 flex items-center gap-1.5">
              <span>3. Share Tab with Audio</span>
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            </p>
            <p className="text-[11px] text-gray-300">
              Inside Google Meet, click <strong>"Share Screen"</strong> → select <strong>"Chrome Tab"</strong> → choose the StreamVault movie tab and check <strong>"Share tab audio"</strong>.
            </p>
          </div>
        </div>

        <div className="pt-2 text-center border-t border-white/10">
          <Link
            href="/"
            className="text-xs text-gray-400 hover:text-white transition-colors inline-flex items-center gap-1.5 font-semibold"
          >
            <Home className="w-4 h-4" /> Back to StreamVault Home
          </Link>
        </div>
      </div>
    </div>
  );
}
