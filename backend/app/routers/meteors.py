from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.schemas.meteors import MeteorShower, MeteorShowersResponse
from app.services.meteor_service import compute_shower_list

router = APIRouter(prefix="/api", tags=["meteors"])


@router.get("/meteors/showers", response_model=MeteorShowersResponse)
async def get_meteor_showers() -> MeteorShowersResponse:
    """
    Returns meteor shower calendar with tonight's visibility scores.
    Moon illumination is computed server-side via astronomy-engine logic.
    """
    try:
        # Use a simple illumination estimate via the same formula as moonTonight.ts
        from datetime import datetime, timezone
        import math

        now = datetime.now(timezone.utc)
        # Known new moon reference: Jan 29 2025 12:36 UTC (J2000 baseline)
        # Synodic period = 29.53059 days
        KNOWN_NEW_MOON = datetime(2025, 1, 29, 12, 36, tzinfo=timezone.utc)
        SYNODIC_DAYS = 29.53059
        elapsed = (now - KNOWN_NEW_MOON).total_seconds() / 86400
        phase_frac = (elapsed % SYNODIC_DAYS) / SYNODIC_DAYS  # 0..1
        phase_angle_rad = phase_frac * 2 * math.pi
        illum = (1 - math.cos(phase_angle_rad)) / 2
        moon_pct = round(illum * 100, 1)

        showers = compute_shower_list(moon_pct)
        return MeteorShowersResponse(
            showers=[MeteorShower(**s) for s in showers],
            moon_illumination_pct=moon_pct,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Meteor shower computation failed: {e}")
