from __future__ import annotations

import importlib
import time

import respx
import httpx
import pytest


@pytest.mark.asyncio
async def test_fetch_iss_now_writes_db_and_caches(temp_sqlite):
    # Reload settings/db first so services use the temp DB path
    import app.core.config as config
    importlib.reload(config)

    import app.db.database as database
    importlib.reload(database)
    database.init_db()

    import app.services.iss as iss
    importlib.reload(iss)

    now_ts = int(time.time())

    with respx.mock(assert_all_called=True) as respx_mock:
        url = f"{config.settings.where_iss_base}/satellites/25544"
        respx_mock.get(url).mock(
            return_value=httpx.Response(
                200,
                json={
                    "timestamp": now_ts,
                    "latitude": -5.8,
                    "longitude": -155.14,
                    "altitude": 425.0,
                    "velocity": 27561.6,
                    "visibility": "daylight",
                },
            )
        )

        data1 = await iss.fetch_iss_now()
        assert data1["visibility"] == "daylight"

        # Second call should be cached
        data2 = await iss.fetch_iss_now()
        assert data2["visibility"] == "daylight"

        # Track should have at least one point now (written to DB)
        track = iss.fetch_iss_track(minutes=90)
        assert len(track) >= 1
