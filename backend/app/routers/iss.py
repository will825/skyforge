from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from app.schemas.iss import ISSNowResponse, ISSTrackPoint
from app.services.iss import fetch_iss_now, fetch_iss_track
from app.utils.http import UpstreamError

router = APIRouter(prefix="/api", tags=["iss"])


@router.get("/iss/now", response_model=ISSNowResponse)
async def get_iss_now() -> ISSNowResponse:
    try:
        data = await fetch_iss_now()
        return ISSNowResponse(
            timestamp=int(data["timestamp"]),
            latitude=float(data["latitude"]),
            longitude=float(data["longitude"]),
            altitude=float(data.get("altitude") or 0.0),
            velocity=float(data.get("velocity") or 0.0),
            visibility=str(data.get("visibility") or ""),
        )
    except UpstreamError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except KeyError as e:
        raise HTTPException(status_code=502, detail=f"Upstream missing field: {e}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unexpected error: {e}")


@router.get("/iss/track", response_model=list[ISSTrackPoint])
def get_iss_track(minutes: int = Query(default=90, ge=1, le=1440)) -> list[ISSTrackPoint]:
    try:
        points = fetch_iss_track(minutes)
        return [ISSTrackPoint(**p) for p in points]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unexpected error: {e}")

