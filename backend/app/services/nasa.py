from __future__ import annotations

from datetime import date as date_type
from typing import Any

from app.core.cache import TTLCache
from app.core.config import settings
from app.db.database import upsert_apod
from app.utils.http import get_json

cache = TTLCache()


def _apod_cache_key(d: str | None) -> str:
    return f"apod:{d or 'today'}"


async def fetch_apod(date: str | None = None) -> dict[str, Any]:
    key = _apod_cache_key(date)
    cached = cache.get(key)
    if cached:
        return cached

    params: dict[str, Any] = {"api_key": settings.nasa_api_key}
    if date:
        params["date"] = date

    data = await get_json(f"{settings.nasa_api_base}/planetary/apod", params=params)

    # Save small history in SQLite
    if "date" in data:
        upsert_apod(data)

    cache.set(key, data, settings.cache_ttl_apod)
    return data


async def fetch_neo_for_date(date: str | None = None) -> dict[str, Any]:
    """Fetch NASA NEO feed for a specific date (YYYY-MM-DD).  Defaults to today."""
    target = date or date_type.today().isoformat()
    key = f"neo:{target}"
    cached = cache.get(key)
    if cached:
        return cached

    params = {
        "api_key": settings.nasa_api_key,
        "start_date": target,
        "end_date": target,
    }

    data = await get_json(f"{settings.nasa_api_base}/neo/rest/v1/feed", params=params)
    cache.set(key, data, settings.cache_ttl_neo)
    return data


# Keep old name as a convenience alias
async def fetch_neo_today() -> dict[str, Any]:
    return await fetch_neo_for_date()
