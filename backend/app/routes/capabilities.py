"""Read-only server capability inspection route (`GET /api/capabilities`)."""

from __future__ import annotations

from fastapi import APIRouter, Request

from app.routes import resolve_request_settings
from app.schemas import CapabilitiesResponse
from app.services.provider import build_capabilities

router = APIRouter(tags=["capabilities"])


@router.get("/api/capabilities", response_model=CapabilitiesResponse)
def get_capabilities(request: Request) -> CapabilitiesResponse:
    """Return keyless/optional provider and locale capability metadata."""
    settings = resolve_request_settings(request)
    return build_capabilities(settings)
