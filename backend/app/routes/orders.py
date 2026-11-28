"""Work order listing, detail, receipt preview, and privacy hard-delete routes."""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Query, Request
from fastapi.responses import PlainTextResponse, Response

from app.database import get_connection
from app.errors import ApiError
from app.routes import resolve_request_clock, resolve_request_settings
from app.schemas_ledger import (
    DEFAULT_WORKSPACE_ID,
    DeleteOrderResponse,
    OrderDetailResponse,
    OrdersListResponse,
    ReceiptResponse,
)
from app.services.ledger import (
    delete_order,
    get_order_detail,
    get_order_receipt,
    list_orders,
)

router = APIRouter(tags=["orders"])

_ALLOWED_RECEIPT_LOCALES = frozenset({"hi-IN", "ta-IN", "kn-IN", "te-IN", "ml-IN", "en-IN"})


def _resolve_workspace_locale(db_path: str, workspace_id: str) -> str:
    """Read workspace locale from SQLite, falling back to 'hi-IN'."""
    conn = get_connection(db_path)
    try:
        row = conn.execute(
            "SELECT locale FROM workspaces WHERE id = ?",
            (workspace_id,),
        ).fetchone()
        if row is not None and row["locale"]:
            return str(row["locale"])
        return "hi-IN"
    finally:
        conn.close()


@router.get("/api/orders", response_model=OrdersListResponse)
def get_orders_route(
    request: Request,
    workspace_id: str = Query(default=DEFAULT_WORKSPACE_ID, min_length=1),
    status: Literal["active", "completed", "closed", "all"] = Query(default="all"),
) -> OrdersListResponse:
    """List orders in a workspace with server-computed reconciliation summaries."""
    settings = resolve_request_settings(request)
    clock = resolve_request_clock(request)
    return list_orders(settings.app_db_path, workspace_id.strip() or DEFAULT_WORKSPACE_ID, status, clock)


@router.get("/api/orders/{order_id}", response_model=OrderDetailResponse)
def get_order_detail_route(
    order_id: str,
    request: Request,
    workspace_id: str = Query(default=DEFAULT_WORKSPACE_ID, min_length=1),
) -> OrderDetailResponse:
    """Return an order header, reconciliation summary, discrepancy flags, and events."""
    settings = resolve_request_settings(request)
    clock = resolve_request_clock(request)
    return get_order_detail(
        settings.app_db_path,
        workspace_id.strip() or DEFAULT_WORKSPACE_ID,
        order_id,
        clock,
    )


@router.get("/api/orders/{order_id}/receipt", response_model=ReceiptResponse)
def get_order_receipt_route(
    order_id: str,
    request: Request,
    workspace_id: str = Query(default=DEFAULT_WORKSPACE_ID, min_length=1),
    locale: str | None = Query(default=None),
    include_expenses: bool = Query(default=False),
    format: Literal["json", "text"] = Query(default="json"),
) -> ReceiptResponse | Response:
    """Generate a read-only shareable summary preview without auto-sending."""
    settings = resolve_request_settings(request)
    clock = resolve_request_clock(request)
    ws_id = workspace_id.strip() or DEFAULT_WORKSPACE_ID

    resolved_locale = locale.strip() if locale is not None else _resolve_workspace_locale(settings.app_db_path, ws_id)
    if resolved_locale not in _ALLOWED_RECEIPT_LOCALES:
        raise ApiError(
            status_code=422,
            code="VALIDATION_ERROR",
            message=f"Unsupported receipt locale '{resolved_locale}'.",
            details={
                "field_errors": [
                    {
                        "field": "locale",
                        "subcode": "SCHEMA_ERROR",
                        "message": "locale must be one of hi-IN, ta-IN, kn-IN, te-IN, ml-IN, en-IN.",
                    }
                ]
            },
        )

    receipt = get_order_receipt(
        settings.app_db_path,
        ws_id,
        order_id,
        resolved_locale,
        include_expenses,
        clock,
    )
    if format == "text":
        return PlainTextResponse(
            content=receipt.rendered_text,
            media_type="text/plain; charset=utf-8",
        )
    return receipt


@router.delete("/api/orders/{order_id}", response_model=DeleteOrderResponse)
def delete_order_route(
    order_id: str,
    request: Request,
    workspace_id: str = Query(default=DEFAULT_WORKSPACE_ID, min_length=1),
    expected_order_version: int | None = Query(default=None, ge=1),
) -> DeleteOrderResponse:
    """Hard-delete an order and all its events and idempotency records."""
    settings = resolve_request_settings(request)
    clock = resolve_request_clock(request)
    return delete_order(
        settings.app_db_path,
        workspace_id.strip() or DEFAULT_WORKSPACE_ID,
        order_id,
        expected_order_version,
        clock,
    )
