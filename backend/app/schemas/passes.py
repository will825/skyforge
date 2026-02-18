from __future__ import annotations

from pydantic import BaseModel


class SatellitePass(BaseModel):
    rise_time: str
    peak_time: str
    set_time: str
    max_elevation: float
    rise_direction: str
    set_direction: str
    duration_seconds: int
    visible: bool


class PassesResponse(BaseModel):
    satellite: str
    norad_id: int
    passes: list[SatellitePass]
