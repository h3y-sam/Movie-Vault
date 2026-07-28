'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRoomStore } from '@/store/roomStore';
import { toast } from '@heroui/react';
import type { WebRTCSignalPayload } from '@/types/room.types';

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

interface UseWebRTCOptions {
  sendSignal: (signal: WebRTCSignalPayload['signal'], targetId: string) => void;
  sendMediaState: (hasVideo: boolean, hasAudio: boolean, isMuted: boolean) => void;
  sendScreenShareState?: (isSharing: boolean) => void;
}

export function useWebRTC({ sendSignal, sendMediaState, sendScreenShareState }: UseWebRTCOptions) {
  const {
    myId,
    members,
    isCameraOn,
    isMicOn,
    isScreenSharing,
    screenShareMemberId,
    setCameraOn,
    setMicOn,
    setScreenSharing,
    updateMemberMediaState,
  } = useRoomStore();

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());
  const [remoteScreenStreams, setRemoteScreenStreams] = useState<Map<string, MediaStream>>(new Map());

  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceCandidatesRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const speakingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Sync refs
  useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  useEffect(() => {
    screenStreamRef.current = screenStream;
  }, [screenStream]);

  // Helper to process buffered ICE candidates once remote description is set
  const processPendingIceCandidates = useCallback(async (senderId: string, pc: RTCPeerConnection) => {
    const candidates = pendingIceCandidatesRef.current.get(senderId);
    if (candidates && candidates.length > 0) {
      for (const candidate of candidates) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      }
      pendingIceCandidatesRef.current.set(senderId, []);
    }
  }, []);

  // ─── Initialize audio level detection (Active Speaker) ────────────────────
  const setupAudioAnalysis = useCallback((stream: MediaStream) => {
    try {
      const audioTrack = stream.getAudioTracks()[0];
      if (!audioTrack) return;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      if (speakingIntervalRef.current) clearInterval(speakingIntervalRef.current);
      speakingIntervalRef.current = setInterval(() => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        const isSpeaking = average > 25; // threshold
        updateMemberMediaState(myId, { isSpeaking });
      }, 200);
    } catch (err) {
      console.warn('Audio analysis setup failed:', err);
    }
  }, [myId, updateMemberMediaState]);

  // ─── Create RTCPeerConnection for target peer ────────────────────────────
  const createPeerConnection = useCallback(
    (targetId: string): RTCPeerConnection => {
      if (peerConnectionsRef.current.has(targetId)) {
        return peerConnectionsRef.current.get(targetId)!;
      }

      const pc = new RTCPeerConnection(ICE_SERVERS);
      peerConnectionsRef.current.set(targetId, pc);

      // Add local camera/mic tracks if stream active
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current!);
        });
      }

      // Add local screen share tracks if active
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, screenStreamRef.current!);
        });
      }

      // Handle ICE Candidate
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal(
            { type: 'candidate', candidate: event.candidate.toJSON() },
            targetId
          );
        }
      };

      // Handle Remote Stream Tracks with robust fallback
      pc.ontrack = (event) => {
        const stream = (event.streams && event.streams[0])
          ? event.streams[0]
          : new MediaStream([event.track]);

        setRemoteStreams((prev) => {
          const next = new Map(prev);
          const existing = next.get(targetId);
          if (existing) {
            if (!existing.getTracks().some((t) => t.id === event.track.id)) {
              existing.addTrack(event.track);
            }
            return new Map(next);
          }
          next.set(targetId, stream);
          return next;
        });

        if (event.streams && event.streams.length > 1) {
          const screenStreamRemote = event.streams[1];
          setRemoteScreenStreams((prev) => {
            const next = new Map(prev);
            next.set(targetId, screenStreamRemote);
            return next;
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed' || pc.connectionState === 'disconnected') {
          setRemoteStreams((prev) => {
            const next = new Map(prev);
            next.delete(targetId);
            return next;
          });
          setRemoteScreenStreams((prev) => {
            const next = new Map(prev);
            next.delete(targetId);
            return next;
          });
        }
      };

      return pc;
    },
    [sendSignal]
  );

  // ─── Initiate WebRTC Call to a new member ─────────────────────────────────
  const initiateCall = useCallback(
    async (targetId: string) => {
      try {
        const pc = createPeerConnection(targetId);
        if (pc.signalingState !== 'stable') return;

        // Ensure tracks are added if available
        if (localStreamRef.current) {
          const currentSenders = pc.getSenders();
          localStreamRef.current.getTracks().forEach((track) => {
            const exists = currentSenders.some((s) => s.track?.kind === track.kind);
            if (!exists) {
              pc.addTrack(track, localStreamRef.current!);
            }
          });
        }

        if (screenStreamRef.current) {
          const currentSenders = pc.getSenders();
          screenStreamRef.current.getTracks().forEach((track) => {
            const exists = currentSenders.some((s) => s.track?.id === track.id);
            if (!exists) {
              pc.addTrack(track, screenStreamRef.current!);
            }
          });
        }

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        sendSignal({ type: 'offer', sdp: offer }, targetId);
      } catch (err) {
        console.error('Error initiating WebRTC call to:', targetId, err);
      }
    },
    [createPeerConnection, sendSignal]
  );

  // ─── Process Incoming WebRTC Signals ──────────────────────────────────────
  const handleSignal = useCallback(
    async (senderId: string, signal: WebRTCSignalPayload['signal']) => {
      try {
        const pc = createPeerConnection(senderId);

        if (signal.type === 'offer' && signal.sdp) {
          if (pc.signalingState !== 'stable') {
            await Promise.all([
              pc.setLocalDescription({ type: 'rollback' }).catch(() => {}),
              pc.setRemoteDescription(new RTCSessionDescription(signal.sdp)),
            ]);
          } else {
            await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
          }
          await processPendingIceCandidates(senderId, pc);

          if (localStreamRef.current) {
            const currentSenders = pc.getSenders();
            localStreamRef.current.getTracks().forEach((track) => {
              const exists = currentSenders.some((s) => s.track?.kind === track.kind);
              if (!exists) {
                pc.addTrack(track, localStreamRef.current!);
              }
            });
          }

          if (screenStreamRef.current) {
            const currentSenders = pc.getSenders();
            screenStreamRef.current.getTracks().forEach((track) => {
              const exists = currentSenders.some((s) => s.track?.id === track.id);
              if (!exists) {
                pc.addTrack(track, screenStreamRef.current!);
              }
            });
          }

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendSignal({ type: 'answer', sdp: answer }, senderId);
        } else if (signal.type === 'answer' && signal.sdp) {
          if (pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
            await processPendingIceCandidates(senderId, pc);
          }
        } else if (signal.type === 'candidate' && signal.candidate) {
          if (pc.remoteDescription && pc.remoteDescription.type) {
            await pc.addIceCandidate(new RTCIceCandidate(signal.candidate)).catch(() => {});
          } else {
            const list = pendingIceCandidatesRef.current.get(senderId) || [];
            list.push(signal.candidate);
            pendingIceCandidatesRef.current.set(senderId, list);
          }
        }
      } catch (err) {
        console.warn('WebRTC signal handling notice:', err);
      }
    },
    [createPeerConnection, processPendingIceCandidates, sendSignal]
  );

  // ─── Toggle Camera ────────────────────────────────────────────────────────
  const toggleCamera = useCallback(async () => {
    const nextCameraState = !isCameraOn;
    setCameraOn(nextCameraState);

    if (nextCameraState) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } },
          audio: isMicOn,
        });

        setLocalStream(stream);
        setupAudioAnalysis(stream);

        // Add tracks to existing connections
        stream.getTracks().forEach((track) => {
          peerConnectionsRef.current.forEach((pc) => {
            const senders = pc.getSenders();
            const existingSender = senders.find((s) => s.track?.kind === track.kind);
            if (existingSender) {
              existingSender.replaceTrack(track);
            } else {
              pc.addTrack(track, stream);
            }
          });
        });

        // Trigger renegotiation with peers
        peerConnectionsRef.current.forEach((_, peerId) => {
          initiateCall(peerId);
        });

        sendMediaState(true, isMicOn, !isMicOn);
        updateMemberMediaState(myId, { hasVideo: true, hasAudio: isMicOn, isMuted: !isMicOn });
      } catch (err) {
        console.error('Failed to access camera:', err);
        setCameraOn(false);
        toast.danger('Camera permission denied or device unavailable.');
      }
    } else {
      if (localStreamRef.current) {
        localStreamRef.current.getVideoTracks().forEach((track) => track.stop());
      }
      sendMediaState(false, isMicOn, !isMicOn);
      updateMemberMediaState(myId, { hasVideo: false });
    }
  }, [isCameraOn, isMicOn, setCameraOn, setupAudioAnalysis, initiateCall, sendMediaState, updateMemberMediaState, myId]);

  // ─── Toggle Microphone ───────────────────────────────────────────────────
  const toggleMic = useCallback(async () => {
    const nextMicState = !isMicOn;
    setMicOn(nextMicState);

    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = nextMicState;
      });
      sendMediaState(isCameraOn, nextMicState, !nextMicState);
      updateMemberMediaState(myId, { hasAudio: nextMicState, isMuted: !nextMicState });
    } else if (nextMicState) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: isCameraOn,
          audio: true,
        });
        setLocalStream(stream);
        setupAudioAnalysis(stream);

        stream.getTracks().forEach((track) => {
          peerConnectionsRef.current.forEach((pc) => pc.addTrack(track, stream));
        });

        sendMediaState(isCameraOn, true, false);
        updateMemberMediaState(myId, { hasAudio: true, isMuted: false });
      } catch (err) {
        console.error('Failed to access microphone:', err);
        setMicOn(false);
        toast.danger('Microphone permission denied or device unavailable.');
      }
    }
  }, [isMicOn, isCameraOn, setMicOn, setupAudioAnalysis, sendMediaState, updateMemberMediaState, myId]);

  // ─── Stop Screen Share ───────────────────────────────────────────────────
  const stopScreenShare = useCallback(() => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
      setScreenStream(null);
    }
    setScreenSharing(false, null);
    if (sendScreenShareState) {
      sendScreenShareState(false);
    }
    // Renegotiate
    peerConnectionsRef.current.forEach((_, peerId) => {
      initiateCall(peerId);
    });
  }, [setScreenSharing, sendScreenShareState, initiateCall]);

  // ─── Toggle Screen Share ─────────────────────────────────────────────────
  const toggleScreenShare = useCallback(async () => {
    if (isScreenSharing && screenShareMemberId === myId) {
      stopScreenShare();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' } as any,
        audio: true,
      });

      setScreenStream(stream);
      setScreenSharing(true, myId);
      if (sendScreenShareState) {
        sendScreenShareState(true);
      }

      // Handle user stopping share via browser UI bar
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.onended = () => {
          stopScreenShare();
        };
      }

      // Add screen share tracks to existing peer connections
      stream.getTracks().forEach((track) => {
        peerConnectionsRef.current.forEach((pc) => {
          pc.addTrack(track, stream);
        });
      });

      // Trigger renegotiation with peers
      peerConnectionsRef.current.forEach((_, peerId) => {
        initiateCall(peerId);
      });

      toast.success('Started sharing screen & audio with room!');
    } catch (err) {
      console.warn('Screen share canceled or failed:', err);
    }
  }, [isScreenSharing, screenShareMemberId, myId, stopScreenShare, setScreenSharing, sendScreenShareState, initiateCall]);

  // Clean up peer connections when members leave
  useEffect(() => {
    const memberIds = new Set(members.map((m) => m.id));
    peerConnectionsRef.current.forEach((pc, targetId) => {
      if (!memberIds.has(targetId)) {
        pc.close();
        peerConnectionsRef.current.delete(targetId);
        setRemoteStreams((prev) => {
          const next = new Map(prev);
          next.delete(targetId);
          return next;
        });
        setRemoteScreenStreams((prev) => {
          const next = new Map(prev);
          next.delete(targetId);
          return next;
        });
      }
    });
  }, [members]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (speakingIntervalRef.current) clearInterval(speakingIntervalRef.current);
      if (audioContextRef.current) audioContextRef.current.close();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      peerConnectionsRef.current.forEach((pc) => pc.close());
    };
  }, []);

  return {
    localStream,
    screenStream,
    remoteStreams,
    remoteScreenStreams,
    toggleCamera,
    toggleMic,
    toggleScreenShare,
    stopScreenShare,
    handleSignal,
    initiateCall,
  };
}
