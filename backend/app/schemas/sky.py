from __future__ import annotations

from pydantic import BaseModel


class PlanetInfo(BaseModel):
    name: str
    altitude: float
    azimuth: float
    direction: str
    above_horizon: bool
    rise: str | None = None
    set: str | None = None


class SkyAboveResponse(BaseModel):
    planets: list[PlanetInfo]
    constellations: list[str]
    highlights: list[str]
    computed_at: str
