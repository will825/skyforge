from __future__ import annotations

from typing import Any

from app.core.cache import TTLCache
from app.core.config import settings
from app.db.database import insert_iss_position, get_iss_track
from app.utils.http import get_json

cache = TTLCache()


async def fetch_iss_now() -> dict[str, Any]:
    key = "iss:now"
    cached = cache.get(key)
    if cached:
        return cached

    # where the ISS at: /satellites/25544
    data = await get_json(f"{settings.where_iss_base}/satellites/25544")

    # Store to DB for track history
    # The API includes timestamp, latitude, longitude, altitude, velocity, visibility
    if "timestamp" in data and "latitude" in data and "longitude" in data:
        insert_iss_position(data)

    cache.set(key, data, settings.cache_ttl_iss)
    return data


def fetch_iss_track(minutes: int) -> list[dict[str, Any]]:
    # DB provides the history
    minutes = max(1, min(minutes, 24 * 60))  # clamp 1 min to 24 hours
    return get_iss_track(minutes)
