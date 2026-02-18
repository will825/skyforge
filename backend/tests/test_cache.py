from __future__ import annotations

import time
from app.core.cache import TTLCache


def test_ttl_cache_set_get():
    c = TTLCache()
    c.set("hello", 123, ttl_seconds=10)
    assert c.get("hello") == 123


def test_ttl_cache_expiration():
    c = TTLCache()
    c.set("short", "x", ttl_seconds=1)
    time.sleep(1.1)
    assert c.get("short") is None
