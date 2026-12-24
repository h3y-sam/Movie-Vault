# StremioTV Mobile (Flutter)

A dark, yellow-accented mobile movie & series app for Android that streams from the
StremioTV MovieBox backend (default: `https://movie-vault-1-mx3d.onrender.com`).

## Download (latest version)

- **Universal APK (all Android devices):** [stremio-tv-mobile.apk](https://github.com/h3y-sam/Movie-Vault/releases/latest/download/stremio-tv-mobile.apk)
- **ARM64 phones:** [stremio-tv-mobile-arm64-v8a.apk](https://github.com/h3y-sam/Movie-Vault/releases/latest/download/stremio-tv-mobile-arm64-v8a.apk)
- **Older 32-bit phones:** [stremio-tv-mobile-armeabi-v7a.apk](https://github.com/h3y-sam/Movie-Vault/releases/latest/download/stremio-tv-mobile-armeabi-v7a.apk)
- **x86_64 emulators/tablets:** [stremio-tv-mobile-x86_64.apk](https://github.com/h3y-sam/Movie-Vault/releases/latest/download/stremio-tv-mobile-x86_64.apk)
- **Checksums:** [SHA256SUMS.txt](https://github.com/h3y-sam/Movie-Vault/releases/latest/download/SHA256SUMS.txt)
- **All releases:** [GitHub Releases](https://github.com/h3y-sam/Movie-Vault/releases/latest)

Requires Android 7.0+ (minSdk 24), package `com.stremiotv.mobile`.

## Features

- Onboarding, Home with hero tabs and cover-flow carousel, curated rows
- Search (debounced, with trending title chips) over the Indian MovieBox catalog
- Detail screen with synopsis, cast, episodes + season selector, and "More like this"
- Landscape fullscreen player with custom controls, double-tap ±10s seek, speed and quality sheets
- Watchlist persisted locally with `shared_preferences`
- Profile with watchlist stats, configurable backend URL, connection test and reset

## Build

Requires Flutter 3.35+ (Dart 3.9+) and Android SDK.

```powershell
cd mobile
$env:JAVA_HOME = "C:\Program Files\Java\jdk-23"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
flutter build apk --release
```

The APK is written to `build/app/outputs/flutter-apk/app-release.apk`.

## Notes

- `applicationId` is `com.stremiotv.mobile` so it can be installed alongside the older
  webview APK (`com.stremiotv.app`).
- Playback mirrors the web app: HEVC/MPD streams go through
  `/play-compat-hls/{id}/playlist.m3u8`, everything else through `/proxy-media`.
- The backend URL can be changed at runtime from Profile → Server.
