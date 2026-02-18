from __future__ import annotations

"""
Space Weather — NOAA SWPC data fetching.
"""

from datetime import datetime, timezone
from typing import Any

from app.core.cache import TTLCache

_cache = TTLCache()

_SWPC_BASE = "https://services.swpc.noaa.gov"

SPACE_WEATHER_TTL = 900  # 15 minutes

# KP threshold per latitude band for aurora visibility
_AURORA_TABLE = [
    (66.5, 0),   # high latitude: KP 0+
    (60.0, 3),
    (55.0, 4),
    (50.0, 5),
    (45.0, 6),
    (40.0, 7),
    (35.0, 8),
    (0.0, 9),    # equatorial: need KP 9 (extreme)
]


def aurora_chance(kp: float, lat: float) -> str:
    """Return a qualitative aurora visibility string for the given KP and latitude."""
    abs_lat = abs(lat)
    for threshold_lat, min_kp in _AURORA_TABLE:
        if abs_lat >= threshold_lat:
            if kp >= min_kp:
                if kp >= min_kp + 2:
                    return "High"
                elif kp >= min_kp + 1:
                    return "Moderate"
                else:
                    return "Low"
            return "Unlikely"
    return "Unlikely"


async def fetch_space_weather(lat: float) -> dict[str, Any]:
    cache_key = f"spaceweather:{abs(lat):.0f}"
    cached = _cache.get(cache_key)
    if cached is not None:
        return cached

    import httpx

    async with httpx.AsyncClient(timeout=10.0) as client:
        # KP index — API returns list of dicts with time_tag + estimated_kp
        kp_current: float = 0.0
        kp_24h: list[dict[str, Any]] = []
        try:
            resp = await client.get(f"{_SWPC_BASE}/json/planetary_k_index_1m.json")
            if resp.status_code == 200:
                data = resp.json()
                if isinstance(data, list) and data:
                    kp_current = float(data[-1].get("estimated_kp", 0) or 0)
                    # Sample one point per hour from the last ~24 hours
                    last_24 = data[-1440:] if len(data) >= 1440 else data
                    kp_24h = [
                        {"time": row["time_tag"], "kp": float(row.get("estimated_kp", 0) or 0)}
                        for row in last_24[::60]
                        if isinstance(row, dict) and "time_tag" in row
                    ]
        except Exception:
            pass

        # Solar X-ray flux — API returns list of dicts with time_tag + flux
        flare_class: str = "None"
        try:
            resp = await client.get(f"{_SWPC_BASE}/json/goes/primary/xrays-7-day.json")
            if resp.status_code == 200:
                data = resp.json()
                if isinstance(data, list) and data:
                    # Use the most recent reading with 0.1-0.8nm energy band
                    long_band = [
                        r for r in data
                        if isinstance(r, dict) and r.get("energy") == "0.1-0.8nm"
                    ]
                    if long_band:
                        flux = float(long_band[-1].get("flux", 0) or 0)
                        if flux >= 1e-4:
                            flare_class = "X"
                        elif flux >= 1e-5:
                            flare_class = "M"
                        elif flux >= 1e-6:
                            flare_class = "C"
                        elif flux >= 1e-7:
                            flare_class = "B"
                        else:
                            flare_class = "A"
        except Exception:
            pass

        # 3-hour Kp forecast — geospace forecast product
        kp_forecast: list[dict[str, Any]] = []
        try:
            resp = await client.get(f"{_SWPC_BASE}/products/noaa-planetary-k-index-forecast.json")
            if resp.status_code == 200:
                data = resp.json()
                # Response is a list; each element: [datetime_str, observed_kp, estimated_kp, predicted_kp]
                # We want the "predicted" column (index 3) for future rows
                now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
                for row in data:
                    if not (isinstance(row, list) and len(row) >= 4):
                        continue
                    time_str = str(row[0] or "")
                    predicted = row[3]
                    if predicted is None or time_str <= now_str:
                        continue
                    try:
                        kp_val = float(predicted)
                        kp_forecast.append({"time": time_str, "kp": round(kp_val, 1)})
                    except (ValueError, TypeError):
                        continue
                # Limit to 8 future 3-hour blocks (24 hours forecast)
                kp_forecast = kp_forecast[:8]
        except Exception:
            pass

    aurora = aurora_chance(kp_current, lat)

    result: dict[str, Any] = {
        "kp_current": round(kp_current, 1),
        "kp_24h": kp_24h,
        "kp_forecast": kp_forecast,
        "flare_class": flare_class,
        "aurora_chance": aurora,
        "aurora_alert": aurora in ("Moderate", "High"),
        "fetched_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }

    _cache.set(cache_key, result, ttl_seconds=SPACE_WEATHER_TTL)
    return result
