from __future__ import annotations

"""
TLE (Two-Line Element) fetching and caching.
Shared by ISS pass predictions and Satellite Tracker.
"""

import time
from typing import Any

import httpx

from app.utils.http import UpstreamError

_CELESTRAK_TLE_URL = "https://celestrak.org/NORAD/elements/gp.php"

# In-memory TLE cache: {norad_id: (tle_line1, tle_line2, fetched_at)}
_tle_cache: dict[int, tuple[str, str, float]] = {}

TLE_TTL_SECONDS = 7200  # 2 hours

# Curated satellite list: display name -> NORAD catalog ID
SATELLITE_CATALOG: dict[str, int] = {
    "ISS": 25544,
    "Hubble": 20580,
    "Tiangong": 48274,
    "NOAA-19": 33591,
    "Terra": 25994,
    "Aqua": 27424,
}


async def fetch_tle(norad_id: int) -> tuple[str, str]:
    """Return (line1, line2) for a NORAD catalog ID, with 2-hour in-memory cache."""
    cached = _tle_cache.get(norad_id)
    if cached and (time.time() - cached[2]) < TLE_TTL_SECONDS:
        return cached[0], cached[1]

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                _CELESTRAK_TLE_URL,
                params={"CATNR": norad_id, "FORMAT": "tle"},
            )
    except httpx.RequestError as e:
        raise UpstreamError(f"Network error fetching TLE for {norad_id}: {e}") from e

    if resp.status_code >= 400:
        raise UpstreamError(f"CelesTrak returned {resp.status_code} for NORAD {norad_id}")

    lines = [ln.strip() for ln in resp.text.strip().splitlines() if ln.strip()]
    # TLE format: optional name line, then line 1 (starts with '1 '), line 2 (starts with '2 ')
    tle_lines = [ln for ln in lines if ln.startswith("1 ") or ln.startswith("2 ")]
    if len(tle_lines) < 2:
        raise UpstreamError(f"Could not parse TLE for NORAD {norad_id}")

    line1, line2 = tle_lines[0], tle_lines[1]
    _tle_cache[norad_id] = (line1, line2, time.time())
    return line1, line2
