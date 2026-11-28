"""Authoritative event confirmation, superseding correction, and hard-delete routes."""

from __future__ import annotations

from fastapi import APIRouter, Query, Request
from fastapi.responses import JSONResponse

from app.routes import resolve_request_clock, resolve_request_settings
from app.schemas_ledger import (
    DEFAULT_WORKSPACE_ID,
    ConfirmEventsRequest,
    ConfirmEventsResponse,
    CorrectEventRequest,
    CorrectEventResponse,
    DeleteEventResponse,
)
from app.services.ledger import confirm_events, correct_event, delete_event

router = APIRouter(tags=["events"])


@router.post("/api/events/confirm", response_model=ConfirmEventsResponse)
def post_events_confirm_route(
    body: ConfirmEventsRequest,
    request: Request,
) -> JSONResponse:
    """Atomically confirm a reviewed operation or bundle under optimistic concurrency."""
    settings = resolve_request_settings(request)
    clock = resolve_request_clock(request)
    status_code, response = confirm_events(settings.app_db_path, body, clock)
    return JSONResponse(status_code=status_code, content=response.model_dump(mode="json"))


@router.post("/api/events/{event_id}/correct", response_model=CorrectEventResponse)
def post_event_correct_route(
    event_id: str,
    body: CorrectEventRequest,
    request: Request,
) -> CorrectEventResponse:
    """Supersede an effective ledger event with a same-kind replacement record."""
    settings = resolve_request_settings(request)
    clock = resolve_request_clock(request)
    return correct_event(settings.app_db_path, event_id, body, clock)


@router.delete("/api/events/{event_id}", response_model=DeleteEventResponse)
def delete_event_route(
    event_id: str,
    request: Request,
    expected_order_version: int = Query(..., ge=1),
    workspace_id: str = Query(default=DEFAULT_WORKSPACE_ID, min_length=1),
) -> DeleteEventResponse:
    """Hard-delete a leaf ledger event and restore any superseded predecessor."""
    settings = resolve_request_settings(request)
    clock = resolve_request_clock(request)
    return delete_event(
        settings.app_db_path,
        workspace_id.strip() or DEFAULT_WORKSPACE_ID,
        event_id,
        expected_order_version,
        clock,
    )
