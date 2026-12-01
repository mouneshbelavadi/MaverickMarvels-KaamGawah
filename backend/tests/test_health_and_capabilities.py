"""Smoke tests for `GET /api/health` and `GET /api/capabilities`."""

from __future__ import annotations

from collections.abc import Callable
from pathlib import Path
from typing import Any

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.config import AppSettings
from app.main import create_app
from app.schemas import CapabilitiesResponse, ErrorEnvelope, HealthResponse


def _assert_error_envelope(
    payload: dict[str, Any],
    *,
    expected_code: str,
    expected_retryable: bool,
    header_request_id: str,
) -> None:
    """Validate normalized JSON error envelope shape and correlation ID."""
    envelope = ErrorEnvelope.model_validate(payload)
    assert envelope.error.code == expected_code
    assert envelope.error.retryable is expected_retryable
    assert envelope.error.request_id
    assert envelope.error.request_id == header_request_id


def test_health_ready_returns_ok_and_request_id(client: TestClient) -> None:
    """GET /api/health reports SQLite readiness, schema version 1, and demo mode."""
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/json")
    request_id = response.headers.get("X-Request-ID")
    assert request_id

    data = response.json()
    parsed = HealthResponse.model_validate(data)
    assert parsed.status == "ok"
    assert parsed.database == "ready"
    assert parsed.schema_version == 3
    assert parsed.demo_mode is True
    assert parsed.timestamp_utc.endswith("Z")


def test_health_returns_503_when_db_path_inside_regular_file(
    tmp_path: Path,
    app: FastAPI,
    make_settings: Callable[..., AppSettings],
) -> None:
    """GET /api/health returns 503 DATABASE_UNAVAILABLE when DB path is inside a file."""
    regular_file = tmp_path / "occupied_file"
    regular_file.write_text("not a directory", encoding="utf-8")
    unwritable_db_path = regular_file / "kaamgawah.db"

    # Verify both runtime readiness failure on an active app and direct non-lifespan app probe.
    with TestClient(app) as booted_client:
        app.state.settings = make_settings(app_db_path=str(unwritable_db_path))
        runtime_resp = booted_client.get("/api/health")

        assert runtime_resp.status_code == 503
        assert runtime_resp.headers["content-type"].startswith("application/json")
        runtime_request_id = runtime_resp.headers.get("X-Request-ID")
        assert runtime_request_id
        _assert_error_envelope(
            runtime_resp.json(),
            expected_code="DATABASE_UNAVAILABLE",
            expected_retryable=True,
            header_request_id=runtime_request_id,
        )

    unbooted_app = create_app(settings=make_settings(app_db_path=str(unwritable_db_path)))
    unbooted_client = TestClient(unbooted_app)
    try:
        direct_resp = unbooted_client.get("/api/health")
    finally:
        unbooted_client.close()

    assert direct_resp.status_code == 503
    assert direct_resp.headers["content-type"].startswith("application/json")
    direct_request_id = direct_resp.headers.get("X-Request-ID")
    assert direct_request_id
    _assert_error_envelope(
        direct_resp.json(),
        expected_code="DATABASE_UNAVAILABLE",
        expected_retryable=True,
        header_request_id=direct_request_id,
    )


def test_capabilities_keyless_defaults(client: TestClient) -> None:
    """GET /api/capabilities returns honest keyless defaults when optional keys are unset."""
    response = client.get("/api/capabilities")

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/json")
    assert response.headers.get("X-Request-ID")

    data = response.json()
    caps = CapabilitiesResponse.model_validate(data)
    assert caps.keyless_mode is True
    assert caps.speech_provider == "browser"
    assert caps.upload_stt_configured is False
    assert caps.llm_parser_configured is False
    assert "hi-IN" in caps.ui_locales
    assert "en-IN" in caps.ui_locales
    assert isinstance(caps.parser_locales, list)
    assert caps.supported_units == ["pair", "piece", "dozen", "bundle"]
    assert caps.features.single_delivery_plus_correction is True
    assert caps.features.rework_resubmission_lifecycle is True
    assert caps.features.explicit_batch_closure is True
    assert caps.features.contractor_verified_acknowledgment is False


@pytest.mark.parametrize("via_env", [False, True])
def test_capabilities_never_leaks_secret_keys(
    monkeypatch: pytest.MonkeyPatch,
    db_path: Path,
    static_dir: Path,
    make_settings: Callable[..., AppSettings],
    via_env: bool,
) -> None:
    """GET /api/capabilities exposes booleans only and never echoes secret strings."""
    speech_secret = "super-secret-xyz"
    llm_secret = "secret-llm-abc"

    if via_env:
        monkeypatch.setenv("OPTIONAL_SPEECH_API_KEY", speech_secret)
        monkeypatch.setenv("OPTIONAL_LLM_API_KEY", llm_secret)
        isolated_settings = AppSettings(
            app_db_path=str(db_path),
            app_static_dir=str(static_dir),
        )
    else:
        isolated_settings = make_settings(
            optional_speech_api_key=speech_secret,
            optional_llm_api_key=llm_secret,
        )

    assert speech_secret not in repr(isolated_settings)
    assert llm_secret not in repr(isolated_settings)

    secret_app = create_app(settings=isolated_settings)
    with TestClient(secret_app) as secret_client:
        response = secret_client.get("/api/capabilities")

    assert response.status_code == 200
    assert speech_secret not in response.text
    assert llm_secret not in response.text
    for header_val in response.headers.values():
        assert speech_secret not in header_val
        assert llm_secret not in header_val

    caps = CapabilitiesResponse.model_validate(response.json())
    assert caps.keyless_mode is False
    assert caps.upload_stt_configured is True
    assert caps.llm_parser_configured is True
