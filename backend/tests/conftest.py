from __future__ import annotations

import importlib
import pytest


@pytest.fixture()
def temp_sqlite(tmp_path, monkeypatch):
    """
    Use a temp DB for each test so we don't touch your real skyforge.db.
    """
    db_path = tmp_path / "test_skyforge.db"
    monkeypatch.setenv("SQLITE_PATH", str(db_path))

    # Reload settings module so it picks up the new env var
    import app.core.config as config
    importlib.reload(config)

    # Reload DB module too, so it sees updated settings.sqlite_path
    import app.db.database as database
    importlib.reload(database)

    database.init_db()
    return db_path
