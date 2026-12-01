"""FastAPI application factory, lifecycle setup, and API/SPA routing."""

from __future__ import annotations

import sys
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path, PurePosixPath

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, Response
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.routing import Match

_BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

from app.config import AppSettings, get_settings  # noqa: E402
from app.database import initialize_database  # noqa: E402
from app.errors import (  # noqa: E402
    ApiError,
    BodySizeLimitMiddleware,
    RequestIDMiddleware,
    register_exception_handlers,
)
from app.routes.auth import router as auth_router  # noqa: E402
from app.routes.capabilities import router as capabilities_router  # noqa: E402
from app.routes.demo import router as demo_router  # noqa: E402
from app.routes.events import router as events_router  # noqa: E402
from app.routes.health import router as health_router  # noqa: E402
from app.routes.orders import router as orders_router  # noqa: E402
from app.routes.summary import router as summary_router  # noqa: E402
from app.routes.voice import router as voice_router  # noqa: E402
from app.services.clock import Clock, SystemClock  # noqa: E402

_API_CATCHALL_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"]
_SPA_METHODS = ["GET", "HEAD"]
_NO_CACHE_HEADERS = {"Cache-Control": "no-cache"}
_ROOT_STATIC_MEDIA_TYPES: dict[str, str | None] = {
    "/manifest.webmanifest": "application/manifest+json",
    "/favicon.ico": None,
    "/sw.js": "text/javascript",
}
_FRONTEND_NOT_BUILT_HTML = """<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>KaamGawah — Bolti Passbook</title>
  </head>
  <body>
    <main>
      <h1>KaamGawah — Bolti Passbook</h1>
      <p>Frontend static assets are not built yet (<code>index.html</code> missing).</p>
      <p>Build <code>frontend/dist</code> or run the frontend dev server; API health is available at <code>/api/health</code>.</p>
    </main>
  </body>
</html>
"""


def _resolve_static_file(base_dir: Path, relative_path: str) -> Path | None:
    """Resolve a relative path strictly inside `base_dir`, blocking traversal."""
    normalized = relative_path.replace("\\", "/").lstrip("/")
    if not normalized:
        return None
    posix = PurePosixPath(normalized)
    if posix.is_absolute() or ".." in posix.parts:
        return None

    resolved_base = base_dir.resolve()
    candidate = (resolved_base / Path(*posix.parts)).resolve()
    if candidate == resolved_base or not candidate.is_relative_to(resolved_base):
        return None
    if not candidate.is_file():
        return None
    return candidate


def _raise_missing_asset(request_path: str) -> None:
    """Raise a normalized 404 JSON error for missing static assets."""
    raise ApiError(
        status_code=404,
        code="NOT_FOUND",
        message=f"Static asset '{request_path}' was not found.",
        details={"path": request_path},
        retryable=False,
    )


def _serve_static_file(
    base_dir: Path,
    relative_path: str,
    request_path: str,
    *,
    media_type: str | None = None,
    headers: dict[str, str] | None = None,
) -> FileResponse:
    """Serve a file from `base_dir` or return 404 without falling back to `index.html`."""
    file_path = _resolve_static_file(base_dir, relative_path)
    if file_path is None:
        _raise_missing_asset(request_path)
    assert file_path is not None
    return FileResponse(path=file_path, media_type=media_type, headers=headers)


def _serve_spa_index(static_root: Path, request: Request) -> Response:
    """Serve compiled `index.html` for SPA routes, or 503 if not built yet."""
    path = request.url.path
    if path == "/api" or path.startswith("/api/"):
        raise ApiError(
            status_code=404,
            code="API_ROUTE_NOT_FOUND",
            message=f"API route '{path}' was not found.",
            details={"path": path},
            retryable=False,
        )
    if (
        path == "/assets"
        or path.startswith("/assets/")
        or path == "/icons"
        or path.startswith("/icons/")
        or path in _ROOT_STATIC_MEDIA_TYPES
    ):
        _raise_missing_asset(path)

    index_path = _resolve_static_file(static_root, "index.html")
    if index_path is not None:
        return FileResponse(
            path=index_path,
            media_type="text/html",
            headers=_NO_CACHE_HEADERS,
        )

    accept = request.headers.get("accept", "").lower()
    if "application/json" in accept and "text/html" not in accept:
        return JSONResponse(
            status_code=503,
            content={
                "status": "frontend_not_built",
                "message": "Frontend static assets are not built yet (index.html missing).",
            },
            headers=_NO_CACHE_HEADERS,
        )
    return HTMLResponse(
        status_code=503,
        content=_FRONTEND_NOT_BUILT_HTML,
        headers=_NO_CACHE_HEADERS,
    )


def create_app(settings: AppSettings | None = None, clock: Clock | None = None) -> FastAPI:
    """Construct and configure the KaamGawah FastAPI application."""
    resolved_settings = settings or get_settings()
    resolved_clock = clock or SystemClock()
    static_root = Path(resolved_settings.app_static_dir).resolve()
    assets_root = static_root / "assets"
    icons_root = static_root / "icons"

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        initialize_database(resolved_settings.app_db_path)
        yield

    app = FastAPI(
        title="KaamGawah — Bolti Passbook",
        version="0.1.0",
        lifespan=lifespan,
    )
    app.state.settings = resolved_settings
    app.state.clock = resolved_clock

    register_exception_handlers(app)
    # Starlette executes add_middleware in LIFO order: BodySizeLimit inner, RequestID outer.
    app.add_middleware(
        BodySizeLimitMiddleware,
        max_json_body_bytes=resolved_settings.max_json_body_bytes,
        max_upload_bytes=resolved_settings.max_upload_bytes,
    )
    app.add_middleware(RequestIDMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origin_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID"],
    )

    # 1. Registered /api/* endpoints.
    app.include_router(health_router)
    app.include_router(capabilities_router)
    app.include_router(auth_router)
    app.include_router(orders_router)
    app.include_router(events_router)
    app.include_router(summary_router)
    app.include_router(demo_router)
    app.include_router(voice_router)

    # 2. Catch-all /api/* isolation guard (unknown API paths always return JSON 404).
    @app.api_route("/api", methods=_API_CATCHALL_METHODS, include_in_schema=False)
    @app.api_route("/api/{path:path}", methods=_API_CATCHALL_METHODS, include_in_schema=False)
    def api_route_not_found(request: Request, path: str = "") -> Response:
        allowed_methods: list[str] = []
        for route in request.app.routes:
            if getattr(route, "path", "") in {"/api", "/api/{path:path}"}:
                break
            match, _ = route.matches(request.scope)
            if match == Match.PARTIAL:
                for method in _API_CATCHALL_METHODS:
                    probe_scope = dict(request.scope)
                    probe_scope["method"] = method
                    probe_match, _ = route.matches(probe_scope)
                    if probe_match == Match.FULL:
                        allowed_methods.append(method)
        if allowed_methods:
            raise StarletteHTTPException(
                status_code=405,
                headers={"Allow": ", ".join(sorted(set(allowed_methods)))},
            )
        raise ApiError(
            status_code=404,
            code="API_ROUTE_NOT_FOUND",
            message=f"API route '{request.url.path}' was not found.",
            details={"path": request.url.path},
            retryable=False,
        )

    # 3. Strict static assets (never fall back to index.html on missing asset).
    @app.api_route("/assets", methods=_SPA_METHODS, include_in_schema=False)
    def missing_assets_root(request: Request) -> Response:
        _raise_missing_asset(request.url.path)
        raise AssertionError("unreachable")

    @app.api_route("/assets/{asset_path:path}", methods=_SPA_METHODS, include_in_schema=False)
    def serve_asset(request: Request, asset_path: str) -> Response:
        return _serve_static_file(assets_root, asset_path, request.url.path)

    @app.api_route("/icons", methods=_SPA_METHODS, include_in_schema=False)
    def missing_icons_root(request: Request) -> Response:
        _raise_missing_asset(request.url.path)
        raise AssertionError("unreachable")

    @app.api_route("/icons/{icon_path:path}", methods=_SPA_METHODS, include_in_schema=False)
    def serve_icon(request: Request, icon_path: str) -> Response:
        return _serve_static_file(icons_root, icon_path, request.url.path)

    @app.api_route("/manifest.webmanifest", methods=_SPA_METHODS, include_in_schema=False)
    def serve_manifest(request: Request) -> Response:
        return _serve_static_file(
            static_root,
            "manifest.webmanifest",
            request.url.path,
            media_type="application/manifest+json",
        )

    @app.api_route("/favicon.ico", methods=_SPA_METHODS, include_in_schema=False)
    def serve_favicon(request: Request) -> Response:
        return _serve_static_file(static_root, "favicon.ico", request.url.path)

    @app.api_route("/sw.js", methods=_SPA_METHODS, include_in_schema=False)
    def serve_service_worker(request: Request) -> Response:
        return _serve_static_file(
            static_root,
            "sw.js",
            request.url.path,
            media_type="text/javascript",
            headers=_NO_CACHE_HEADERS,
        )

    # 4. SPA fallback for root and non-API GET/HEAD routes.
    @app.api_route("/", methods=_SPA_METHODS, include_in_schema=False)
    @app.api_route("/{spa_path:path}", methods=_SPA_METHODS, include_in_schema=False)
    def serve_spa(request: Request, spa_path: str = "") -> Response:
        return _serve_spa_index(static_root, request)

    return app


app = create_app()
