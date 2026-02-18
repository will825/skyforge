from __future__ import annotations

from pydantic import BaseModel


class ISSNowResponse(BaseModel):
    timestamp: int
    latitude: float
    longitude: float
    altitude: float | None = None
    velocity: float | None = None
    visibility: str | None = None


class ISSTrackPoint(BaseModel):
    timestamp: int
    latitude: float
    longitude: float
    altitude: float | None = None
    velocity: float | None = None
    visibility: str | None = None
