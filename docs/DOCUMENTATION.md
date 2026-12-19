# StreamVault (StremioTV) — Platform Documentation

Welcome to the official technical documentation for **StreamVault** (StremioTV), a modern streaming media platform built with Next.js 16, React 19, Pusher Channels, WebRTC, and TailwindCSS.

---

## 1. Executive Summary

StreamVault delivers a cinematic streaming experience featuring an multi-provider failover engine, real-time synchronized **Watch Together** parties with integrated WebRTC video/voice chat, built-in **Click Shield™** security protection, and a **Live TV** channel aggregator.

---

## 2. Technology Stack & System Architecture

### Frontend Layer
- **Framework**: Next.js 16 (App Router)
- **UI & Components**: React 19, HeroUI (`@heroui/react`), Lucide Icons, Framer Motion
- **Styling**: TailwindCSS v4 with custom dark mode design system tokens
- **State Management**: Zustand & React Hooks

### Real-Time & Networking Layer
- **WebSocket Broadcasting**: Pusher Channels (`pusher` server SDK, `pusher-js` client SDK)
- **Peer-to-Peer Video/Voice**: WebRTC Mesh Architecture with ICE candidate exchange
- **Media Streaming**: HLS.js (`hls.js`) for HTTP Live Streaming & Native HTML5 Video

### Backend & API Layer
- **Runtime**: Next.js API Routes (Node.js Serverless / Edge Runtime)
- **Data Integrations**: TMDB (The Movie Database) v3 API & IPTV-org M3U Feeds
- **Proxy Services**: Custom CORS Bypass & HLS Stream Rewrite Proxy

---

## 3. Core Features

### 🎬 Multi-Server Failover Engine
StreamVault integrates 12+ backup video streaming providers (including Peachify, StreamIMDB, VSEmbed, VidLink, VidKing, VidRock, Videasy, 2Embed, VidSrc, 111Movies, VidNest, and EmbedMaster).
- **Automated Health Check**: Seamless failover switches playback sources if a server is offline or buffering.
- **Dual-Audio & Subtitles**: Filter by Hindi Audio dubs, English, or Japanese Otaku anime subbed streams.

### 👥 Watch Together Rooms
- **Real-Time Sync**: Synchronizes play, pause, seek, and heartbeat events across all party members using Pusher WebSockets.
- **WebRTC Face-Cam & Voice Overlay**: Built-in peer-to-peer video cameras and mic audio controls rendered directly on top of the video viewport.
- **Interactive Chat & Emoji Reactions**: Real-time room text chat and floating animated canvas emoji reactions (`❤️`, `😂`, `🔥`, `😮`, `💯`, `🎉`, `🍿`).

### 🛡️ Click Shield™ Security Layer
- **Ad & Popup Interception**: Client-side event capturing and window override protection that blocks unauthorized popups and ad redirects.
- **Server-Side Security**: HTTP security headers (HSTS, CSP, X-Frame-Options), anti-DDoS IP rate limiting, and SSRF prevention in stream proxy endpoints.

### 📺 Live TV Aggregator
- Multi-country M3U parsing engine fetching live news, sports, and entertainment channels from India, US, UK, Canada, and Australia.

---

## 4. Security Architecture

| Security Domain | Implementation Details |
| :--- | :--- |
| **HTTP Security Headers** | `Strict-Transport-Security` (HSTS), `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection: 1; mode=block`, and strict `Permissions-Policy`. |
| **SSRF Mitigation** | Strict protocol checks (`http:`, `https:`) and IP validation in `/api/cors-proxy` blocking loopbacks (`127.0.0.1`, `localhost`), private RFC 1918 ranges, cloud metadata (`169.254.169.254`, `metadata.google.internal`), octal/decimal IP formats, and IPv6 link-local addresses. |
| **Rate Limiting** | Server-side IP rate limiting (`x-real-ip` / untampered proxy IP) protecting room creation, event broadcasting, and stream proxy routes. Includes automatic cache cleanup to prevent memory leaks. |
| **Input Sanitization** | HTML entity escaping on chat messages, room display names, and payload size bounds checks (20KB limit) to prevent XSS and DoS attacks. |
| **Iframe Sandboxing** | `sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"` applied to embed player frames to prevent top-level window navigation hijackings. |

---

## 5. Real-Time Protocol & Event Specification

Room events are transmitted over Pusher channel `room-[CODE]`:

| Event Name | Payload Structure | Purpose |
| :--- | :--- | :--- |
| `player_play` | `{ currentTime: number, hostId: string }` | Broadcasts playback start |
| `player_pause` | `{ currentTime: number, hostId: string }` | Broadcasts playback pause |
| `player_seek` | `{ currentTime: number, isPlaying: boolean, hostId: string }` | Synchronizes timeline seek/skip |
| `player_heartbeat` | `{ currentTime: number, isPlaying: boolean, hostId: string }` | 2-second host heartbeat for tight timeline drift correction |
| `player_sync` | `{ currentTime: number, isPlaying: boolean, forMemberId?: string }` | Full room timeline synchronization broadcast |
| `chat_message` | `{ id: string, memberId: string, memberName: string, text: string, timestamp: number }` | Real-time chat message |
| `emoji_reaction` | `{ id: string, emoji: string, memberId: string, x: number }` | Floating emoji reaction |
| `webrtc_signal` | `{ senderId: string, targetId: string, signal: WebRTCSignal }` | P2P WebRTC SDP offer/answer/ICE candidate routing |

---

## 6. Environment Setup & Deployment

### Required Environment Variables (`.env`)
```env
# TMDB API Access Token (Server-only)
TMDB_ACCESS_TOKEN=your_tmdb_jwt_token

# Pusher Channels Configuration (Server-only secrets)
PUSHER_APP_ID=your_pusher_app_id
PUSHER_APP_SECRET=your_pusher_app_secret
PUSHER_APP_KEY=your_pusher_app_key
PUSHER_APP_CLUSTER=your_pusher_cluster

# Client-side Pusher Configuration (Public)
NEXT_PUBLIC_PUSHER_APP_KEY=your_pusher_app_key
NEXT_PUBLIC_PUSHER_APP_CLUSTER=your_pusher_cluster
```

### Installation & Execution Commands
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```
