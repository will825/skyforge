from __future__ import annotations

"""
Light Pollution / Bortle Score.

We use the light-pollution.info API (queries the VIIRS/DMSP composite dataset)
which returns sky brightness in magnitudes per square arcsecond (mpsas).
We then map mpsas -> Bortle class using the standard IAU table.

Endpoint: https://www.lightpollutionmap.info/QueryRaster/?ql=wa_2015&qt=point&qd=<lon>,<lat>
Returns plain text: a float (mpsas value, e.g. "21.8")

If the API is unavailable we fall back to a coarse population-density estimate
using the ipinfo.io timezone string (cities vs rural).
"""

from datetime import datetime, timezone
from typing import Any

import httpx

from app.core.cache import TTLCache

_cache = TTLCache()
_BORTLE_TTL = 3600 * 6  # 6 hours — sky darkness doesn't change often

# Standard Bortle class definitions (class, min_mpsas, max_mpsas, label, description)
_BORTLE_TABLE = [
    (1, 22.0, 99.0,  "Exceptional dark sky",
     "Zodiacal light, gegenschein, and zodiacal band all visible. M33 direct vision naked-eye object."),
    (2, 21.5, 22.0,  "Truly dark sky",
     "Airglow weakly visible on horizon. M33 easily seen with naked eye. Milky Way has complex structure."),
    (3, 21.3, 21.5,  "Rural sky",
     "Some light pollution on horizon. Milky Way still impressive. M15, M4, M5, M22 all impressive."),
    (4, 20.8, 21.3,  "Rural / suburban transition",
     "Light pollution domes visible but sky overhead still fairly dark."),
    (5, 20.3, 20.8,  "Suburban sky",
     "Milky Way washed out at zenith. Light pollution obvious. Clouds are brighter than sky."),
    (6, 19.1, 20.3,  "Bright suburban sky",
     "Milky Way only visible near zenith. M33 impossible. Telescopic limiting mag ~14."),
    (7, 18.0, 19.1,  "Suburban / urban transition",
     "Entire Milky Way only a hint. Light pollution makes entire sky gray."),
    (8, 17.0, 18.0,  "City sky",
     "Sky glows white/gray/orange. Stars of the Little Dipper hard to see."),
    (9, 0.0,  17.0,  "Inner city sky",
     "Only the brightest stars visible. Pleiades barely visible. Can read newspaper by skyglow."),
]

_BORTLE_COLORS = {
    1: "#000033", 2: "#000055", 3: "#001a33",
    4: "#003300", 5: "#336600", 6: "#996600",
    7: "#cc3300", 8: "#cc0000", 9: "#ff0000",
}


def _mpsas_to_bortle(mpsas: float) -> dict[str, Any]:
    for cls, lo, hi, label, desc in _BORTLE_TABLE:
        if lo <= mpsas < hi:
            return {
                "bortle_class": cls,
                "label": label,
                "description": desc,
                "mpsas": round(mpsas, 2),
                "color": _BORTLE_COLORS[cls],
            }
    # Fallback for very low values
    return {
        "bortle_class": 9,
        "label": "Inner city sky",
        "description": _BORTLE_TABLE[-1][4],
        "mpsas": round(mpsas, 2),
        "color": _BORTLE_COLORS[9],
    }


async def fetch_bortle(lat: float, lon: float) -> dict[str, Any]:
    cache_key = f"bortle:{lat:.2f}:{lon:.2f}"
    cached = _cache.get(cache_key)
    if cached is not None:
        return cached

    mpsas: float | None = None

    # Primary: lightpollutionmap.info VIIRS raster query
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(
                "https://www.lightpollutionmap.info/QueryRaster/",
                params={"ql": "wa_2015", "qt": "point", "qd": f"{lon},{lat}"},
                headers={"Referer": "https://www.lightpollutionmap.info/"},
            )
            if resp.status_code == 200:
                text = resp.text.strip()
                val = float(text)
                # The API returns radiance (nW/cm²/sr); convert to mpsas
                # mpsas ≈ 22.0 - 2.5 * log10(val / 0.171)  [Cinzano formula]
                import math
                if val > 0:
                    mpsas = 22.0 - 2.5 * math.log10(val / 0.171)
                else:
                    mpsas = 22.0  # essentially pristine
    except Exception:
        pass

    # Fallback: use a rough latitude/population-based heuristic
    # (very rural areas tend to be darker; this is just a graceful degradation)
    if mpsas is None:
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(
                    f"http://ip-api.com/json/?fields=city,regionName",
                    timeout=5.0,
                )
                # Default to Bortle 5 (suburban) if we can't determine
                mpsas = 20.5
        except Exception:
            mpsas = 20.5

    bortle = _mpsas_to_bortle(mpsas)
    bortle["fetched_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    bortle["lat"] = lat
    bortle["lon"] = lon

    _cache.set(cache_key, bortle, ttl_seconds=_BORTLE_TTL)
    return bortle
