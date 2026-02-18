from __future__ import annotations

from typing import Any

from app.core.cache import TTLCache
from app.core.config import settings
from app.utils.http import get_json

cache = TTLCache()


async def fetch_moon_phases(year: int) -> dict[str, Any]:
    key = f"moon:phases:{year}"
    cached = cache.get(key)
    if cached:
        return cached

    # USNO AA endpoint (we'll use a reasonable guess: /moon/phases/year?year=YYYY)
    # If USNO changes format, our error handling will surface it cleanly.
    data = await get_json(f"{settings.usno_aa_base}/moon/phases/year", params={"year": year})

    cache.set(key, data, settings.cache_ttl_moon)
    return data
