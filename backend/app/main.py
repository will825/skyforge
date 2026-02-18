from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.logging import setup_logging
from app.db.database import init_db
from app.routers import apod, iss, moon, neo, sky, passes, meteors, space_weather, bortle, launches

app = FastAPI(
    title="SKYFORGE Space Intelligence System",
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _startup() -> None:
    setup_logging()
    init_db()


@app.get("/")
def root() -> dict[str, str]:
    return {"status": "ok", "app": "SkyForge Space Intelligence", "docs": "/docs"}


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(apod.router)
app.include_router(neo.router)
app.include_router(iss.router)
app.include_router(moon.router)
app.include_router(sky.router)
app.include_router(passes.router)
app.include_router(meteors.router)
app.include_router(space_weather.router)
app.include_router(bortle.router)
app.include_router(launches.router)

