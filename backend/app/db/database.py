from __future__ import annotations

import sqlite3
import time
from pathlib import Path
from typing import Any

from app.core.config import settings


def get_conn() -> sqlite3.Connection:
    # check_same_thread=False allows usage across FastAPI threads (fine for MVP)
    conn = sqlite3.connect(settings.sqlite_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    Path(settings.sqlite_path).parent.mkdir(parents=True, exist_ok=True)

    conn = get_conn()
    cur = conn.cursor()

    # APOD history
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS apod_history (
            date TEXT PRIMARY KEY,
            title TEXT,
            url TEXT,
            hdurl TEXT,
            explanation TEXT,
            media_type TEXT,
            service_version TEXT,
            retrieved_at INTEGER
        )
        """
    )

    # ISS positions history
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS iss_positions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp INTEGER,
            latitude REAL,
            longitude REAL,
            altitude REAL,
            velocity REAL,
            visibility TEXT
        )
        """
    )

    conn.commit()
    conn.close()


def upsert_apod(entry: dict[str, Any]) -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO apod_history (date, title, url, hdurl, explanation, media_type, service_version, retrieved_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(date) DO UPDATE SET
            title=excluded.title,
            url=excluded.url,
            hdurl=excluded.hdurl,
            explanation=excluded.explanation,
            media_type=excluded.media_type,
            service_version=excluded.service_version,
            retrieved_at=excluded.retrieved_at
        """,
        (
            entry.get("date"),
            entry.get("title"),
            entry.get("url"),
            entry.get("hdurl"),
            entry.get("explanation"),
            entry.get("media_type"),
            entry.get("service_version"),
            int(time.time()),
        ),
    )
    conn.commit()
    conn.close()


def insert_iss_position(pos: dict[str, Any]) -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO iss_positions (timestamp, latitude, longitude, altitude, velocity, visibility)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            int(pos["timestamp"]),
            float(pos["latitude"]),
            float(pos["longitude"]),
            float(pos.get("altitude") or 0.0),
            float(pos.get("velocity") or 0.0),
            str(pos.get("visibility") or ""),
        ),
    )
    conn.commit()
    conn.close()


def get_iss_track(minutes: int) -> list[dict[str, Any]]:
    cutoff = int(time.time()) - (minutes * 60)
    conn = get_conn()
    cur = conn.cursor()
    rows = cur.execute(
        """
        SELECT timestamp, latitude, longitude, altitude, velocity, visibility
        FROM iss_positions
        WHERE timestamp >= ?
        ORDER BY timestamp ASC
        """,
        (cutoff,),
    ).fetchall()
    conn.close()

    return [dict(r) for r in rows]
