# StreamVault (StremioTV) 🎬🍿

> A next-generation high-fidelity streaming media platform featuring 12+ multi-server failover providers, real-time synchronized **Watch Together** parties with WebRTC video/voice overlay, proprietary **Click Shield™** security protection, and Live TV channel aggregation.

---

## 🌟 Key Features

- **🎬 12+ Failover Stream Providers**: Automated health checking across 12+ backup servers (Peachify, StreamIMDB, VSEmbed, VidLink, VidKing, VidRock, Videasy, 2Embed, VidSrc, 111Movies, VidNest, EmbedMaster) with 99.9% uptime.
- **👥 Watch Together Sync Rooms**: Synchronized video playback (play, pause, seek, host heartbeat drift correction) over Pusher WebSockets.
- **📹 WebRTC P2P Video & Voice Chat**: Peer-to-peer face-cam overlays and mic audio directly rendered over the video player viewport.
- **💬 Real-Time Chat & Floating Reactions**: Instant room text messaging and animated canvas emoji reactions (`❤️`, `😂`, `🔥`, `😮`, `💯`, `🎉`, `🍿`).
- **🛡️ Click Shield™ Security Engine**: Intercepts popups, malicious window-hijacks, and click redirects on 3rd-party embed players without browser extensions.
- **📺 Live TV Aggregator**: Multi-country M3U playlist parser streaming channels from India, US, UK, Canada, and Australia.
- **🎧 Dual-Audio & Otaku Hub**: Quick filtering for Hindi Audio dubs, English, and subbed Japanese Anime.

---

## 🚀 Tech Stack

| Domain | Technologies |
| :--- | :--- |
| **Frontend Framework** | Next.js 16 (App Router), React 19, TypeScript |
| **Styling & Design** | TailwindCSS v4, HeroUI (`@heroui/react`), Lucide Icons, Framer Motion |
| **Real-Time Messaging** | Pusher Channels (`pusher`, `pusher-js`) |
| **Voice & Video Chat** | P2P WebRTC Mesh Architecture with ICE candidate signaling |
| **Media Playback** | HLS.js (`hls.js`) & Native HTML5 Video |
| **Security & Headers** | HSTS, CSP, SSRF Prevention, Anti-DDoS Rate Limiting, Input Sanitization, Iframe Sandboxing |

---

## 🔒 Security Architecture

StreamVault enforces enterprise-grade web application security defenses:

1. **HTTP Security Headers**: Enforces `Strict-Transport-Security` (HSTS), `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection: 1; mode=block`, and strict `Permissions-Policy`.
2. **SSRF Mitigation**: Prevents Server-Side Request Forgery in `/api/cors-proxy` by validating URLs and blocking loopbacks (`127.0.0.1`, `localhost`), private RFC 1918 ranges, cloud metadata (`169.254.169.254`, `metadata.google.internal`), octal/decimal IP notations, and IPv6 link-local addresses.
3. **Anti-DDoS Rate Limiting**: Server-side request rate-limiting with untampered IP extraction (`x-real-ip` / `x-forwarded-for`) and automatic memory cache cleanup.
4. **Input Sanitization**: HTML entity escaping on chat messages and user names, plus strict 20KB JSON payload size validation.
5. **Iframe Sandboxing**: `sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"` applied to embed players to prevent top-level window navigation hijackings.

---

## 🛠️ Environment Configuration

Create a `.env` file in the root directory:

```env
# TMDB API Access Token (Server-only secret)
TMDB_ACCESS_TOKEN=your_tmdb_access_token_here

# Pusher Channels Configuration (Server-only secrets)
PUSHER_APP_ID=your_pusher_app_id
PUSHER_APP_SECRET=your_pusher_app_secret
PUSHER_APP_KEY=your_pusher_app_key
PUSHER_APP_CLUSTER=your_pusher_cluster

# Client-side Pusher Configuration (Public)
NEXT_PUBLIC_PUSHER_APP_KEY=your_pusher_app_key
NEXT_PUBLIC_PUSHER_APP_CLUSTER=your_pusher_cluster
```

---

## 🏁 Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Build & Production Start

```bash
# Build production bundle
npm run build

# Start production server
npm start
```

---

## 📡 Real-Time Watch Together Protocol

Party synchronization is managed via Pusher channel `room-[CODE]`:

- `player_play` — Syncs playback start
- `player_pause` — Syncs playback pause
- `player_seek` — Synchronizes timeline seek/skip position immediately
- `player_heartbeat` — 2-second host pulse for tight 1–2s drift correction
- `player_sync` — Manual timeline broadcast to align all party members
- `chat_message` — Real-time chat messages
- `emoji_reaction` — Animated floating canvas reactions
- `webrtc_signal` — Peer-to-peer WebRTC SDP & ICE candidate exchange

---

## 📄 License & Documentation

For complete technical specifications, see the detailed [DOCUMENTATION.md](file:///d:/CODING/My%20Projects/StremioTV/streamvault/DOCUMENTATION.md).
