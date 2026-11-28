"""Simple local worker authentication, registration, and preference routes."""

from __future__ import annotations

from fastapi import APIRouter, Query, Request

from app.routes import resolve_request_clock, resolve_request_settings
from app.schemas_auth import (
    AuthLoginRequest,
    AuthPreferencesUpdateRequest,
    AuthRegisterRequest,
    AuthSessionResponse,
)
from app.schemas_ledger import DEFAULT_WORKSPACE_ID
from app.services.profiles import (
    get_auth_session,
    login_worker_profile,
    logout_worker_profile,
    register_worker_profile,
    update_active_preferences,
)

router = APIRouter(tags=["auth"])


@router.get("/api/auth/session", response_model=AuthSessionResponse)
def get_auth_session_route(
    request: Request,
    workspace_id: str = Query(default=DEFAULT_WORKSPACE_ID, min_length=1),
) -> AuthSessionResponse:
    settings = resolve_request_settings(request)
    return get_auth_session(settings.app_db_path, workspace_id)


@router.post("/api/auth/register", response_model=AuthSessionResponse)
def post_auth_register_route(
    body: AuthRegisterRequest,
    request: Request,
) -> AuthSessionResponse:
    settings = resolve_request_settings(request)
    clock = resolve_request_clock(request)
    return register_worker_profile(settings.app_db_path, body, clock)


@router.post("/api/auth/login", response_model=AuthSessionResponse)
def post_auth_login_route(
    body: AuthLoginRequest,
    request: Request,
) -> AuthSessionResponse:
    settings = resolve_request_settings(request)
    clock = resolve_request_clock(request)
    return login_worker_profile(settings.app_db_path, body, clock)


@router.patch("/api/auth/preferences", response_model=AuthSessionResponse)
def patch_auth_preferences_route(
    body: AuthPreferencesUpdateRequest,
    request: Request,
) -> AuthSessionResponse:
    settings = resolve_request_settings(request)
    clock = resolve_request_clock(request)
    return update_active_preferences(settings.app_db_path, body, clock)


@router.post("/api/auth/logout", response_model=AuthSessionResponse)
def post_auth_logout_route(
    request: Request,
    workspace_id: str = Query(default=DEFAULT_WORKSPACE_ID, min_length=1),
) -> AuthSessionResponse:
    settings = resolve_request_settings(request)
    clock = resolve_request_clock(request)
    return logout_worker_profile(settings.app_db_path, workspace_id, clock)
