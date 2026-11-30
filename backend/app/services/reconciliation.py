"""Backward-compatible service facade delegating reconciliation logic to app.domain.reconciliation."""

from __future__ import annotations

from app.domain.reconciliation import (
    HOURLY_STATUS_COMPUTED,
    HOURLY_STATUS_NOT_RECORDED,
    HOURLY_STATUS_RATE_UNKNOWN,
    IST_ZONE,
    build_receipt_payload,
    compute_order_reconciliation,
    compute_workspace_summary,
    format_inr_paise,
)

__all__ = [
    "HOURLY_STATUS_COMPUTED",
    "HOURLY_STATUS_NOT_RECORDED",
    "HOURLY_STATUS_RATE_UNKNOWN",
    "IST_ZONE",
    "build_receipt_payload",
    "compute_order_reconciliation",
    "compute_workspace_summary",
    "format_inr_paise",
]
