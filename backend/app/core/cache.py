from __future__ import annotations

import time
from dataclasses import dataclass
from typing import Any


@dataclass
class CacheItem:
    expires_at: float
    value: Any


class TTLCache:
    """
    Simple in-memory cache:
    - key -> value
    - expires after ttl seconds
    """

    def __init__(self) -> None:
        self._store: dict[str, CacheItem] = {}

    def get(self, key: str) -> Any | None:
        item = self._store.get(key)
        if not item:
            return None
        if time.time() >= item.expires_at:
            self._store.pop(key, None)
            return None
        return item.value

    def set(self, key: str, value: Any, ttl_seconds: int) -> None:
        self._store[key] = CacheItem(expires_at=time.time() + ttl_seconds, value=value)

    def clear(self) -> None:
        self._store.clear()
