from __future__ import annotations

"""
Sky Above Me — Skyfield-based planet/constellation computations.
"""

from datetime import datetime, timezone
from typing import Any

from skyfield.api import Loader, wgs84

from app.core.cache import TTLCache

_cache = TTLCache()
_load = Loader("/tmp/skyfield-data")

# Lazy-loaded ephemeris (downloaded once, ~16 MB)
_eph: Any = None


def _get_eph() -> Any:
    global _eph
    if _eph is None:
        _eph = _load("de421.bsp")
    return _eph


# Planets we care about (Skyfield body name → display name)
_PLANETS: dict[str, str] = {
    "mercury": "Mercury",
    "venus": "Venus",
    "mars": "Mars",
    "jupiter barycenter": "Jupiter",
    "saturn barycenter": "Saturn",
    "uranus barycenter": "Uranus",
    "neptune barycenter": "Neptune",
}

# Simple constellation visibility bands (rough RA center in hours, Dec center in degrees)
# We check which ones are above the horizon at the given time/location.
_CONSTELLATIONS = [
    ("Orion", 5.5, 5.0),
    ("Ursa Major", 11.0, 55.0),
    ("Cassiopeia", 1.0, 60.0),
    ("Leo", 10.7, 15.0),
    ("Scorpius", 16.9, -30.0),
    ("Cygnus", 20.6, 42.0),
    ("Gemini", 7.1, 22.0),
    ("Taurus", 4.7, 15.0),
    ("Virgo", 13.4, -4.0),
    ("Sagittarius", 19.1, -25.0),
    ("Perseus", 3.5, 45.0),
    ("Lyra", 18.9, 36.0),
    ("Aquila", 19.7, 3.0),
    ("Hercules", 17.4, 27.0),
    ("Boötes", 14.7, 31.0),
    ("Canis Major", 6.8, -22.0),
    ("Andromeda", 1.2, 41.0),
    ("Pegasus", 22.7, 20.0),
]


def _az_to_compass(az: float) -> str:
    dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
            "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
    idx = round(az / 22.5) % 16
    return dirs[idx]


def compute_sky_above(lat: float, lon: float) -> dict[str, Any]:
    cache_key = f"sky:{lat:.2f}:{lon:.2f}:{datetime.now(timezone.utc).strftime('%Y%m%d%H')}"
    cached = _cache.get(cache_key)
    if cached is not None:
        return cached

    eph = _get_eph()
    ts = _load.timescale()
    now = ts.now()
    location = wgs84.latlon(lat, lon)
    observer = eph["earth"] + location

    planets: list[dict[str, Any]] = []
    for body_key, display_name in _PLANETS.items():
        try:
            body = eph[body_key]
            astrometric = observer.at(now).observe(body).apparent()
            alt, az, _ = astrometric.altaz()

            # Rise/set (approximate: find when altitude crosses 0 within next 24h)
            rise_str: str | None = None
            set_str: str | None = None
            try:
                from skyfield.almanac import find_discrete, risings_and_settings
                t0 = ts.now()
                t1 = ts.tt_jd(t0.tt + 1.0)
                f = risings_and_settings(eph, body, location)
                times, events = find_discrete(t0, t1, f)
                for t, ev in zip(times, events):
                    utc_str = t.utc_strftime("%H:%M")
                    if ev and rise_str is None:
                        rise_str = utc_str
                    elif not ev and set_str is None:
                        set_str = utc_str
            except Exception:
                pass

            planets.append({
                "name": display_name,
                "altitude": round(float(alt.degrees), 2),
                "azimuth": round(float(az.degrees), 2),
                "direction": _az_to_compass(float(az.degrees)),
                "above_horizon": float(alt.degrees) > 0,
                "rise": rise_str,
                "set": set_str,
            })
        except Exception:
            continue

    # Visible constellations: those whose representative star is above horizon
    visible_constellations: list[str] = []
    try:
        from skyfield.api import Star
        for name, ra_h, dec_d in _CONSTELLATIONS:
            star = Star(ra_hours=ra_h, dec_degrees=dec_d)
            astrometric = observer.at(now).observe(star).apparent()
            alt, _, _ = astrometric.altaz()
            if float(alt.degrees) > 10:
                visible_constellations.append(name)
    except Exception:
        pass

    # Simple text highlights
    highlights: list[str] = []
    bright_above = [p for p in planets if p["above_horizon"] and p["altitude"] > 15]
    if bright_above:
        names = ", ".join(p["name"] for p in bright_above[:3])
        highlights.append(f"{names} visible in tonight's sky")
    rising_soon = [p for p in planets if not p["above_horizon"] and p["rise"] is not None]
    if rising_soon:
        highlights.append(f"{rising_soon[0]['name']} rises at {rising_soon[0]['rise']} UTC")

    result: dict[str, Any] = {
        "planets": planets,
        "constellations": visible_constellations,
        "highlights": highlights,
        "computed_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }

    _cache.set(cache_key, result, ttl_seconds=600)
    return result
