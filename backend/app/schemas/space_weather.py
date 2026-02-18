from __future__ import annotations

from pydantic import BaseModel


class KpPoint(BaseModel):
    time: str
    kp: float


class SpaceWeatherResponse(BaseModel):
    kp_current: float
    kp_24h: list[KpPoint]
    kp_forecast: list[KpPoint]   # 3-hour forecast points (up to 8)
    flare_class: str
    aurora_chance: str       # "Unlikely" | "Low" | "Moderate" | "High"
    aurora_alert: bool
    fetched_at: str
