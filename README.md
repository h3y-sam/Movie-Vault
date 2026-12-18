# Heystream

> Next.js streaming platform with multi-provider failover playback, TMDB metadata and synchronized Watch Together rooms.

Next.js App Router streaming front-end that plays movies/TV through multiple embed/stream providers with automatic failover, uses TMDB metadata, and integrates Pusher for synchronized "Watch Together" parties plus Live TV channel aggregation. Companion folders in the project: `vault-player/` (standalone Next.js player app), `stream-box-master/` (Android/Gradle project) and `stremiotv-twa/` (Trusted Web Activity Android artifacts). Design and architecture docs were moved to `docs/` (`DESIGN.md`, `DOCUMENTATION.md`).

## Features

- Multi-provider failover playback across 12+ embed sources (Peachify, StreamIMDB, VSEmbed, VidLink, VidKing, VidRock, Videasy, 2Embed, VidSrc, 111Movies, VidNest, EmbedMaster)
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
scripts/
  scan-itcnbd.js
  scan-pishow.js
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
- TMDB API read access token
- Pusher app credentials for Watch Together rooms

### Installation

```bash
npm install
copy .env.example .env.local   # then fill in values (root .env holds local values)
```

### Run

```bash
npm run dev      # Next.js dev server (http://localhost:3000)
npm run build    # production build
npm start        # start production server
npm run lint
```

### Environment Variables

| Variable | Purpose |
| --- | --- |
| `TMDB_ACCESS_TOKEN` | TMDB API read access token for movie/TV metadata |
| `PUSHER_APP_ID`, `PUSHER_APP_SECRET`, `PUSHER_APP_KEY`, `PUSHER_APP_CLUSTER` | Server-side Pusher credentials for Watch Together channels |
| `NEXT_PUBLIC_PUSHER_APP_KEY`, `NEXT_PUBLIC_PUSHER_APP_CLUSTER` | Client-side Pusher key and cluster |

## Usage

- Run `node scripts/scan-itcnbd.js` or `node scripts/scan-pishow.js` to probe provider availability.
- See `docs/DESIGN.md` and `docs/DOCUMENTATION.md` for the real-time Watch Together protocol and architecture notes.

## Notes

- Playback relies on third-party providers; availability varies and content legality depends on your jurisdiction — this project does not host media files.
- `tsconfig.tsbuildinfo` is a local build artifact; `.next/` and `node_modules/` are excluded from the overview.
- Original README (feature list, env table, protocol, getting started) is preserved as `README.old.md`.

## Links

- **Repository:** [https://github.com/h3y-sam/heystream](https://github.com/h3y-sam/heystream.git)
- **Category:** Web Apps
