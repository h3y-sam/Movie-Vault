'use client';

import React, { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, CameraOff, Mic, MicOff, EyeOff, Video, Monitor, MonitorOff } from 'lucide-react';
import { Button, Tooltip, Avatar } from '@heroui/react';
import { useRoomStore } from '@/store/roomStore';

interface WebRTCVideoOverlayProps {
  localStream: MediaStream | null;
  remoteStreams: Map<string, MediaStream>;
  onToggleCamera: () => void;
  onToggleMic: () => void;
  onToggleScreenShare?: () => void;
}

interface SingleVideoCardProps {
  stream: MediaStream | null;
  memberName: string;
  avatar: string;
  color: string;
  isLocal?: boolean;
  isSpeaking?: boolean;
  isMuted?: boolean;
  hasVideo?: boolean;
}

const SingleVideoCard: React.FC<SingleVideoCardProps> = ({
  stream,
  memberName,
  avatar,
  color,
  isLocal = false,
  isSpeaking = false,
  isMuted = false,
  hasVideo = true,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});
    }
  }, [stream, hasVideo]);

  return (
    <motion.div
      initial={{ scale: 0.85, opacity: 0, x: 20 }}
      animate={{ scale: 1, opacity: 1, x: 0 }}
      exit={{ scale: 0.85, opacity: 0, x: 20 }}
      className={`relative w-40 h-28 rounded-2xl overflow-hidden bg-[#0d111d]/90 backdrop-blur-xl border-2 transition-all shadow-2xl shrink-0 ${
        isSpeaking ? 'border-rose-500 shadow-rose-500/40 ring-2 ring-rose-500/20' : 'border-white/15'
      }`}
    >
      {/* Realtime Video Feed */}
      {stream && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className={`w-full h-full object-cover ${isLocal ? 'scale-x-[-1]' : ''} ${hasVideo ? 'block' : 'hidden'}`}
        />
      )}

      {/* Avatar Fallback View when camera is OFF */}
      {(!stream || !hasVideo) && (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#131827] to-[#080b12] p-2">
          <Avatar
            aria-label={memberName}
            className="w-10 h-10 text-base font-bold mb-1 shadow-md border border-white/20"
            style={{ backgroundColor: color }}
          >
            <Avatar.Fallback>{avatar}</Avatar.Fallback>
          </Avatar>
          <span className="text-[11px] text-gray-300 font-semibold truncate max-w-full px-1">
            {memberName}
          </span>
        </div>
      )}

      {/* Glassmorphic Name & Audio Status Pill */}
      <div className="absolute bottom-1.5 left-1.5 right-1.5 px-2 py-1 rounded-lg bg-black/70 backdrop-blur-md flex items-center justify-between text-[10px] text-white font-semibold border border-white/10">
        <span className="truncate max-w-[85px]">{isLocal ? `${memberName} (You)` : memberName}</span>
        <div className="flex items-center gap-1">
          {isMuted ? (
            <MicOff className="w-3 h-3 text-rose-400" />
          ) : (
            <Mic className={`w-3 h-3 ${isSpeaking ? 'text-emerald-400 animate-pulse' : 'text-emerald-400/80'}`} />
          )}
        </div>
      </div>
    </motion.div>
  );
};

export const WebRTCVideoOverlay: React.FC<WebRTCVideoOverlayProps> = ({
  localStream,
  remoteStreams,
  onToggleCamera,
  onToggleMic,
  onToggleScreenShare,
}) => {
  const { myId, myName, myAvatar, myColor, members, isCameraOn, isMicOn, isScreenSharing, screenShareMemberId, videoOverlayMode, setVideoOverlayMode } =
    useRoomStore();

  const isLocalSharing = isScreenSharing && screenShareMemberId === myId;

  if (videoOverlayMode === 'hidden') {
    return (
      <div className="absolute top-14 right-4 z-40">
        <Tooltip>
          <Button
            size="sm"
            variant="ghost"
            onPress={() => setVideoOverlayMode('floating')}
            className="bg-black/80 backdrop-blur-xl text-white/90 hover:text-white border border-white/20 px-3 py-1.5 rounded-xl text-xs font-bold shadow-2xl flex items-center gap-1.5"
          >
            <Video className="w-3.5 h-3.5 text-emerald-400" />
            <span>Show Cams</span>
          </Button>
          <Tooltip.Content>Show Connected User Cams</Tooltip.Content>
        </Tooltip>
      </div>
    );
  }

  return (
    <div className="absolute top-14 right-4 z-40 flex flex-col items-end gap-2.5 max-w-[240px] pointer-events-none">
      {/* Action Controls Bar with explicit Mic, Cam & Screen Share buttons */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-black/80 backdrop-blur-xl border border-white/20 shadow-2xl pointer-events-auto shrink-0">
        {/* Screen Share Button */}
        {onToggleScreenShare && (
          <Tooltip>
            <Button
              size="sm"
              variant={isLocalSharing ? 'danger' : 'ghost'}
              onPress={onToggleScreenShare}
              className={`px-2.5 py-1 text-xs font-bold rounded-xl flex items-center gap-1 transition-all ${
                isLocalSharing
                  ? 'bg-rose-600 text-white border border-rose-500 shadow-lg'
                  : 'bg-white/10 text-white hover:bg-rose-500/20 hover:text-rose-300'
              }`}
            >
              {isLocalSharing ? <MonitorOff className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5 text-rose-400" />}
              <span>{isLocalSharing ? 'Stop Share' : 'Share Screen'}</span>
            </Button>
            <Tooltip.Content>{isLocalSharing ? 'Stop Sharing Screen' : 'Share Screen + System Audio with Room'}</Tooltip.Content>
          </Tooltip>
        )}

        {/* Cam Toggle Button */}
        <Button
          size="sm"
          variant={isCameraOn ? 'primary' : 'danger-soft'}
          onPress={onToggleCamera}
          className={`px-2.5 py-1 text-xs font-bold rounded-xl flex items-center gap-1 transition-all ${
            isCameraOn
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500 hover:text-white'
              : 'bg-rose-500/20 text-rose-400 border border-rose-500/40 hover:bg-rose-500 hover:text-white'
          }`}
        >
          {isCameraOn ? <Camera className="w-3.5 h-3.5" /> : <CameraOff className="w-3.5 h-3.5" />}
          <span>{isCameraOn ? 'Cam ON' : 'Cam OFF'}</span>
        </Button>

        {/* Mic Toggle Button */}
        <Button
          size="sm"
          variant={isMicOn ? 'primary' : 'danger-soft'}
          onPress={onToggleMic}
          className={`px-2.5 py-1 text-xs font-bold rounded-xl flex items-center gap-1 transition-all ${
            isMicOn
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500 hover:text-white'
              : 'bg-rose-500/20 text-rose-400 border border-rose-500/40 hover:bg-rose-500 hover:text-white'
          }`}
        >
          {isMicOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
          <span>{isMicOn ? 'Mic ON' : 'Mic OFF'}</span>
        </Button>

        {/* Hide Overlay Toggle */}
        <Tooltip>
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            onPress={() => setVideoOverlayMode('hidden')}
            className="p-1 min-w-0 w-7 h-7 text-white/60 hover:text-white rounded-lg hover:bg-white/10"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </Button>
          <Tooltip.Content>Hide Cams</Tooltip.Content>
        </Tooltip>
      </div>

      {/* Connected User Cams Vertical List (Right Side) */}
      <div className="flex flex-col gap-2.5 pointer-events-auto max-h-[calc(100vh-180px)] overflow-y-auto pr-1">
        <AnimatePresence>
          {/* Local User Card */}
          <SingleVideoCard
            key={myId}
            stream={localStream}
            memberName={myName || 'You'}
            avatar={myAvatar}
            color={myColor}
            isLocal
            hasVideo={isCameraOn}
            isMuted={!isMicOn}
          />

          {/* Connected Remote Members Cards */}
          {members
            .filter((m) => m.id !== myId)
            .map((m) => (
              <SingleVideoCard
                key={m.id}
                stream={remoteStreams.get(m.id) || null}
                memberName={m.name}
                avatar={m.avatar}
                color={m.color}
                hasVideo={m.hasVideo}
                isMuted={m.isMuted}
                isSpeaking={m.isSpeaking}
              />
            ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
export default WebRTCVideoOverlay;
