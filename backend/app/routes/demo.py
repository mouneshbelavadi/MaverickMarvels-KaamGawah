"""Explicit synthetic demo workspace reset route (`POST /api/demo/reset`)."""

from __future__ import annotations

from fastapi import APIRouter, Request

from app.routes import resolve_request_clock, resolve_request_settings
from app.schemas_ledger import DemoResetRequest, DemoResetResponse
from app.services.seed import reset_demo_workspace

router = APIRouter(tags=["demo"])


@router.post("/api/demo/reset", response_model=DemoResetResponse)
def post_demo_reset_route(
    request: Request,
    body: DemoResetRequest | None = None,
) -> DemoResetResponse:
    """Explicitly clear or re-seed a synthetic demo workspace (`is_demo == 1` only)."""
    settings = resolve_request_settings(request)
    clock = resolve_request_clock(request)
    payload = body if body is not None else DemoResetRequest()
    return reset_demo_workspace(
        settings.app_db_path,
        payload.workspace_id,
        payload.seed_mode,
        clock,
    )
