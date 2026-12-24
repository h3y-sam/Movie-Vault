<div align="center">

<img src="public/logo.png" width="120" alt="StremioTV logo" />

# StremioTV

### Movies, series, anime & live TV — in one clean streaming app

[![GitHub](https://img.shields.io/badge/GitHub-h3y--sam%2FMovie--Vault-181717?style=for-the-badge&logo=github)](https://github.com/h3y-sam/Movie-Vault)
[![Latest Release](https://img.shields.io/badge/Latest_Release-v1.0.1-F5B942?style=for-the-badge&logo=android&logoColor=000)](https://github.com/h3y-sam/Movie-Vault/releases/latest)
[![Download APK](https://img.shields.io/badge/Download-Android_APK-10B981?style=for-the-badge&logo=android&logoColor=fff)](https://github.com/h3y-sam/Movie-Vault/releases/latest/download/stremio-tv-mobile.apk)

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=fff)](package.json)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=fff)](package.json)
[![Flutter](https://img.shields.io/badge/Flutter-Mobile-02569B?logo=flutter&logoColor=fff)](mobile/pubspec.yaml)
[![FastAPI](https://img.shields.io/badge/FastAPI-MovieBox_backend-009688?logo=fastapi&logoColor=fff)](moviebox-backend/moviebox_api_server.py)
[![TMDB](https://img.shields.io/badge/TMDB-Metadata-01B4E4?logo=themoviedatabase&logoColor=fff)](#environment-variables)

[Features](#features) · [Download](#download-stremiotv-mobile) · [Tech Stack](#tech-stack) · [Project Structure](#project-structure) · [Getting Started](#getting-started) · [Mobile App](#mobile-app-flutter) · [Notes](#notes)

</div>

**StremioTV** is a streaming web app and Android mobile app for browsing and watching movies, series, anime, and live TV. The Next.js web app uses a bundled MovieBox FastAPI backend for playback resolution, TMDB for metadata, and Pusher for synchronized Watch Together rooms. The Flutter mobile app brings the same Indian MovieBox catalog to Android with a dark, yellow-accented native UI.

| | |
|---|---|
| 📦 **Repository** | <https://github.com/h3y-sam/Movie-Vault> |
| 📱 **Latest mobile release** | <https://github.com/h3y-sam/Movie-Vault/releases/latest> |
| 🤖 **Android package** | `com.stremiotv.mobile` (Android 7.0+, minSdk 24) |
| ☁️ **Default mobile backend** | `https://movie-vault-1-mx3d.onrender.com` |

---

## Table of Contents

- [Download StremioTV Mobile](#download-stremiotv-mobile)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Mobile App (Flutter)](#mobile-app-flutter)
- [Deployment Notes](#deployment-notes)
- [Notes](#notes)

---

## Download StremioTV Mobile

[![Download latest APK](https://img.shields.io/badge/Download-Latest_Universal_APK-F5B942?style=for-the-badge&logo=android&logoColor=000)](https://github.com/h3y-sam/Movie-Vault/releases/latest/download/stremio-tv-mobile.apk)

The **latest Android build** is always published on GitHub Releases. Use the universal APK unless you want a smaller ABI-specific download.

| Build | Direct download | Best for |
| --- | --- | --- |
| Universal APK | [`stremio-tv-mobile.apk`](https://github.com/h3y-sam/Movie-Vault/releases/latest/download/stremio-tv-mobile.apk) | Any Android phone, tablet, or emulator (arm64-v8a + armeabi-v7a + x86_64) |
| ARM64 APK | [`stremio-tv-mobile-arm64-v8a.apk`](https://github.com/h3y-sam/Movie-Vault/releases/latest/download/stremio-tv-mobile-arm64-v8a.apk) | Most modern Android phones (smaller download) |
| ARMv7 APK | [`stremio-tv-mobile-armeabi-v7a.apk`](https://github.com/h3y-sam/Movie-Vault/releases/latest/download/stremio-tv-mobile-armeabi-v7a.apk) | Older 32-bit Android devices |
| x86_64 APK | [`stremio-tv-mobile-x86_64.apk`](https://github.com/h3y-sam/Movie-Vault/releases/latest/download/stremio-tv-mobile-x86_64.apk) | x86_64 emulators and tablets |
| Checksums | [`SHA256SUMS.txt`](https://github.com/h3y-sam/Movie-Vault/releases/latest/download/SHA256SUMS.txt) | Verify downloaded files |

> **Install:** download the APK on your Android device, allow *Install unknown apps* for your browser/file manager if prompted, then open the APK.  
> The app uses application ID `com.stremiotv.mobile`, so it can install alongside the older web-view APK (`com.stremiotv.app`).

---

## Features

### Web app (Next.js)

- **Movie & TV playback** — resolves titles through the bundled MovieBox FastAPI backend and plays proxied/transcoded media URLs.
- **HLS playback** — `hls.js` player flow with local media proxy support for CORS-protected sources.
- **H.265 compatibility path** — FFmpeg-backed H.265 → H.264 compatibility playback via the backend.
- **TMDB metadata** — posters, backdrops, details and catalog metadata powered by TMDB.
- **Watch Together** — synchronized rooms backed by Pusher (server-side broadcast auth + client presence).
- **Live TV** — channel aggregation as a separate browsing/playback flow.
- **Modern UI** — Next.js App Router, HeroUI, Framer Motion, Swiper, lucide-react and Zustand state.
- **Provider health helpers** — `scripts/scan-itcnbd.js` and `scripts/scan-pishow.js` for provider checks.

### Mobile app (Flutter / Android)

- **Native Android experience** — dark theme with yellow accent, onboarding, and a smooth bottom navigation shell.
- **Indian MovieBox catalog** — home feed powered by the deployed MovieBox H5 backend (`Trending Now`, `Cinema`, curated rows).
- **Hero browse UI** — tabbed hero section, cover-flow carousel, quick actions and "For you" rows.
- **Search** — debounced search with trending title chips over the Indian catalog.
- **Detail screen** — synopsis, cast, metadata chips, season/episode selector, and "More like this".
- **Fullscreen player** — landscape playback with custom controls, ±10s double-tap seek, speed control, quality selection, keep-screen-on, and portrait restore on exit.
- **Watchlist** — save/remove titles locally with `shared_preferences`.
- **Configurable backend** — Profile screen can save/test/reset the MovieBox backend URL.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Web frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, HeroUI, Framer Motion, Swiper, Zustand, lucide-react |
| **Playback (web)** | hls.js, MovieBox stream resolver, local proxy / compat playback routes |
| **Realtime** | Pusher / pusher-js (Watch Together rooms) |
| **Metadata** | TMDB API |
| **Backend** | Python, FastAPI, MovieBox API client, FFmpeg compatibility pipeline |
| **Mobile** | Flutter 3.35 / Dart 3.9, `video_player`, `http`, `shared_preferences`, `cached_network_image` |
| **Release** | GitHub Releases (APK assets + SHA256 checksums) |

---

## Architecture

```mermaid
flowchart LR
    subgraph Clients["Clients"]
        WEB["Next.js web app<br/>(src/)"]
        MOB["Flutter Android app<br/>(mobile/)"]
    end

    subgraph Backend["MovieBox backend (moviebox-backend/)"]
        API["FastAPI server<br/>/home /search /detail /stream ..."]
        H5["MovieBox H5 BFF<br/>Indian catalog + search"]
        COMPAT["Proxy / HLS compat<br/>FFmpeg / media proxy"]
        API --> H5
        API --> COMPAT
    end

    subgraph External["External services"]
        TMDB["TMDB metadata"]
        PUSHER["Pusher<br/>Watch Together"]
        MB["MovieBox upstream media/catalog"]
    end

    WEB --> API
    MOB --> API
    WEB --> TMDB
    WEB --> PUSHER
    H5 --> MB
    COMPAT --> MB
```

---

## Project Structure

```text
Movie-Vault/
├── src/                         # Next.js App Router web app
│   ├── app/                     # Routes, pages, API handlers
│   ├── components/              # UI components
│   ├── hooks/                   # Client hooks
│   ├── lib/                     # Helpers / integrations
│   ├── store/                   # Zustand stores
│   └── types/                   # Shared TypeScript types
├── moviebox-backend/            # FastAPI MovieBox backend
│   ├── moviebox_api/            # MovieBox client, H5 client, utilities
│   ├── moviebox_api_server.py   # Main API server
│   ├── run_server_local.py      # Local runner
│   └── requirements.txt
├── mobile/                      # Flutter Android app
│   ├── lib/                     # Screens, services, models, theme, widgets
│   ├── android/                 # Android config / launcher / native channel
│   ├── assets/                  # Fonts
│   └── pubspec.yaml
├── public/                      # Static assets / PWA files
├── docs/                        # Design & documentation notes
├── scripts/                     # Provider scan helpers
├── stream-box-master/           # Companion project
├── stremiotv-twa/               # Android TWA companion (legacy)
├── vault-player/                # Companion player project
├── package.json
└── README.md
```

---

## Getting Started

### Prerequisites

| Requirement | Notes |
|---|---|
| **Node.js 20+** and npm | For the Next.js web app |
| **Python 3.11+** and pip | For `moviebox-backend/` |
| **FFmpeg** | Used by the backend for H.265 → H.264 compatibility playback (`FFMPEG_BIN` in `run_server_local.py`) |
| **TMDB access token** | Required for TMDB metadata |
| **Pusher credentials** | Required for Watch Together rooms |
| **Flutter 3.35+ / Android SDK** | Only if you want to build the mobile app |

### 1. Clone

```bash
git clone https://github.com/h3y-sam/Movie-Vault.git
cd Movie-Vault
```

### 2. Start the MovieBox backend

```powershell
cd moviebox-backend
py -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python run_server_local.py
```

The API listens at `http://127.0.0.1:8000`.

### 3. Start the web app

In a second terminal:

```powershell
npm ci
npm run dev
```

Open `http://localhost:3000`.

Set `NEXT_PUBLIC_MOVIEBOX_API_URL=http://127.0.0.1:8000` in `.env.local` for local development.

---

## Environment Variables

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_MOVIEBOX_API_URL` | Browser-visible MovieBox API base URL (local default: `http://127.0.0.1:8000`) |
| `MOVIEBOX_API_URL` | MovieBox API base URL used by Next.js route handlers |
| `TMDB_ACCESS_TOKEN` | TMDB API read access token for movie/TV metadata |
| `PUSHER_APP_ID` | Pusher app ID (server-side Watch Together) |
| `PUSHER_APP_SECRET` | Pusher app secret (server-side Watch Together) |
| `PUSHER_APP_KEY` | Pusher app key |
| `PUSHER_APP_CLUSTER` | Pusher cluster |
| `NEXT_PUBLIC_PUSHER_APP_KEY` | Client-side Pusher key |
| `NEXT_PUBLIC_PUSHER_APP_CLUSTER` | Client-side Pusher cluster |

> For a deployed web app, the MovieBox backend must be reachable from viewers' browsers. `127.0.0.1` only works on the same machine as the backend.

---

## Mobile App (Flutter)

The Android app lives in [`mobile/`](mobile/) and has its own README: [`mobile/README.md`](mobile/README.md).

### Build a release APK

```powershell
cd mobile
$env:JAVA_HOME = "C:\Program Files\Java\jdk-23"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
flutter pub get
flutter build apk --release
```

Output: `mobile/build/app/outputs/flutter-apk/app-release.apk`

### Useful mobile notes

- Default backend: `https://movie-vault-1-mx3d.onrender.com` (changeable in Profile → Server).
- Playback mirrors the web flow: HEVC/MPD streams use `/play-compat-hls/.../playlist.m3u8`; direct streams use `/proxy-media`.
- The mobile app uses the MovieBox H5 web BFF for Indian catalog/search, which works well on cloud hosts outside India.

---

## Deployment Notes

- **Web app:** can be deployed to Vercel/Node hosts, but the MovieBox backend must be publicly reachable and CORS-configured for the frontend origin.
- **MovieBox backend:** deploy as a Python web service (Render/Fly/etc.). The H5 BFF home/search path is used for Indian catalog support.
- **Mobile releases:** publish APKs to GitHub Releases; the README download links use `/releases/latest/download/...` so they always point to the newest release.

---

## Notes

- `.env` and `.env.local` are intentionally ignored — keep credentials local.
- `mobile/` build artifacts are ignored (`mobile/build/`).
- The old web-view APK (`public/stremio-tv.apk`, package `com.stremiotv.app`) is different from the new Flutter app (`com.stremiotv.mobile`).
- Watch Together and metadata behavior depend on valid Pusher/TMDB configuration.

## Credits

- Built by [@h3y-sam](https://github.com/h3y-sam) / [@mrtopr](https://github.com/mrtopr)
- Metadata via [TMDB](https://www.themoviedb.org/)
- Realtime rooms via [Pusher](https://pusher.com/)
- Web UI built with Next.js, HeroUI, Tailwind CSS, Framer Motion, Swiper and Zustand
- Mobile app built with Flutter

<p align="center"><em>StremioTV — pick a title, press play, settle in.</em></p>
