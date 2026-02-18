from __future__ import annotations

"""
Meteor Shower Tracker — static calendar + visibility scoring.
"""

import json
import math
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

_DATA_PATH = Path(__file__).parent.parent / "data" / "meteor_showers.json"

with open(_DATA_PATH) as f:
    _SHOWERS: list[dict[str, Any]] = json.load(f)


def _days_from_peak(shower: dict[str, Any], today: date) -> int:
    """Days between today and the nearest occurrence of this shower's peak date."""
    peak = date(today.year, shower["peak_month"], shower["peak_day"])
    diff = abs((today - peak).days)
    # Also check next year in case the peak already passed
    peak_next = date(today.year + 1, shower["peak_month"], shower["peak_day"])
    diff_next = abs((today - peak_next).days)
    return min(diff, diff_next)


def _moon_penalty(illumination_pct: float) -> float:
    """
    0.0 penalty at 0% (new moon = best), 0.9 penalty at 100% (full moon = worst).
    Returns a multiplier in [0.1, 1.0].
    """
    return max(0.1, 1.0 - (illumination_pct / 100) * 0.9)


def _proximity_factor(days_from_peak: int, window: int) -> float:
    """Gaussian-like falloff centered on peak. Full score within ±1 day."""
    if days_from_peak <= 1:
        return 1.0
    if days_from_peak > window + 30:
        return 0.0
    return max(0.0, 1.0 - (days_from_peak - 1) / (window + 30))


def compute_shower_list(moon_illumination_pct: float) -> list[dict[str, Any]]:
    today = date.today()
    results: list[dict[str, Any]] = []

    for shower in _SHOWERS:
        days_off = _days_from_peak(shower, today)
        moon_mult = _moon_penalty(moon_illumination_pct)
        prox = _proximity_factor(days_off, shower["peak_window_days"])
        score = round(shower["zhr"] * moon_mult * prox)
        score_100 = min(100, round(score / shower["zhr"] * 100)) if shower["zhr"] > 0 else 0

        peak = date(today.year, shower["peak_month"], shower["peak_day"])
        if (today - peak).days > 180:
            peak = date(today.year + 1, shower["peak_month"], shower["peak_day"])

        status = "active" if days_off <= shower["peak_window_days"] else (
            "upcoming" if (peak - today).days >= 0 else "past"
        )

        results.append({
            "name": shower["name"],
            "peak_date": peak.isoformat(),
            "days_to_peak": max(0, (peak - today).days),
            "zhr": shower["zhr"],
            "parent": shower["parent"],
            "description": shower["description"],
            "status": status,
            "visibility_score": score_100,
        })

    # Sort: active first, then by days_to_peak ascending
    results.sort(key=lambda s: (s["status"] != "active", s["days_to_peak"]))
    return results
