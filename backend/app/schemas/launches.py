from __future__ import annotations

from pydantic import BaseModel


class Launch(BaseModel):
    id: str
    name: str
    provider: str
    vehicle: str
    pad: str
    location: str
    net: str          # "No Earlier Than" ISO datetime string
    status: str
    url: str | None = None


class LaunchesResponse(BaseModel):
    launches: list[Launch]
    source: str
    fetched_at: str
