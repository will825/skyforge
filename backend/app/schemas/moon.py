from __future__ import annotations

from pydantic import BaseModel


class MoonPhaseEvent(BaseModel):
    phase: str
    date: str
    time_utc: str | None = None


class MoonPhasesResponse(BaseModel):
    year: int
    next_new_moon: MoonPhaseEvent | None = None
    next_full_moon: MoonPhaseEvent | None = None
    events: list[MoonPhaseEvent]
