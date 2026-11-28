"""Smoke tests for SPA/static/API route isolation and JSON error envelopes."""

from __future__ import annotations

from collections.abc import Callable

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.schemas import ErrorEnvelope


@pytest.mark.parametrize("spa_path", ["/", "/work", "/work/ord_demo", "/earnings", "/settings"])
def test_spa_routes_return_html_shell(client: TestClient, spa_path: str) -> None:
    """Root and deep SPA routes serve `200 text/html` containing the app brand."""
    response = client.get(spa_path)

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/html")
    assert response.headers.get("X-Request-ID")
    assert "KaamGawah" in response.text
    assert "KaamGawah — Bolti Passbook" in response.text


def test_static_asset_served_and_missing_asset_returns_404(client: TestClient) -> None:
    """Existing `/assets/app.js` returns 200 while missing assets return 404 (not HTML)."""
    found = client.get("/assets/app.js")
    assert found.status_code == 200
    assert "text/html" not in found.headers["content-type"].lower()
    assert "KaamGawah" in found.text

    missing = client.get("/assets/missing.js")
    assert missing.status_code == 404
    assert "text/html" not in missing.headers["content-type"].lower()
    assert "<html" not in missing.text.lower()
    assert "KaamGawah — Bolti Passbook" not in missing.text


@pytest.mark.parametrize("method", ["GET", "POST", "DELETE"])
def test_unknown_api_routes_always_return_json_404(
    client: TestClient,
    method: str,
) -> None:
    """Unmatched `/api/*` requests across methods return normalized JSON 404 errors."""
    response = client.request(method, "/api/nonexistent")

    assert response.status_code == 404
    assert response.headers["content-type"].startswith("application/json")
    assert "<html" not in response.text.lower()

    request_id = response.headers.get("X-Request-ID")
    assert request_id

    payload = response.json()
    envelope = ErrorEnvelope.model_validate(payload)
    assert envelope.error.code == "API_ROUTE_NOT_FOUND"
    assert envelope.error.retryable is False
    assert envelope.error.request_id == request_id
    assert envelope.error.details.get("path") == "/api/nonexistent"


def test_oversized_json_body_returns_413_payload_too_large(
    app_factory: Callable[..., FastAPI],
) -> None:
    """Requests exceeding `max_json_body_bytes` fail with 413 PAYLOAD_TOO_LARGE JSON."""
    limit_bytes = 256
    limited_app = app_factory(max_json_body_bytes=limit_bytes)

    with TestClient(limited_app) as limited_client:
        oversized = limited_client.post(
            "/api/nonexistent",
            json={"payload": "x" * 512},
        )

        assert oversized.status_code == 413
        assert oversized.headers["content-type"].startswith("application/json")
        request_id = oversized.headers.get("X-Request-ID")
        assert request_id

        envelope = ErrorEnvelope.model_validate(oversized.json())
        assert envelope.error.code == "PAYLOAD_TOO_LARGE"
        assert envelope.error.retryable is False
        assert envelope.error.request_id == request_id
        assert envelope.error.details.get("max_bytes") == limit_bytes

        # Verify exact boundary: payload equal to limit passes middleware to routing (404),
        # while limit + 1 byte fails with 413 PAYLOAD_TOO_LARGE.
        within_limit_body = b"{" + b'"a":"' + b"y" * (limit_bytes - 8) + b'"}'
        assert len(within_limit_body) == limit_bytes
        within_resp = limited_client.post(
            "/api/nonexistent",
            content=within_limit_body,
            headers={"Content-Type": "application/json"},
        )
        assert within_resp.status_code == 404

        over_by_one_body = b"{" + b'"a":"' + b"y" * (limit_bytes - 7) + b'"}'
        assert len(over_by_one_body) == limit_bytes + 1
        over_by_one_resp = limited_client.post(
            "/api/nonexistent",
            content=over_by_one_body,
            headers={"Content-Type": "application/json"},
        )
        assert over_by_one_resp.status_code == 413
        over_envelope = ErrorEnvelope.model_validate(over_by_one_resp.json())
        assert over_envelope.error.code == "PAYLOAD_TOO_LARGE"
        assert over_envelope.error.retryable is False
        assert over_envelope.error.details.get("max_bytes") == limit_bytes
