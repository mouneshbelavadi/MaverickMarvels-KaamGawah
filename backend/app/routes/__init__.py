"""FastAPI route modules and shared route helpers for KaamGawah — Bolti Passbook."""

from __future__ import annotations

from fastapi import Request

from app.config import AppSettings, get_settings


def resolve_request_settings(request: Request) -> AppSettings:
    """Return app-bound settings or fall back to process settings."""
    configured = getattr(request.app.state, "settings", None)
    if isinstance(configured, AppSettings):
        return configured
    return get_settings()
