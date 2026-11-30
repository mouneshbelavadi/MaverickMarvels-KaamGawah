"""Pydantic v2 API schemas for normalized errors, health, and capabilities."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


def _utc_now_iso() -> str:
    """Return the current UTC timestamp formatted in ISO-8601 `...Z` notation."""
    return datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


class ErrorDetail(BaseModel):
    """Machine-readable error payload nested under `error`."""

    model_config = ConfigDict(extra="forbid")

    code: str = Field(
        ...,
        min_length=1,
        description="Stable UPPER_SNAKE_CASE error code for UI recovery logic.",
    )
    message: str = Field(
        ...,
        min_length=1,
        description="Safe human-readable diagnostic summary without stack traces or secrets.",
    )
    details: dict[str, Any] = Field(
        default_factory=dict,
        description="Structured contextual details; {} when empty.",
    )
    retryable: bool = Field(
        default=False,
        description="True only when repeating the exact request unchanged may succeed.",
    )
    request_id: str = Field(
        ...,
        min_length=1,
        description="Per-request correlation identifier.",
    )

    @field_validator("details", mode="before")
    @classmethod
    def _coerce_none_details(cls, value: object) -> object:
        if value is None:
            return {}
        return value


class ErrorEnvelope(BaseModel):
    """Standard normalized JSON error response envelope for `/api/*` endpoints."""

    model_config = ConfigDict(extra="forbid")

    error: ErrorDetail


class HealthResponse(BaseModel):
    """Read-only database readiness and schema version report for `GET /api/health`."""

    model_config = ConfigDict(extra="forbid")

    status: Literal["ok"] = "ok"
    database: Literal["ready"] = "ready"
    schema_version: int = Field(..., ge=0, description="Latest applied SQLite migration version.")
    demo_mode: bool = Field(
        default=True,
        description="Indicates whether the active local workspace is synthetic demo mode.",
    )
    timestamp_utc: str = Field(
        default_factory=_utc_now_iso,
        description="UTC timestamp of the readiness check in ISO-8601 `...Z` format.",
    )

    @field_validator("timestamp_utc", mode="before")
    @classmethod
    def _format_timestamp_utc(cls, value: object) -> object:
        if isinstance(value, datetime):
            dt = value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)
            return dt.strftime("%Y-%m-%dT%H:%M:%SZ")
        return value


class CapabilitiesFeatures(BaseModel):
    """Explicit feature flags exposed in `GET /api/capabilities`."""

    model_config = ConfigDict(extra="forbid")

    single_delivery_plus_correction: bool = Field(
        default=True,
        description="Single effective delivery classification per order plus superseding correction.",
    )
    rework_resubmission_lifecycle: bool = Field(
        default=True,
        description="Rework resolution lifecycle transferring pending rework to accepted, rejected, or unaccounted.",
    )
    explicit_batch_closure: bool = Field(
        default=True,
        description="Explicit clean or unresolved batch closure and reopen lifecycle.",
    )
    contractor_verified_acknowledgment: bool = Field(
        default=False,
        description="Contractor-verified acknowledgment flow (out of P0/P1 demo scope).",
    )


class CapabilitiesResponse(BaseModel):
    """Truthful server-side capability report for `GET /api/capabilities` (zero secrets)."""

    model_config = ConfigDict(extra="forbid")

    keyless_mode: bool = Field(
        ...,
        description="True when running without optional external speech or LLM API keys.",
    )
    speech_provider: str = Field(
        ...,
        min_length=1,
        description="Configured server speech provider mode (defaults to 'browser').",
    )
    upload_stt_configured: bool = Field(
        ...,
        description="Whether optional server upload speech-to-text is configured.",
    )
    llm_parser_configured: bool = Field(
        ...,
        description="Whether optional server LLM parsing is configured.",
    )
    ui_locales: list[str] = Field(
        default_factory=list,
        description="Locales implemented in the frontend UI dictionary.",
    )
    parser_locales: list[str] = Field(
        default_factory=list,
        description="Locales supported by the deterministic backend parser.",
    )
    supported_units: list[str] = Field(
        default_factory=lambda: ["pair", "piece", "dozen", "bundle"],
        description="Canonical piecework units accepted by the ledger.",
    )
    features: CapabilitiesFeatures = Field(
        default_factory=CapabilitiesFeatures,
        description="Enabled and deferred domain workflow flags.",
    )
    note: str = Field(
        default="Browser Web Speech availability is detected client-side",
        description="Reminder that live browser STT/TTS detection occurs client-side.",
    )


from app.schemas_ledger import (  # noqa: E402
    AsOfStanding,
    CandidateOrderDTO,
    CloseOrderRequest,
    ClosureKind,
    ClosureState,
    ConfirmedOperation,
    ConfirmEventsRequest,
    ConfirmEventsResponse,
    CorrectEventRequest,
    CorrectEventResponse,
    DeleteEventResponse,
    DeleteOrderResponse,
    DeliveryClassifiedOp,
    DemoResetRequest,
    DemoResetResponse,
    DiscrepancyFlag,
    DiscrepancyNotedOp,
    ExpenseRecordedOp,
    LocalizedTextDTO,
    OrderAmendedOp,
    OrderClosedOp,
    OrderCreatedOp,
    OrderDetailResponse,
    OrderHeader,
    OrderReconciliationSummary,
    OrderReopenedOp,
    OrdersListResponse,
    OrderWithSummary,
    PaymentReceivedOp,
    PaymentRefundedOp,
    PeriodSummary,
    PeriodWindow,
    ProgressAddedOp,
    QueryAnswerDTO,
    QueryResultItemDTO,
    ReceiptFinances,
    ReceiptOptionalExpenses,
    ReceiptPayload,
    ReceiptQuantities,
    ReceiptResponse,
    ReceiptTerms,
    ReopenOrderRequest,
    ReworkResolvedOp,
    SettlementStatus,
    UnresolvedReasonCode,
    VoiceParseRequest,
    VoiceParseResponse,
    WarningDTO,
    WorkEventDTO,
    WorkspaceAsOfStanding,
    WorkspaceSummaryResponse,
    WorkStatus,
    WorkTimeRecordedOp,
)

__all__ = [
    "AsOfStanding",
    "CandidateOrderDTO",
    "CapabilitiesFeatures",
    "CapabilitiesResponse",
    "CloseOrderRequest",
    "ClosureKind",
    "ClosureState",
    "ConfirmEventsRequest",
    "ConfirmEventsResponse",
    "ConfirmedOperation",
    "CorrectEventRequest",
    "CorrectEventResponse",
    "DeleteEventResponse",
    "DeleteOrderResponse",
    "DeliveryClassifiedOp",
    "DemoResetRequest",
    "DemoResetResponse",
    "DiscrepancyFlag",
    "DiscrepancyNotedOp",
    "ErrorDetail",
    "ErrorEnvelope",
    "ExpenseRecordedOp",
    "HealthResponse",
    "LocalizedTextDTO",
    "OrderAmendedOp",
    "OrderClosedOp",
    "OrderCreatedOp",
    "OrderDetailResponse",
    "OrderHeader",
    "OrderReconciliationSummary",
    "OrderReopenedOp",
    "OrderWithSummary",
    "OrdersListResponse",
    "PaymentReceivedOp",
    "PaymentRefundedOp",
    "PeriodSummary",
    "PeriodWindow",
    "ProgressAddedOp",
    "QueryAnswerDTO",
    "QueryResultItemDTO",
    "ReceiptFinances",
    "ReceiptOptionalExpenses",
    "ReceiptPayload",
    "ReceiptQuantities",
    "ReceiptResponse",
    "ReceiptTerms",
    "ReopenOrderRequest",
    "ReworkResolvedOp",
    "SettlementStatus",
    "UnresolvedReasonCode",
    "VoiceParseRequest",
    "VoiceParseResponse",
    "WarningDTO",
    "WorkEventDTO",
    "WorkStatus",
    "WorkTimeRecordedOp",
    "WorkspaceAsOfStanding",
    "WorkspaceSummaryResponse",
]
