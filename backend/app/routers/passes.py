from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from app.schemas.passes import PassesResponse, SatellitePass
from app.services.pass_predictor import get_passes
from app.services.tle_service import SATELLITE_CATALOG
from app.utils.http import UpstreamError

router = APIRouter(prefix="/api", tags=["passes"])


@router.get("/iss/passes", response_model=PassesResponse)
async def get_iss_passes(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
) -> PassesResponse:
    try:
        passes = await get_passes(SATELLITE_CATALOG["ISS"], lat, lon)
        return PassesResponse(
            satellite="ISS",
            norad_id=SATELLITE_CATALOG["ISS"],
            passes=[SatellitePass(**p) for p in passes],
        )
    except UpstreamError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Pass prediction failed: {e}")


@router.get("/satellites/passes", response_model=PassesResponse)
async def get_satellite_passes(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
    satellite: str = Query(default="ISS", description="Satellite name from catalog"),
) -> PassesResponse:
    norad_id = SATELLITE_CATALOG.get(satellite)
    if norad_id is None:
        available = ", ".join(SATELLITE_CATALOG.keys())
        raise HTTPException(status_code=400, detail=f"Unknown satellite. Available: {available}")
    try:
        passes = await get_passes(norad_id, lat, lon)
        return PassesResponse(
            satellite=satellite,
            norad_id=norad_id,
            passes=[SatellitePass(**p) for p in passes],
        )
    except UpstreamError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Pass prediction failed: {e}")


@router.get("/satellites/catalog")
async def get_satellite_catalog() -> dict[str, int]:
    """Return the list of trackable satellites."""
    return SATELLITE_CATALOG
