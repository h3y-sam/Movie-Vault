"""Client for MovieBox's official H5/web BFF API (used by movieboxhd.net / boxstream.org).

Why this exists
---------------
The native mobile API (``wefeed-mobile-bff``) picks the catalog from the real
egress IP and ignores ``region`` / ``X-Forwarded-For`` headers, so a free host
like Render (Singapore) only gets the global/Africa catalog.

The H5 web BFF (``h5-api.aoneroom.com/wefeed-h5api-bff/*``) instead resolves
the user's country from ``X-Forwarded-For`` (verified: XFF ``8.8.8.8`` -> US
catalog, an Indian XFF -> IN catalog with Bollywood / South Indian rows). That
lets a non-India deployment request the Indian catalog without a proxy.

Endpoints used by the sites:
  GET /wefeed-h5api-bff/home?host=<site hostname>
  GET /wefeed-h5api-bff/country-code

Requests are unauthenticated; the API issues a guest JWT in the ``x-user``
response header (and ``token`` cookie) which we reuse when present.
"""

import json
import logging
import os
from typing import Dict, Optional

import requests

from .utils import generate_client_token, random_spoofed_ip

logger = logging.getLogger(__name__)

DEFAULT_BASE_URL = "https://h5-api.aoneroom.com"
DEFAULT_SITE_HOST = "boxstream.org"
_BROWSER_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)

# Shared guest token issued by the H5 API (x-user header / token cookie).
_h5_token: Optional[str] = None


class MovieBoxH5Client:
    def __init__(self, base_url: Optional[str] = None, site_host: Optional[str] = None):
        self.base_url = (base_url or os.getenv("MOVIEBOX_H5_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
        self.site_host = site_host or os.getenv("MOVIEBOX_H5_HOST") or DEFAULT_SITE_HOST
        # Indian XFF makes the H5 API return the IN catalog from any host.
        # Set MOVIEBOX_H5_XFF="" to stop spoofing (uses the real server IP).
        configured_xff = os.getenv("MOVIEBOX_H5_XFF")
        if configured_xff is None:
            self.xff = random_spoofed_ip()
        else:
            self.xff = configured_xff.strip()
        self.session = requests.Session()

    def _headers(self) -> Dict[str, str]:
        global _h5_token
        headers = {
            "Accept": "application/json",
            "content-type": "application/json",
            "User-Agent": _BROWSER_UA,
            "X-Request-Lang": "en",
            "X-Client-Info": json.dumps({"timezone": "Asia/Kolkata"}, separators=(",", ":")),
            "Referer": f"https://{self.site_host}/",
            "Origin": f"https://{self.site_host}",
        }
        if self.xff:
            headers["X-Forwarded-For"] = self.xff
        if _h5_token:
            headers["Authorization"] = f"Bearer {_h5_token}"
            headers["Cookie"] = f"token={_h5_token}"
        else:
            headers["X-Client-Token"] = generate_client_token()
        return headers

    def _get(self, path: str, params: Optional[Dict] = None, timeout: int = 25) -> Dict:
        global _h5_token
        url = f"{self.base_url}{path}"
        resp = self.session.get(url, params=params, headers=self._headers(), timeout=timeout)
        resp.raise_for_status()

        # Capture the guest token the API hands out on every response.
        x_user = resp.headers.get("x-user")
        if x_user:
            try:
                token = json.loads(x_user).get("token")
                if token:
                    _h5_token = token
            except Exception:
                pass
        if not _h5_token:
            token = resp.cookies.get("token")
            if token:
                _h5_token = token
        return resp.json()

    def country_code(self) -> Dict:
        return self._get("/wefeed-h5api-bff/country-code")

    def home(self, host: Optional[str] = None) -> Dict:
        return self._get("/wefeed-h5api-bff/home", params={"host": host or self.site_host})
