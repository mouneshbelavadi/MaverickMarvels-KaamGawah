"""FastAPI route modules and shared route helpers for KaamGawah — Bolti Passbook."""

from __future__ import annotations

from fastapi import Request

from app.config import AppSettings, get_settings
from app.services.clock import Clock, SystemClock


def resolve_request_settings(request: Request) -> AppSettings:
    """Return app-bound settings or fall back to process settings."""
    configured = getattr(request.app.state, "settings", None)
    if isinstance(configured, AppSettings):
        return configured
    return get_settings()


def resolve_request_clock(request: Request) -> Clock:
    """Return app-bound clock or fall back to live IST/UTC system clock."""
    configured = getattr(request.app.state, "clock", None)
    if configured is not None:
        return configured
    return SystemClock()
