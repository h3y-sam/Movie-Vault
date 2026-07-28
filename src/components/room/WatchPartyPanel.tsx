'use client';

import { useState, useEffect, useRef } from 'react';
import { useRoomStore } from '@/store/roomStore';
import { Send, Users, MessageSquare, ChevronLeft, ChevronRight, Crown, UserX, LogOut, Camera, CameraOff, Mic, MicOff, Monitor, MonitorOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button, Input, Chip, Card, Avatar } from '@heroui/react';

const REACTION_EMOJIS = ['❤️', '😂', '😮', '🔥', '💯', '👏', '😭', '👍'];

interface WatchPartyPanelProps {
  onSendMessage: (text: string) => void;
  onSendReaction: (emoji: string) => void;
  onKickMember?: (memberId: string) => void;
  onLeaveRoom?: () => void;
  onToggleCamera?: () => void;
  onToggleMic?: () => void;
  onToggleScreenShare?: () => void;
}

export default function WatchPartyPanel({ onSendMessage, onSendReaction, onKickMember, onLeaveRoom, onToggleCamera, onToggleMic, onToggleScreenShare }: WatchPartyPanelProps) {
  const {
    members,
    messages,
    myId,
    isHost,
    isPanelOpen,
    setPanelOpen,
    activeTab,
    setActiveTab,
    roomCode,
    isCameraOn,
    isMicOn,
    isScreenSharing,
    screenShareMemberId,
  } = useRoomStore();

  const isLocalSharing = isScreenSharing && screenShareMemberId === myId;

  const [copied, setCopied] = useState(false);
  const handleCopyLink = async () => {
    if (!roomCode) return;
    const url = typeof window !== 'undefined'
      ? `${window.location.origin}/room/${roomCode}`
      : `/room/${roomCode}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const [inputText, setInputText] = useState('');
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === 'chat' && isPanelOpen && chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, activeTab, isPanelOpen]);

  const handleSend = () => {
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  return (
    <div className="relative flex h-full">
      {/* Collapse/Expand Toggle Button */}
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        onPress={() => setPanelOpen(!isPanelOpen)}
        className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full z-50 min-w-0 w-8 h-10 p-0 rounded-l-xl rounded-r-none bg-[#0d111d] border-l border-y border-white/10 text-gray-400 hover:text-white hover:bg-[#161c2e]"
      >
        {isPanelOpen ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </Button>

      {/* Main Container */}
      <AnimatePresence initial={false}>
        {isPanelOpen && (
          <motion.div
            className="w-80 md:w-96 h-full flex flex-col border-l border-white/10 bg-[#07090f] overflow-hidden"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: typeof window !== 'undefined' && window.innerWidth < 640 ? 320 : 384, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: 'tween', duration: 0.3 }}
          >
            {/* Header Tabs */}
            <div className="flex border-b border-white/10 bg-[#0d111d]">
              <Button
                variant="ghost"
                onPress={() => setActiveTab('chat')}
                className={`flex-1 py-4 h-auto rounded-none border-b-2 font-semibold text-sm transition-all ${
                  activeTab === 'chat'
                    ? 'border-[var(--sv-red)] text-white bg-[var(--sv-red)]/5'
                    : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <MessageSquare className="w-4 h-4 mr-1.5" />
                Chat
                {messages.length > 0 && (
                  <Chip size="sm" variant="soft" color="danger" className="ml-1 px-1.5 py-0.5 text-[10px]">
                    {messages.length}
                  </Chip>
                )}
              </Button>

              <Button
                variant="ghost"
                onPress={() => setActiveTab('members')}
                className={`flex-1 py-4 h-auto rounded-none border-b-2 font-semibold text-sm transition-all ${
                  activeTab === 'members'
                    ? 'border-[var(--sv-red)] text-white bg-[var(--sv-red)]/5'
                    : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Users className="w-4 h-4 mr-1.5" />
                People
                <Chip size="sm" variant="secondary" className="ml-1 px-1.5 py-0.5 text-[10px] bg-white/10 text-gray-300">
                  {members.length}
                </Chip>
              </Button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-4 min-h-0">
              {activeTab === 'chat' ? (
                <div className="flex flex-col gap-3 h-full justify-end">
                  <div ref={chatContainerRef} className="flex-1 overflow-y-auto space-y-4 pr-1 min-h-0">
                    {messages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 p-4">
                        <MessageSquare className="w-8 h-8 mb-2 opacity-55 text-[var(--sv-red)]" />
                        <p className="text-sm font-semibold text-gray-400">Welcome to the Watch Party!</p>
                        <p className="text-xs text-gray-500 mt-1">Send a message to start conversing.</p>
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const isMe = msg.memberId === myId;
                        return (
                          <div
                            key={msg.id}
                            className={`flex gap-2.5 items-start ${isMe ? 'flex-row-reverse' : ''}`}
                          >
                            {/* Avatar */}
                            <Avatar
                              aria-label={msg.memberName}
                              className="w-8 h-8 flex-shrink-0"
                              style={{ background: `${msg.memberColor}15`, border: `1px solid ${msg.memberColor}` }}
                            >
                              <Avatar.Fallback className="text-sm">{msg.memberAvatar}</Avatar.Fallback>
                            </Avatar>
                            
                            {/* Content Bubble */}
                            <div className={`flex flex-col max-w-[75%] ${isMe ? 'items-end' : ''}`}>
                              <span className="text-xs font-semibold flex items-center gap-1" style={{ color: msg.memberColor }}>
                                {msg.memberName}
                                {msg.isHost && <Crown className="w-3 h-3 text-yellow-500 fill-yellow-500" />}
                              </span>
                              <div
                                className="mt-1 px-3.5 py-2 rounded-2xl text-sm leading-relaxed text-white break-words"
                                style={{
                                  background: isMe ? 'linear-gradient(135deg, #e11d48, #9f1239)' : 'rgba(255,255,255,0.06)',
                                  borderRadius: isMe ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                                }}
                              >
                                {msg.text}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : (
                /* Member List & Media Controls View */
                <div className="flex flex-col h-full justify-between gap-4">
                  <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                    {/* Media Controls Quick Card */}
                    <div className="p-3 rounded-xl bg-gradient-to-r from-red-950/40 via-neutral-900 to-neutral-950 border border-white/10 space-y-2">
                      <div className="text-xs font-bold text-gray-300 flex items-center justify-between">
                        <span>Face Cam, Voice & Screen Share</span>
                        <span className="text-[10px] text-emerald-400 font-mono">WebRTC Active</span>
                      </div>
                      {onToggleScreenShare && (
                        <Button
                          size="sm"
                          variant={isLocalSharing ? 'danger' : 'ghost'}
                          onPress={onToggleScreenShare}
                          className={`w-full text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 py-1.5 transition-all ${
                            isLocalSharing
                              ? 'bg-rose-600 text-white shadow-lg border border-rose-500'
                              : 'bg-white/10 text-white hover:bg-rose-500/20 hover:text-rose-300 border border-white/10'
                          }`}
                        >
                          {isLocalSharing ? <MonitorOff className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5 text-rose-400" />}
                          <span>{isLocalSharing ? 'Stop Screen Sharing' : 'Share Screen & Movie Audio'}</span>
                        </Button>
                      )}
                      <div className="flex items-center gap-2 pt-0.5">
                        <Button
                          size="sm"
                          variant={isCameraOn ? 'danger' : 'ghost'}
                          onPress={onToggleCamera}
                          className="flex-1 text-xs font-semibold rounded-lg flex items-center gap-1.5"
                        >
                          {isCameraOn ? <Camera className="w-3.5 h-3.5" /> : <CameraOff className="w-3.5 h-3.5" />}
                          {isCameraOn ? 'Camera On' : 'Turn On Cam'}
                        </Button>

                        <Button
                          size="sm"
                          variant={isMicOn ? 'danger' : 'ghost'}
                          onPress={onToggleMic}
                          className="flex-1 text-xs font-semibold rounded-lg flex items-center gap-1.5"
                        >
                          {isMicOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                          {isMicOn ? 'Mic On' : 'Unmute Mic'}
                        </Button>
                      </div>
                    </div>

                    <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 pt-1">
                      Active Members ({members.length})
                    </div>
                    {members.map((member) => (
                      <Card
                        key={member.id}
                        variant="transparent"
                        className="flex flex-row items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/5"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar
                            aria-label={member.name}
                            className="w-9 h-9"
                            style={{ background: `${member.color}15`, border: `1px solid ${member.color}` }}
                          >
                            <Avatar.Fallback className="text-lg">{member.avatar}</Avatar.Fallback>
                          </Avatar>
                          <div>
                            <div className="font-semibold text-sm text-white flex items-center gap-1">
                              {member.name}
                              {member.isHost && <Crown className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />}
                            </div>
                            <div className="text-[10px] text-gray-400 flex items-center gap-1.5">
                              <span>{member.id === myId ? 'You' : 'In Room'}</span>
                              {member.isHost && (
                                <>
                                  <span className="text-gray-600">•</span>
                                  <span className="text-[9px] font-bold text-yellow-500/80 uppercase tracking-wider">Host</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {/* Video/Audio Status Badges */}
                          {member.hasVideo && <Camera className="w-3.5 h-3.5 text-emerald-400" />}
                          {member.hasAudio && !member.isMuted ? (
                            <Mic className={`w-3.5 h-3.5 ${member.isSpeaking ? 'text-green-400 animate-pulse' : 'text-gray-300'}`} />
                          ) : (
                            <MicOff className="w-3.5 h-3.5 text-gray-500" />
                          )}
                          <span className="w-2 h-2 rounded-full bg-green-500" />

                          {/* Kick button */}
                          {isHost && member.id !== myId && !member.isHost && onKickMember && (
                            <Button
                              isIconOnly
                              size="sm"
                              variant="ghost"
                              onPress={() => {
                                if (confirm(`Remove ${member.name} from the room?`)) {
                                  onKickMember(member.id);
                                }
                              }}
                              className="p-1.5 min-w-0 w-7 h-7 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-400/10"
                            >
                              <UserX className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>

                  {/* Share Link & Exit Room actions */}
                  <div className="mt-auto pt-4 border-t border-white/5 space-y-3 shrink-0">
                    <Card variant="transparent" className="bg-white/5 border border-white/5 rounded-xl p-3">
                      <div className="text-xs font-semibold text-gray-300 mb-1.5 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[var(--sv-red)]" />
                        <span>Invite Friends</span>
                      </div>
                      <p className="text-[11px] text-gray-400 mb-2.5">
                        Share this code or link with friends to watch together.
                      </p>
                      <div className="flex items-center gap-2 bg-black/45 border border-white/10 rounded-lg p-1.5">
                        <span className="text-xs font-mono text-gray-300 truncate flex-1 pl-1">
                          {roomCode}
                        </span>
                        <Button
                          onPress={handleCopyLink}
                          size="sm"
                          variant="ghost"
                          className={`px-2.5 py-1.5 text-[11px] font-bold ${
                            copied ? 'bg-emerald-500/15 text-emerald-400' : 'bg-[var(--sv-red)]/15 text-[var(--sv-red)]'
                          }`}
                        >
                          {copied ? 'Copied!' : 'Copy Link'}
                        </Button>
                      </div>
                    </Card>

                    {onLeaveRoom && (
                      <Button
                        onPress={onLeaveRoom}
                        variant="ghost"
                        className="w-full py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 text-xs font-bold flex items-center justify-center gap-2 border border-red-500/15"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Exit Watch Room</span>
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Emoji Reactions Bar */}
            <div className="px-4 py-2 bg-[#0d111d] border-t border-white/10 flex justify-between gap-1">
              {REACTION_EMOJIS.map((emoji) => (
                <Button
                  key={emoji}
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  onPress={() => onSendReaction(emoji)}
                  className="text-lg hover:scale-125 min-w-0 w-8 h-8 p-0 rounded-lg hover:bg-white/10"
                >
                  {emoji}
                </Button>
              ))}
            </div>

            {/* Input Message Form */}
            {activeTab === 'chat' && (
              <div className="p-4 bg-[#0d111d] border-t border-white/10 flex items-center gap-2">
                <Input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="Send message..."
                  className="flex-1 px-4 py-2 rounded-xl text-sm text-white placeholder-gray-500 outline-none border border-white/10 bg-white/5 focus:border-[var(--sv-red)]"
                />
                <Button
                  isIconOnly
                  onPress={handleSend}
                  className="p-2.5 rounded-xl text-white bg-gradient-to-r from-[#e11d48] to-[#f43f5e] hover:brightness-110"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
