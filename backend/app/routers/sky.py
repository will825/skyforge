from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from app.schemas.sky import SkyAboveResponse
from app.services.astronomy import compute_sky_above

router = APIRouter(prefix="/api", tags=["sky"])


@router.get("/sky/above", response_model=SkyAboveResponse)
async def get_sky_above(
    lat: float = Query(..., ge=-90, le=90, description="Latitude"),
    lon: float = Query(..., ge=-180, le=180, description="Longitude"),
) -> SkyAboveResponse:
    try:
        data = compute_sky_above(lat, lon)
        return SkyAboveResponse(**data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Sky computation failed: {e}")
