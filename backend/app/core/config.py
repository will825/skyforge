from __future__ import annotations

from pydantic import BaseModel
from dotenv import load_dotenv
import os

load_dotenv()  # loads backend/.env into environment variables


class Settings(BaseModel):
    nasa_api_key: str = os.getenv("NASA_API_KEY", "DEMO_KEY")

    nasa_api_base: str = os.getenv("NASA_API_BASE", "https://api.nasa.gov")
    where_iss_base: str = os.getenv("WHERE_ISS_BASE", "https://api.wheretheiss.at/v1")
    usno_aa_base: str = os.getenv("USNO_AA_BASE", "https://aa.usno.navy.mil/api")

    cache_ttl_apod: int = int(os.getenv("CACHE_TTL_APOD", "3600"))
    cache_ttl_neo: int = int(os.getenv("CACHE_TTL_NEO", "1800"))
    cache_ttl_iss: int = int(os.getenv("CACHE_TTL_ISS", "5"))
    cache_ttl_moon: int = int(os.getenv("CACHE_TTL_MOON", "86400"))

    sqlite_path: str = os.getenv("SQLITE_PATH", "./skyforge.db")

    cors_origins: list[str] = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "").split(",")
        if origin.strip()
    ]


settings = Settings()
