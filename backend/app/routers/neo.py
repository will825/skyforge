from __future__ import annotations

import re
from datetime import date as date_type, timedelta

from fastapi import APIRouter, HTTPException, Query

from app.schemas.neo import NEOTodayResponse, NEOItem
from app.services.nasa import fetch_neo_for_date
from app.utils.http import UpstreamError

router = APIRouter(prefix="/api", tags=["neo"])

_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


@router.get("/neo/today", response_model=NEOTodayResponse)
async def get_neo_today(date: str | None = Query(default=None, description="YYYY-MM-DD, defaults to today")) -> NEOTodayResponse:
    # Validate & clamp date if provided
    if date:
        if not _DATE_RE.match(date):
            raise HTTPException(status_code=400, detail="date must be YYYY-MM-DD")
        today = date_type.today()
        parsed = date_type.fromisoformat(date)
        min_date = today - timedelta(days=7)
        max_date = today + timedelta(days=7)
        if not (min_date <= parsed <= max_date):
            raise HTTPException(status_code=400, detail="date must be within ±7 days of today")

    try:
        data = await fetch_neo_for_date(date)

        # NASA feed returns near_earth_objects keyed by date
        neo_by_date = data.get("near_earth_objects", {})
        if not neo_by_date:
            return NEOTodayResponse(count=0, hazardous_count=0, top_objects=[])

        # There should be exactly "today"
        objects = next(iter(neo_by_date.values()), [])
        count = len(objects)

        hazardous = [o for o in objects if o.get("is_potentially_hazardous_asteroid") is True]
        hazardous_count = len(hazardous)

        # pick "top objects" = prioritize hazardous then largest diameter
        def diameter_max_m(obj: dict) -> float:
            diam = obj.get("estimated_diameter", {}).get("meters", {})
            return float(diam.get("estimated_diameter_max") or 0.0)

        sorted_objs = sorted(objects, key=lambda o: (o.get("is_potentially_hazardous_asteroid") is True, diameter_max_m(o)), reverse=True)
        top = sorted_objs[:10]

        def to_item(o: dict) -> NEOItem:
            diam = o.get("estimated_diameter", {}).get("meters", {})
            approach = (o.get("close_approach_data") or [{}])[0]
            miss_km = approach.get("miss_distance", {}).get("kilometers")
            rel_kps = approach.get("relative_velocity", {}).get("kilometers_per_second")

            return NEOItem(
                name=o.get("name", "unknown"),
                nasa_jpl_url=o.get("nasa_jpl_url"),
                is_potentially_hazardous_asteroid=bool(o.get("is_potentially_hazardous_asteroid")),
                estimated_diameter_m_min=float(diam.get("estimated_diameter_min") or 0.0),
                estimated_diameter_m_max=float(diam.get("estimated_diameter_max") or 0.0),
                close_approach_date=approach.get("close_approach_date"),
                miss_distance_km=float(miss_km) if miss_km else None,
                relative_velocity_kps=float(rel_kps) if rel_kps else None,
            )

        return NEOTodayResponse(
            count=count,
            hazardous_count=hazardous_count,
            top_objects=[to_item(o) for o in top],
        )
    except UpstreamError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unexpected error: {e}")

