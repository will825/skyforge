from __future__ import annotations

from pydantic import BaseModel


class APODResponse(BaseModel):
    date: str
    title: str | None = None
    explanation: str | None = None
    url: str | None = None
    hdurl: str | None = None
    media_type: str | None = None
    service_version: str | None = None
