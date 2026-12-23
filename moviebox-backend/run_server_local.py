"""Local launcher: skips the unreachable apig.inmoviebox.com mirror and starts the API on :8000."""
import os
import moviebox_api.client as c

c.HOST_POOL[:] = [h for h in c.HOST_POOL if "apig.inmoviebox.com" not in h]
os.environ.setdefault(
    "CORS_ORIGINS",
    ",".join(
        [
            "https://stremiotv.vercel.app",
            "http://localhost:3000",
            "http://localhost:3001",
            "http://localhost:3002",
            "http://localhost:3003",
            "http://127.0.0.1:3000",
            "http://127.0.0.1:3001",
            "http://127.0.0.1:3002",
            "http://127.0.0.1:3003",
        ]
    ),
)

os.environ.setdefault(
    "FFMPEG_BIN",
    r"C:\Users\krsac\AppData\Local\hermes\tools\ffmpeg-9.0.1-win32-x64\bin\ffmpeg.exe",
)

import uvicorn

uvicorn.run("moviebox_api_server:app", host="127.0.0.1", port=8000, log_level="info")
