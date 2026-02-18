from __future__ import annotations

from pydantic import BaseModel


class NEOItem(BaseModel):
    name: str
    nasa_jpl_url: str | None = None
    is_potentially_hazardous_asteroid: bool
    estimated_diameter_m_min: float | None = None
    estimated_diameter_m_max: float | None = None
    close_approach_date: str | None = None
    miss_distance_km: float | None = None
    relative_velocity_kps: float | None = None


class NEOTodayResponse(BaseModel):
    count: int
    hazardous_count: int
    top_objects: list[NEOItem]
