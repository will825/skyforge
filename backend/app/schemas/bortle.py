from __future__ import annotations

from pydantic import BaseModel


class BortleResponse(BaseModel):
    bortle_class: int       # 1–9
    label: str              # e.g. "Rural sky"
    description: str        # prose description
    mpsas: float            # magnitudes per sq arcsecond (higher = darker)
    color: str              # hex color for the badge
    lat: float
    lon: float
    fetched_at: str
