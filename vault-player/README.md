# VaultPlayer Engine — Standalone Embeddable Streaming Player

`VaultPlayer` is a standalone, lightweight, embeddable video streaming engine inspired by VidSrc and Peachify. It takes TMDB Movie/TV IDs as input and automatically resolves high-definition video streams with in-player server failover.

## 📁 Directory Location

Located in a completely separate folder inside your workspace:
`d:\CODING\My Projects\StremioTV\streamvault\vault-player`

Your main project (`StremioTV / streamvault`) was **NOT modified**.

---

## 🚀 How to Run Standalone VaultPlayer

Open a new terminal window inside the `vault-player` folder:

```bash
cd "d:\CODING\My Projects\StremioTV\streamvault\vault-player"
npm install
npm run dev
```

The player app will run on port `3001` (`http://localhost:3001`).

---

## 🌐 Embed API & Iframe Integration

### 1. Direct Iframe Embed (VidSrc style)
Any website can embed this player using an iframe tag:

```html
<!-- Movie Embed -->
<iframe
  src="http://localhost:3001/embed/movie/550"
  width="100%"
  height="500"
  frameborder="0"
  allowfullscreen
></iframe>

<!-- TV Series Episode Embed -->
<iframe
  src="http://localhost:3001/embed/tv/1396?s=1&e=1"
  width="100%"
  height="500"
  frameborder="0"
  allowfullscreen
></iframe>
```

### 2. Stream Aggregator API
Third-party developers can query your streaming API to get all available streams programmatically:

```http
GET http://localhost:3001/api/v1/stream?id=550&type=movie
```
