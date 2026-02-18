from __future__ import annotations

from datetime import date
from typing import Any

from fastapi import APIRouter, HTTPException, Query

from app.schemas.moon import MoonPhasesResponse, MoonPhaseEvent
from app.services.moon import fetch_moon_phases
from app.utils.http import UpstreamError

router = APIRouter(prefix="/api", tags=["moon"])


def _parse_events(data: dict[str, Any]) -> list[MoonPhaseEvent]:
    candidates = data.get("phasedata")
    if not isinstance(candidates, list):
        candidates = []

    events: list[MoonPhaseEvent] = []
    for e in candidates:
        if not isinstance(e, dict):
            continue

        phase = str(e.get("phase") or "")
        year = e.get("year")
        month = e.get("month")
        day = e.get("day")
        time_str = e.get("time")

        if not (phase and year and month and day):
            continue

        date_str = f"{int(year):04d}-{int(month):02d}-{int(day):02d}"
        events.append(
            MoonPhaseEvent(
                phase=phase,
                date=date_str,
                time_utc=str(time_str) if time_str else None,
            )
        )

    return events


@router.get("/moon/phases", response_model=MoonPhasesResponse)
async def get_moon_phases(
    year: int = Query(default=date.today().year, ge=1900, le=2100)
) -> MoonPhasesResponse:
    try:
        data = await fetch_moon_phases(year)
        events = _parse_events(data)

        # Find next new/full (simple MVP logic)
        next_new = next((ev for ev in events if "new" in ev.phase.lower()), None)
        next_full = next((ev for ev in events if "full" in ev.phase.lower()), None)

        return MoonPhasesResponse(
            year=year,
            next_new_moon=next_new,
            next_full_moon=next_full,
            events=events[:60],
        )
    except UpstreamError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unexpected error: {e}")
