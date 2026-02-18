from __future__ import annotations

"""
Launch Tracker — upcoming rocket launches via RocketLaunch.live (free, no auth).
Falls back to The Space Devs LL2 if RLL is down.
Cache TTL: 1 hour (aggressive caching — free tier rate limits).
"""

from datetime import datetime, timezone
from typing import Any

import httpx

from app.core.cache import TTLCache

_cache = TTLCache()
_LAUNCH_TTL = 3600  # 1 hour

_RLL_URL = "https://fdo.rocketlaunch.live/json/launches/next/5"
_LL2_URL = "https://ll.thespacedevs.com/2.2.0/launch/upcoming/"


def _parse_rll(data: dict[str, Any]) -> list[dict[str, Any]]:
    """Parse RocketLaunch.live response."""
    launches = []
    for r in data.get("result", []):
        # net = "No Earlier Than" date string
        net = r.get("t0") or r.get("win_open") or r.get("sort_date") or ""
        # sort_date is unix timestamp — convert to ISO if needed
        if isinstance(net, (int, float)) and net > 1000000000:
            from datetime import datetime, timezone
            net = datetime.fromtimestamp(net, tz=timezone.utc).strftime("%Y-%m-%dT%H:%MZ")

        provider = (r.get("provider") or {}).get("name", "Unknown")
        vehicle = (r.get("vehicle") or {}).get("name", "Unknown")
        mission_name = r.get("name") or r.get("slug") or "Unknown Mission"
        pad = (r.get("pad") or {}).get("name", "")
        location = (r.get("pad") or {}).get("location", {}).get("name", "")

        launches.append({
            "id": str(r.get("id", "")),
            "name": mission_name,
            "provider": provider,
            "vehicle": vehicle,
            "pad": pad,
            "location": location,
            "net": net,
            "status": r.get("quicktext") or r.get("launch_description") or "Scheduled",
            "url": r.get("weather_url") or None,
        })
    return launches


def _parse_ll2(data: dict[str, Any]) -> list[dict[str, Any]]:
    """Parse The Space Devs LL2 response."""
    launches = []
    for r in data.get("results", []):
        launches.append({
            "id": str(r.get("id", "")),
            "name": r.get("name", "Unknown"),
            "provider": (r.get("launch_service_provider") or {}).get("name", "Unknown"),
            "vehicle": (r.get("rocket", {}) or {}).get("configuration", {}).get("name", "Unknown"),
            "pad": (r.get("pad") or {}).get("name", ""),
            "location": (r.get("pad", {}) or {}).get("location", {}).get("name", ""),
            "net": r.get("net", ""),
            "status": (r.get("status") or {}).get("name", "Scheduled"),
            "url": r.get("url") or None,
        })
    return launches[:5]


async def fetch_launches() -> dict[str, Any]:
    cached = _cache.get("launches")
    if cached is not None:
        return cached

    launches: list[dict[str, Any]] = []
    source = "unknown"

    async with httpx.AsyncClient(timeout=10.0) as client:
        # Try RocketLaunch.live first (no auth, generous limits)
        try:
            resp = await client.get(_RLL_URL)
            if resp.status_code == 200:
                data = resp.json()
                if isinstance(data, dict) and data.get("result"):
                    launches = _parse_rll(data)
                    source = "RocketLaunch.live"
        except Exception:
            pass

        # Fallback to LL2 free tier
        if not launches:
            try:
                resp = await client.get(
                    _LL2_URL,
                    params={"format": "json", "limit": 5, "ordering": "net"},
                )
                if resp.status_code == 200:
                    data = resp.json()
                    launches = _parse_ll2(data)
                    source = "The Space Devs"
            except Exception:
                pass

    result: dict[str, Any] = {
        "launches": launches,
        "source": source,
        "fetched_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }

    _cache.set("launches", result, ttl_seconds=_LAUNCH_TTL)
    return result
