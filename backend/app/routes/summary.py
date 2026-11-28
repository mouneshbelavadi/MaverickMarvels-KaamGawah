"""Read-only workspace earnings and IST standing summary route (`GET /api/summary`)."""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Query, Request

from app.routes import resolve_request_clock, resolve_request_settings
from app.schemas_ledger import DEFAULT_WORKSPACE_ID, WorkspaceSummaryResponse
from app.services.ledger import get_workspace_summary

router = APIRouter(tags=["summary"])


@router.get("/api/summary", response_model=WorkspaceSummaryResponse)
def get_workspace_summary_route(
    request: Request,
    workspace_id: str = Query(default=DEFAULT_WORKSPACE_ID, min_length=1),
    period: Literal["all", "today", "this_month", "custom"] = Query(default="all"),
    from_date_ist: str | None = Query(default=None),
    to_date_ist: str | None = Query(default=None),
) -> WorkspaceSummaryResponse:
    """Compute IST period flow metrics alongside cumulative per-order standing."""
    settings = resolve_request_settings(request)
    clock = resolve_request_clock(request)
    return get_workspace_summary(
        settings.app_db_path,
        workspace_id.strip() or DEFAULT_WORKSPACE_ID,
        period,
        from_date_ist,
        to_date_ist,
        clock,
    )
