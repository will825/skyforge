from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from app.schemas.apod import APODResponse
from app.services.nasa import fetch_apod
from app.utils.http import UpstreamError

router = APIRouter(prefix="/api", tags=["apod"])


@router.get("/apod", response_model=APODResponse)
async def get_apod(date: str | None = Query(default=None, description="YYYY-MM-DD")) -> APODResponse:
    try:
        data = await fetch_apod(date=date)
        return APODResponse(**data)
    except UpstreamError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unexpected error: {e}")
