from __future__ import annotations

from pydantic import BaseModel


class MeteorShower(BaseModel):
    name: str
    peak_date: str
    days_to_peak: int
    zhr: int
    parent: str
    description: str
    status: str  # "active" | "upcoming" | "past"
    visibility_score: int  # 0-100


class MeteorShowersResponse(BaseModel):
    showers: list[MeteorShower]
    moon_illumination_pct: float
