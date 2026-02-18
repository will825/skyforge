from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from app.schemas.bortle import BortleResponse
from app.services.bortle_service import fetch_bortle

router = APIRouter(prefix="/api", tags=["sky"])


@router.get("/sky/bortle", response_model=BortleResponse)
async def get_bortle(
    lat: float = Query(..., ge=-90, le=90, description="Latitude"),
    lon: float = Query(..., ge=-180, le=180, description="Longitude"),
) -> BortleResponse:
    try:
        data = await fetch_bortle(lat, lon)
        return BortleResponse(**data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Bortle lookup failed: {e}")
