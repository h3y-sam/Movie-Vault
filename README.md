# Heystream

> StremioTV local clone using a MovieBox API backend for movie and TV playback, TMDB metadata, and synchronized Watch Together rooms.

The main Next.js App Router app now resolves movies and series through the bundled `moviebox-backend/` FastAPI service and plays the backend's proxied/transcoded media URL. TMDB remains the metadata source; Pusher powers synchronized "Watch Together" rooms and Live TV remains a separate feature. Companion folders include `vault-player/`, `stream-box-master/`, and `stremiotv-twa/`.

## Features

- Movie and TV playback resolved through the bundled MovieBox FastAPI backend
- Local media proxy for CORS-protected sources and FFmpeg H.265-to-H.264 compatibility playback
- HLS playback via hls.js
- Watch Together synchronized rooms via Pusher (server-side broadcast auth + client presence)
- TMDB metadata integration via `TMDB_ACCESS_TOKEN`
- Live TV channel aggregation
- HeroUI + Framer Motion + Swiper UI with lucide-react icons and Zustand state
- Provider health helpers `scripts/scan-itcnbd.js` and `scripts/scan-pishow.js`
- Android companion components (TWA + stream-box project)

## Tech Stack

- Next.js 16 (App Router)
- React
- TypeScript
- Tailwind CSS
- HeroUI (@heroui/react)
- Framer Motion
- hls.js
- Pusher / pusher-js
- Swiper
- Zustand
- lucide-react

## Project Structure

```text
docs/
  DESIGN.md
  DOCUMENTATION.md
public/  (+2 more)
  logo/
  favicon.png
  file.svg
  globe.svg
  logo.png
  manifest.json
  mockup-backdrop.png
  next.svg
  no-backdrop.svg
  no-image.svg
  offline.html
  service-worker.js
  stremio-tv.apk
moviebox-backend/
  moviebox_api_server.py
  run_server_local.py
  moviebox_api/
src/
  app/
  components/
  hooks/
  lib/
  store/
  types/
stream-box-master/
  stream-box-master/
stremiotv-twa/  (+2 more)
  app/
  gradle/
  android.keystore
  app-release-bundle.aab
  app-release-signed.apk
  app-release-signed.apk.idsig
  app-release-unsigned-aligned.apk
  build.gradle
  gradle.properties
  gradlew
  gradlew.bat
  manifest-checksum.txt
  settings.gradle
vault-player/
  scripts/
  src/
  README.md
  next-env.d.ts
  next.config.js
  package.json
  postcss.config.js
  tailwind.config.js
  tsconfig.json
.gitignore
AGENTS.md
CLAUDE.md
README.md
README.old.md
eslint.config.mjs
next-env.d.ts
next.config.ts
package.json
postcss.config.mjs
... +1 more files
```

## Getting Started

### Prerequisites

- Node.js 20+ and npm
- Python 3.11+ and pip for `moviebox-backend/`
- FFmpeg available at the path configured by `FFMPEG_BIN` in `moviebox-backend/run_server_local.py`
- TMDB and Pusher credentials as needed by the existing metadata and Watch Together features

### Start the MovieBox backend

In one terminal:

```powershell
cd moviebox-backend
py -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python run_server_local.py
```

The API listens at `http://127.0.0.1:8000`.

### Start StremioTV

In a second terminal:

```powershell
npm ci
npm run dev
```

Open `http://localhost:3000`. The local `.env.local` should set `NEXT_PUBLIC_MOVIEBOX_API_URL=http://127.0.0.1:8000`.

### Environment Variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_MOVIEBOX_API_URL` | Browser-visible MovieBox API base URL; defaults to `http://127.0.0.1:8000` |
| `MOVIEBOX_API_URL` | MovieBox API base URL used by Next.js route handlers |
| `TMDB_ACCESS_TOKEN` | TMDB API read access token for movie/TV metadata |
| `PUSHER_APP_ID`, `PUSHER_APP_SECRET`, `PUSHER_APP_KEY`, `PUSHER_APP_CLUSTER` | Server-side Pusher credentials for Watch Together channels |
| `NEXT_PUBLIC_PUSHER_APP_KEY`, `NEXT_PUBLIC_PUSHER_APP_CLUSTER` | Client-side Pusher key and cluster |

For a Vercel deployment, the MovieBox API must be reachable from viewers' browsers; `127.0.0.1` only refers to each viewer's own device. Configure a reachable backend URL and its `CORS_ORIGINS` accordingly.

## Usage

- Movie/TV playback searches MovieBox using the TMDB title, then streams from the local MovieBox API.
- See `docs/DESIGN.md` and `docs/DOCUMENTATION.md` for the Watch Together protocol and architecture notes.

## Notes

- `.next/` and `node_modules/` are generated and intentionally excluded from the local clone.
- Keep `.env` and `.env.local` private; do not commit credentials.
- Original README is preserved as `README.old.md`.

## Links

- **Repository:** [https://github.com/h3y-sam/stremiotv](https://github.com/h3y-sam/stremiotv.git)
- **Category:** Web Apps
