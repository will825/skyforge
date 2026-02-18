from __future__ import annotations

"""
Satellite pass prediction using Skyfield.
Shared by ISS pass predictions and Satellite Tracker.
"""

from datetime import datetime, timezone
from typing import Any

from skyfield.api import Loader, wgs84, EarthSatellite

from app.services.tle_service import fetch_tle

_load = Loader("/tmp/skyfield-data")


def _az_to_compass(az: float) -> str:
    dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
            "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
    return dirs[round(az / 22.5) % 16]


async def get_passes(
    norad_id: int,
    lat: float,
    lon: float,
    horizon_deg: float = 10.0,
    num_passes: int = 5,
) -> list[dict[str, Any]]:
    """Return the next `num_passes` visible passes for a satellite over lat/lon."""
    line1, line2 = await fetch_tle(norad_id)

    ts = _load.timescale()
    satellite = EarthSatellite(line1, line2)
    location = wgs84.latlon(lat, lon)

    t0 = ts.now()
    t1 = ts.tt_jd(t0.tt + 2.0)  # search next 48 hours

    from skyfield.almanac import find_discrete

    def above_horizon(t: Any) -> Any:
        diff = satellite - location
        topocentric = diff.at(t)
        alt, _, _ = topocentric.altaz()
        return alt.degrees > horizon_deg

    above_horizon.rough_period = 0.01  # type: ignore[attr-defined]

    times, events = find_discrete(t0, t1, above_horizon)

    passes: list[dict[str, Any]] = []
    i = 0
    while i < len(events) and len(passes) < num_passes:
        if events[i] == 1:  # rising above horizon
            rise_t = times[i]
            # Find the next setting event
            set_t = None
            for j in range(i + 1, len(events)):
                if events[j] == 0:
                    set_t = times[j]
                    i = j
                    break

            if set_t is None:
                i += 1
                continue

            # Find max elevation during the pass
            import numpy as np

            n_samples = 60
            tt_range = ts.tt_jd(
                [rise_t.tt + k * (set_t.tt - rise_t.tt) / n_samples for k in range(n_samples + 1)]
            )
            diff = satellite - location
            alts = diff.at(tt_range).altaz()[0].degrees
            peak_idx = int(np.argmax(alts))
            peak_t = tt_range[peak_idx]

            # Directions at rise and set
            rise_az = float((satellite - location).at(rise_t).altaz()[1].degrees)
            set_az = float((satellite - location).at(set_t).altaz()[1].degrees)

            duration_sec = int((set_t.tt - rise_t.tt) * 86400)

            passes.append({
                "rise_time": rise_t.utc_iso(),
                "peak_time": peak_t.utc_iso(),
                "set_time": set_t.utc_iso(),
                "max_elevation": round(float(np.max(alts)), 1),
                "rise_direction": _az_to_compass(rise_az),
                "set_direction": _az_to_compass(set_az),
                "duration_seconds": duration_sec,
                "visible": True,
            })
        i += 1

    return passes
