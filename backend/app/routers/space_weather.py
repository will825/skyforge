from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from app.schemas.space_weather import KpPoint, SpaceWeatherResponse
from app.services.noaa_service import fetch_space_weather

router = APIRouter(prefix="/api", tags=["space_weather"])


@router.get("/space-weather", response_model=SpaceWeatherResponse)
async def get_space_weather(
    lat: float = Query(default=45.0, ge=-90, le=90, description="Latitude for aurora assessment"),
) -> SpaceWeatherResponse:
    try:
        data = await fetch_space_weather(lat)
        return SpaceWeatherResponse(
            kp_current=data["kp_current"],
            kp_24h=[KpPoint(**pt) for pt in data["kp_24h"]],
            kp_forecast=[KpPoint(**pt) for pt in data.get("kp_forecast", [])],
            flare_class=data["flare_class"],
            aurora_chance=data["aurora_chance"],
            aurora_alert=data["aurora_alert"],
            fetched_at=data["fetched_at"],
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Space weather fetch failed: {e}")
