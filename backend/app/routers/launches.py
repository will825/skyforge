from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.schemas.launches import Launch, LaunchesResponse
from app.services.launch_service import fetch_launches

router = APIRouter(prefix="/api", tags=["launches"])


@router.get("/launches/upcoming", response_model=LaunchesResponse)
async def get_upcoming_launches() -> LaunchesResponse:
    try:
        data = await fetch_launches()
        return LaunchesResponse(
            launches=[Launch(**ln) for ln in data["launches"]],
            source=data["source"],
            fetched_at=data["fetched_at"],
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Launch data unavailable: {e}")
