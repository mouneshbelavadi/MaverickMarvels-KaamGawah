"""Normalized JSON error envelope, ASGI request-ID and size-limit middlewares,
and FastAPI exception handlers.
"""

from __future__ import annotations

import logging
import re
import uuid
from collections.abc import Mapping
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.datastructures import Headers, MutableHeaders
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.schemas import ErrorDetail, ErrorEnvelope

logger = logging.getLogger(__name__)

_SAFE_REQUEST_ID_RE = re.compile(r"^[A-Za-z0-9._-]{1,64}$")
_VALIDATION_SOURCE_PREFIXES = frozenset({"body", "query", "path", "header", "cookie"})
_HTTP_STATUS_CODES: dict[int, tuple[str, bool, str]] = {
    400: ("MALFORMED_REQUEST", False, "The request could not be parsed."),
    401: ("UNAUTHORIZED", False, "Authentication is required."),
    403: ("FORBIDDEN", False, "You do not have permission to perform this action."),
    404: ("NOT_FOUND", False, "The requested resource was not found."),
    405: ("METHOD_NOT_ALLOWED", False, "This HTTP method is not allowed on this endpoint."),
    409: ("CONFLICT", False, "The request conflicts with the current resource state."),
    413: ("PAYLOAD_TOO_LARGE", False, "Request payload exceeds the maximum allowed size."),
    415: ("UNSUPPORTED_MEDIA_TYPE", False, "Unsupported Content-Type header."),
    422: ("VALIDATION_ERROR", False, "Request validation failed."),
    429: ("RATE_LIMITED", True, "Too many requests; please retry shortly."),
    503: ("SERVICE_UNAVAILABLE", True, "Service is temporarily unavailable."),
}


def generate_request_id() -> str:
    """Generate a request correlation ID in `req_<uuid12>` format."""
    return f"req_{uuid.uuid4().hex[:12]}"


def _is_safe_request_id(value: str) -> bool:
    """Validate an incoming X-Request-ID header against safe ASCII characters."""
    return bool(value and _SAFE_REQUEST_ID_RE.fullmatch(value))


def get_request_id(request: Request) -> str:
    """Retrieve `request.state.request_id`, generating and storing one if absent."""
    existing = getattr(request.state, "request_id", None)
    if isinstance(existing, str) and _is_safe_request_id(existing):
        return existing
    request_id = generate_request_id()
    request.state.request_id = request_id
    return request_id


def _is_api_path(path: str) -> bool:
    """Return True when the request path targets `/api` or `/api/*`."""
    return path == "/api" or path.startswith("/api/")


def _is_multipart_content_type(content_type: str) -> bool:
    """Return True when Content-Type media type is `multipart/form-data`."""
    media_type = content_type.split(";", 1)[0].strip().lower()
    return media_type == "multipart/form-data"


class ApiError(StarletteHTTPException):
    """Domain or protocol error rendered using the standard JSON error envelope.

    Subclasses `StarletteHTTPException` so FastAPI's body-parsing handler
    re-raises it cleanly rather than converting streaming-limit failures into 400.
    """

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        details: dict[str, Any] | None = None,
        retryable: bool = False,
        headers: Mapping[str, str] | None = None,
    ) -> None:
        super().__init__(status_code=status_code, detail=message, headers=headers)
        self.code = code
        self.message = message
        self.details: dict[str, Any] = dict(details) if details else {}
        self.retryable = retryable


def build_error_response(
    *,
    request: Request,
    status_code: int,
    code: str,
    message: str,
    details: dict[str, Any] | None = None,
    retryable: bool = False,
    headers: Mapping[str, str] | None = None,
) -> JSONResponse:
    """Construct a normalized JSON error response with X-Request-ID attached."""
    request_id = get_request_id(request)
    envelope = ErrorEnvelope(
        error=ErrorDetail(
            code=code,
            message=message,
            details=dict(details) if details else {},
            retryable=retryable,
            request_id=request_id,
        )
    )
    response_headers = dict(headers) if headers else {}
    response_headers.setdefault("X-Request-ID", request_id)
    return JSONResponse(
        status_code=status_code,
        content=envelope.model_dump(mode="json"),
        headers=response_headers,
    )


class RequestIDMiddleware:
    """ASGI middleware generating or propagating `req_<uuid12>` correlation IDs."""

    def __init__(self, app: ASGIApp, header_name: str = "X-Request-ID") -> None:
        self.app = app
        self.header_name = header_name

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers = Headers(scope=scope)
        incoming = headers.get(self.header_name, "").strip()
        request_id = incoming if _is_safe_request_id(incoming) else generate_request_id()

        state = scope.setdefault("state", {})
        state["request_id"] = request_id

        async def send_with_request_id(message: Message) -> None:
            if message["type"] == "http.response.start":
                response_headers = MutableHeaders(scope=message)
                if self.header_name not in response_headers:
                    response_headers[self.header_name] = request_id
            await send(message)

        await self.app(scope, receive, send_with_request_id)


class BodySizeLimitMiddleware:
    """ASGI middleware enforcing separate byte limits for JSON and multipart bodies.

    Checks `Content-Length` upfront when provided and also tracks streamed body
    bytes incrementally across `receive()` calls for chunked or unlabelled bodies.
    """

    def __init__(
        self,
        app: ASGIApp,
        max_json_body_bytes: int = 1_048_576,
        max_upload_bytes: int = 10_485_760,
    ) -> None:
        if max_json_body_bytes <= 0 or max_upload_bytes <= 0:
            raise ValueError("Body size limits must be strictly positive integers.")
        self.app = app
        self.max_json_body_bytes = max_json_body_bytes
        self.max_upload_bytes = max_upload_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers = Headers(scope=scope)
        is_multipart = _is_multipart_content_type(headers.get("content-type", ""))
        max_bytes = self.max_upload_bytes if is_multipart else self.max_json_body_bytes

        raw_content_length = headers.get("content-length")
        if raw_content_length is not None:
            try:
                content_length = int(raw_content_length.strip())
            except ValueError:
                content_length = -1

            if content_length < 0:
                response = build_error_response(
                    request=Request(scope),
                    status_code=400,
                    code="MALFORMED_REQUEST",
                    message="Invalid Content-Length header.",
                    details={"reason": "Invalid Content-Length header."},
                    retryable=False,
                )
                await response(scope, receive, send)
                return

            if content_length > max_bytes:
                response = build_error_response(
                    request=Request(scope),
                    status_code=413,
                    code="PAYLOAD_TOO_LARGE",
                    message=f"Request payload exceeds the {max_bytes}-byte limit.",
                    details={"max_bytes": max_bytes},
                    retryable=False,
                )
                await response(scope, receive, send)
                return

        bytes_received = 0
        response_started = False

        async def limited_receive() -> Message:
            nonlocal bytes_received
            message = await receive()
            if message["type"] == "http.request":
                chunk = message.get("body", b"")
                bytes_received += len(chunk)
                if bytes_received > max_bytes:
                    raise ApiError(
                        status_code=413,
                        code="PAYLOAD_TOO_LARGE",
                        message=f"Request payload exceeds the {max_bytes}-byte limit.",
                        details={"max_bytes": max_bytes},
                        retryable=False,
                    )
            return message

        async def tracked_send(message: Message) -> None:
            nonlocal response_started
            if message["type"] == "http.response.start":
                response_started = True
            await send(message)

        try:
            await self.app(scope, limited_receive, tracked_send)
        except ApiError as exc:
            if response_started:
                raise
            response = build_error_response(
                request=Request(scope),
                status_code=exc.status_code,
                code=exc.code,
                message=exc.message,
                details=exc.details,
                retryable=exc.retryable,
                headers=exc.headers,
            )
            await response(scope, receive, send)


def _format_validation_field(loc: tuple[Any, ...] | list[Any]) -> str:
    """Convert Pydantic error `loc` tuples into clean dotted field names."""
    parts = [str(part) for part in loc]
    if len(parts) > 1 and parts[0] in _VALIDATION_SOURCE_PREFIXES:
        parts = parts[1:]
    return ".".join(parts) if parts else "request"


def _format_validation_subcode(error_type: object) -> str:
    """Convert Pydantic error `type` strings into UPPER_SNAKE_CASE subcodes."""
    normalized = re.sub(r"[^A-Za-z0-9]+", "_", str(error_type)).strip("_").upper()
    return normalized or "VALIDATION_ERROR"


def _extract_validation_subcode_and_message(err: Mapping[str, Any]) -> tuple[str, str]:
    """Extract explicit `CODE: msg` subcode from validator errors or normalize Pydantic's `type`."""
    raw_msg = str(err.get("msg", "Invalid value."))
    cleaned_msg = re.sub(r"^Value error,\s*", "", raw_msg)
    match = re.match(r"^([A-Z][A-Z0-9_]{2,}):\s*(.+)$", cleaned_msg)
    if match:
        return match.group(1), match.group(2)
    return _format_validation_subcode(err.get("type", "validation_error")), raw_msg


async def api_error_handler(request: Request, exc: Exception) -> JSONResponse:
    """Handle explicit `ApiError` exceptions using the normalized JSON envelope."""
    assert isinstance(exc, ApiError)
    return build_error_response(
        request=request,
        status_code=exc.status_code,
        code=exc.code,
        message=exc.message,
        details=exc.details,
        retryable=exc.retryable,
        headers=exc.headers,
    )


async def validation_error_handler(request: Request, exc: Exception) -> JSONResponse:
    """Handle FastAPI `RequestValidationError` with `422 VALIDATION_ERROR` and `field_errors`."""
    assert isinstance(exc, RequestValidationError)
    field_errors: list[dict[str, str]] = []
    for err in exc.errors():
        subcode, message = _extract_validation_subcode_and_message(err)
        field_errors.append(
            {
                "field": _format_validation_field(err.get("loc", ())),
                "subcode": subcode,
                "message": message,
            }
        )
    return build_error_response(
        request=request,
        status_code=422,
        code="VALIDATION_ERROR",
        message="Request validation failed. Please review the submitted fields.",
        details={"field_errors": field_errors},
        retryable=False,
    )


async def http_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Handle Starlette/FastAPI `HTTPException` (`404`/`405`/etc.) in JSON envelope form."""
    assert isinstance(exc, StarletteHTTPException)
    status_code = exc.status_code
    path = request.url.path

    default_code = "INTERNAL_ERROR" if status_code >= 500 else "HTTP_ERROR"
    default_retryable = status_code >= 500
    default_message = "Request failed."
    code, retryable, fallback_message = _HTTP_STATUS_CODES.get(
        status_code, (default_code, default_retryable, default_message)
    )

    detail_text = exc.detail.strip() if isinstance(exc.detail, str) and exc.detail.strip() else ""
    details: dict[str, Any] = {}

    if status_code == 404:
        if _is_api_path(path):
            code = "API_ROUTE_NOT_FOUND"
            message = f"API route '{path}' was not found."
        else:
            code = "NOT_FOUND"
            message = detail_text or fallback_message
        details = {"path": path}
    elif status_code == 405:
        message = f"Method {request.method} is not allowed on '{path}'."
        details = {"method": request.method, "path": path}
    elif status_code == 400:
        message = detail_text or fallback_message
        details = {"reason": message}
    else:
        message = detail_text or fallback_message

    return build_error_response(
        request=request,
        status_code=status_code,
        code=code,
        message=message,
        details=details,
        retryable=retryable,
        headers=exc.headers,
    )


async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Handle unexpected runtime exceptions as `500 INTERNAL_ERROR` with zero leaks."""
    request_id = get_request_id(request)
    logger.error(
        "Unhandled server exception type=%s request_id=%s method=%s path=%s",
        type(exc).__name__,
        request_id,
        request.method,
        request.url.path,
    )
    return build_error_response(
        request=request,
        status_code=500,
        code="INTERNAL_ERROR",
        message="An unexpected internal error occurred. Please try again.",
        details={},
        retryable=True,
    )


def register_exception_handlers(app: FastAPI) -> None:
    """Register all KaamGawah JSON error handlers onto a FastAPI application."""
    app.add_exception_handler(ApiError, api_error_handler)
    app.add_exception_handler(RequestValidationError, validation_error_handler)
    app.add_exception_handler(StarletteHTTPException, http_exception_handler)
    app.add_exception_handler(Exception, unhandled_exception_handler)
