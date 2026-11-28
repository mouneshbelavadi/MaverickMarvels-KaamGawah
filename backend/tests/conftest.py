"""Shared pytest fixtures for isolated backend foundation tests.

Each test receives an isolated temporary SQLite database path and a minimal
synthetic static directory containing `index.html` and `assets/app.js`.
"""

from __future__ import annotations

import sys
from collections.abc import Callable, Iterator
from pathlib import Path
from typing import Any

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

_BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

from app.config import AppSettings, get_settings  # noqa: E402
from app.main import create_app  # noqa: E402

SYNTHETIC_INDEX_HTML = """<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>KaamGawah — Bolti Passbook</title>
  </head>
  <body>
    <main>
      <h1>KaamGawah — Bolti Passbook</h1>
      <p>Every piece counts. Every rupee matters.</p>
    </main>
    <script type="module" src="/assets/app.js"></script>
  </body>
</html>
"""

SYNTHETIC_APP_JS = 'export const appTitle = "KaamGawah — Bolti Passbook";\n'


@pytest.fixture(autouse=True)
def _clear_settings_cache() -> Iterator[None]:
    """Ensure cached process settings never leak across isolated tests."""
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def db_path(tmp_path: Path) -> Path:
    """Return an isolated per-test SQLite database path inside `tmp_path`."""
    return tmp_path / "data" / "kaamgawah.db"


@pytest.fixture
def static_dir(tmp_path: Path) -> Path:
    """Create a minimal synthetic static asset tree for SPA and asset routing tests."""
    static_root = tmp_path / "static"
    assets_dir = static_root / "assets"
    assets_dir.mkdir(parents=True, exist_ok=True)
    (static_root / "index.html").write_text(SYNTHETIC_INDEX_HTML, encoding="utf-8")
    (assets_dir / "app.js").write_text(SYNTHETIC_APP_JS, encoding="utf-8")
    return static_root


@pytest.fixture
def make_settings(db_path: Path, static_dir: Path) -> Callable[..., AppSettings]:
    """Return a factory creating isolated `AppSettings` instances per test."""

    def _build(**overrides: Any) -> AppSettings:
        defaults: dict[str, Any] = {
            "app_db_path": str(db_path),
            "app_static_dir": str(static_dir),
            "speech_provider": "browser",
            "optional_speech_api_key": "",
            "optional_llm_api_key": "",
        }
        defaults.update(overrides)
        return AppSettings(**defaults)

    return _build


@pytest.fixture
def settings(make_settings: Callable[..., AppSettings]) -> AppSettings:
    """Provide default keyless `AppSettings` bound to `db_path` and `static_dir`."""
    return make_settings()


@pytest.fixture
def app_factory(
    make_settings: Callable[..., AppSettings],
) -> Callable[..., FastAPI]:
    """Return a factory creating `FastAPI` apps with isolated test settings."""

    def _create(**setting_overrides: Any) -> FastAPI:
        app_settings = make_settings(**setting_overrides)
        return create_app(settings=app_settings)

    return _create


@pytest.fixture
def app(settings: AppSettings) -> FastAPI:
    """Provide a FastAPI application configured for the current test."""
    return create_app(settings=settings)


@pytest.fixture
def client(app: FastAPI) -> Iterator[TestClient]:
    """Provide a `TestClient` with FastAPI lifespan startup/shutdown executed."""
    with TestClient(app) as test_client:
        yield test_client
