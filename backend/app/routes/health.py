"""Read-only health and SQLite readiness route (`GET /api/health`)."""

from __future__ import annotations

import logging

from fastapi import APIRouter, Request

from app.database import check_database_readiness
from app.errors import ApiError
from app.routes import resolve_request_settings
from app.schemas import HealthResponse

logger = logging.getLogger(__name__)

router = APIRouter(tags=["health"])


@router.get("/api/health", response_model=HealthResponse)
def get_health(request: Request) -> HealthResponse:
    """Verify local SQLite read/write readiness without external network calls."""
    settings = resolve_request_settings(request)
    try:
        schema_version = check_database_readiness(settings.app_db_path)
    except Exception as exc:
        logger.warning("Database readiness probe failed: %s", type(exc).__name__)
        raise ApiError(
            status_code=503,
            code="DATABASE_UNAVAILABLE",
            message="Local database is currently unavailable.",
            details={"reason": "db_unavailable"},
            retryable=True,
        ) from exc

    return HealthResponse(
        status="ok",
        database="ready",
        schema_version=schema_version,
        demo_mode=True,
    )
