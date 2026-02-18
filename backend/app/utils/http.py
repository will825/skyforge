from __future__ import annotations

from typing import Any
import logging
import httpx

log = logging.getLogger("skyforge.http")


class UpstreamError(Exception):
    """Raised when an external API fails in a controlled way."""


async def get_json(
    url: str,
    params: dict[str, Any] | None = None,
    timeout: float = 10.0,
) -> dict[str, Any]:
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.get(url, params=params)
    except httpx.RequestError as e:
        raise UpstreamError(f"Network error calling upstream: {e}") from e

    if resp.status_code >= 400:
        raise UpstreamError(f"Upstream returned {resp.status_code}: {resp.text[:200]}")

    try:
        data = resp.json()
    except Exception as e:
        raise UpstreamError(f"Upstream returned invalid JSON: {e}") from e

    if not isinstance(data, dict):
        raise UpstreamError("Upstream returned non-object JSON")

    log.info("GET %s params=%s -> keys=%s", url, params, list(data.keys()))
    return data

