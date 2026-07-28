import { NextRequest, NextResponse } from 'next/server';
import { getRoom, updateRoom } from '@/lib/room-store';
import { pusherServer } from '@/lib/pusher-server';
import type { RoomEvent } from '@/types/room.types';
import { rateLimit } from '@/lib/rate-limiter';
import { sanitizeText, validatePayloadSize } from '@/lib/security';

interface Params {
  params: Promise<{ code: string }>;
}

export async function POST(req: NextRequest, { params }: Params) {
  // DDoS / Abuse Protection: Limit event posts to 60 requests/min per IP
  if (rateLimit(req, 60)) {
    return NextResponse.json({ error: 'Rate limit exceeded. Please slow down.' }, { status: 429 });
  }

  const rawBody = await req.text();
  if (!validatePayloadSize(rawBody, 20 * 1024)) {
    return NextResponse.json({ error: 'Payload size exceeds limit' }, { status: 413 });
  }

  const { code } = await params;
  const upperCode = code.toUpperCase();
  const room = getRoom(upperCode);

  if (!room) {
    return NextResponse.json({ error: 'Room not found' }, { status: 404 });
  }

  let event: RoomEvent;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const channel = `room-${upperCode}`;

  try {
    switch (event.type) {
      case 'server_change': {
        const { activeSource, hostId } = event.payload;
        if (room.hostId !== hostId) {
          return NextResponse.json({ error: 'Only the host can change servers' }, { status: 403 });
        }
        updateRoom(upperCode, (r) => ({
          ...r,
          activeSource,
        }));
        await pusherServer.trigger(channel, 'server_change', event.payload);
        break;
      }

      case 'player_sync':
      case 'player_play':
      case 'player_pause':
      case 'player_seek': {
        updateRoom(upperCode, (r) => ({
          ...r,
          playerState: {
            isPlaying: event.type === 'player_play' || (event.type === 'player_sync' && event.payload.isPlaying !== false),
            currentTime: event.payload.currentTime,
            updatedAt: Date.now(),
          },
        }));
        await pusherServer.trigger(channel, event.type, event.payload);
        break;
      }

      // Host broadcasts currentTime every ~20s so latecomers stay in sync
      case 'player_heartbeat': {
        updateRoom(upperCode, (r) => ({
          ...r,
          playerState: {
            ...r.playerState,
            currentTime: event.payload.currentTime,
            isPlaying: event.payload.isPlaying,
            updatedAt: Date.now(),
          },
        }));
        await pusherServer.trigger(channel, 'player_heartbeat', event.payload);
        break;
      }

      case 'chat_message': {
        const sanitizedMsg = {
          ...event.payload,
          text: sanitizeText(event.payload.text || '', 500),
          memberName: sanitizeText(event.payload.memberName || 'Guest', 30),
        };
        updateRoom(upperCode, (r) => ({
          ...r,
          messages: [...r.messages.slice(-199), sanitizedMsg],
        }));
        await pusherServer.trigger(channel, 'chat_message', sanitizedMsg);
        break;
      }

      case 'emoji_reaction': {
        await pusherServer.trigger(channel, 'emoji_reaction', event.payload);
        break;
      }

      case 'member_join': {
        const sanitizedMember = {
          ...event.payload,
          name: sanitizeText(event.payload.name || 'Guest', 30),
        };
        updateRoom(upperCode, (r) => ({
          ...r,
          members: [...r.members.filter((m) => m.id !== sanitizedMember.id), sanitizedMember],
        }));
        await pusherServer.trigger(channel, 'member_join', sanitizedMember);

        // Send full room state so the joining guest gets movie + player position
        const updated = getRoom(upperCode);
        if (updated) {
          await pusherServer.trigger(channel, 'room_state', updated);
          // Dedicated sync event so guest's player immediately seeks to host time
          await pusherServer.trigger(channel, 'player_sync', {
            currentTime: updated.playerState.currentTime,
            isPlaying: updated.playerState.isPlaying,
            forMemberId: event.payload.id,
          });
        }
        break;
      }

      case 'member_leave': {
        updateRoom(upperCode, (r) => ({
          ...r,
          members: r.members.filter((m) => m.id !== event.payload.memberId),
        }));
        await pusherServer.trigger(channel, 'member_leave', event.payload);
        break;
      }

      // Host removes a specific member (kick)
      case 'member_kick': {
        const { targetId, hostId } = event.payload;
        if (room.hostId !== hostId) {
          return NextResponse.json({ error: 'Only the host can kick members' }, { status: 403 });
        }
        updateRoom(upperCode, (r) => ({
          ...r,
          members: r.members.filter((m) => m.id !== targetId),
        }));
        // Notify all members — kicked user will self-redirect when they receive this
        await pusherServer.trigger(channel, 'member_kick', { targetId });
        break;
      }

      case 'webrtc_signal': {
        await pusherServer.trigger(channel, 'webrtc_signal', event.payload);
        break;
      }

      case 'media_state_change': {
        const { memberId, hasVideo, hasAudio, isMuted } = event.payload;
        updateRoom(upperCode, (r) => ({
          ...r,
          members: r.members.map((m) =>
            m.id === memberId ? { ...m, hasVideo, hasAudio, isMuted } : m
          ),
        }));
        await pusherServer.trigger(channel, 'media_state_change', event.payload);
        break;
      }

      default:
        return NextResponse.json({ error: 'Unknown event type' }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[room/event]', err);
    return NextResponse.json({ error: 'Failed to broadcast event' }, { status: 500 });
  }
}
