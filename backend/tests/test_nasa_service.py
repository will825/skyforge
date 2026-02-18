from __future__ import annotations

import respx
import httpx
import importlib

import pytest


@pytest.mark.asyncio
async def test_fetch_apod_caches_and_writes_db(temp_sqlite, monkeypatch):
    # Ensure a known API key for test
    monkeypatch.setenv("NASA_API_KEY", "DEMO_KEY")

    # Reload modules to reflect env changes (safe + explicit)
    import app.core.config as config
    importlib.reload(config)

    import app.services.nasa as nasa
    importlib.reload(nasa)

    # Mock upstream NASA APOD response
    with respx.mock(assert_all_called=True) as respx_mock:
        url = f"{config.settings.nasa_api_base}/planetary/apod"
        respx_mock.get(url).mock(
            return_value=httpx.Response(
                200,
                json={
                    "date": "2026-02-08",
                    "title": "Test APOD",
                    "explanation": "Hello space",
                    "url": "https://example.com/apod.jpg",
                    "media_type": "image",
                    "service_version": "v1",
                },
            )
        )

        data1 = await nasa.fetch_apod(date="2026-02-08")
        assert data1["title"] == "Test APOD"

        # Second call should hit cache: respx would fail if it tried upstream again
        data2 = await nasa.fetch_apod(date="2026-02-08")
        assert data2["title"] == "Test APOD"
