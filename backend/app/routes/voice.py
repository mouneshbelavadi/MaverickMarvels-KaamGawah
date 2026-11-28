"""Non-mutating voice transcript parsing and optional upload STT routes."""

from __future__ import annotations

from fastapi import APIRouter, File, Form, Request, UploadFile

from app.errors import ApiError
from app.routes import resolve_request_clock, resolve_request_settings
from app.schemas_ledger import VoiceParseRequest, VoiceParseResponse
from app.services.ledger import parse_draft_preview

router = APIRouter(tags=["voice"])

_ALLOWED_TRANSCRIBE_LOCALES = frozenset({"hi-IN", "ta-IN", "kn-IN", "te-IN", "ml-IN", "en-IN"})


@router.post("/api/voice/parse", response_model=VoiceParseResponse)
def post_voice_parse_route(
    body: VoiceParseRequest,
    request: Request,
) -> VoiceParseResponse:
    """Parse transcript + context into an unconfirmed draft bundle or read-only query."""
    settings = resolve_request_settings(request)
    clock = resolve_request_clock(request)
    return parse_draft_preview(settings.app_db_path, body, clock)


@router.post("/api/voice/transcribe")
async def post_voice_transcribe_route(
    request: Request,
    audio: UploadFile = File(...),
    locale: str = Form(default="hi-IN"),
    order_id: str | None = Form(default=None),
) -> dict[str, object]:
    """Fail truthfully with `503 PROVIDER_UNAVAILABLE` when no server STT key is configured."""
    settings = resolve_request_settings(request)
    normalized_locale = locale.strip()
    if normalized_locale not in _ALLOWED_TRANSCRIBE_LOCALES:
        raise ApiError(
            status_code=422,
            code="VALIDATION_ERROR",
            message=f"Unsupported transcription locale '{normalized_locale}'.",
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

    speech_provider = settings.speech_provider.strip().lower() or "browser"
    if not settings.optional_speech_api_key.strip():
        raise ApiError(
            status_code=503,
            code="PROVIDER_UNAVAILABLE",
            message="Voice provider key not set",
            details={
                "provider": speech_provider,
                "reason": "not_configured",
                "fallback": "manual_transcript_or_touch",
            },
            retryable=False,
        )

    # Read bounded bytes only when a server STT key is configured in optional env mode.
    _ = order_id
    payload = await audio.read(settings.max_upload_bytes + 1)
    if len(payload) > settings.max_upload_bytes:
        raise ApiError(
            status_code=413,
            code="PAYLOAD_TOO_LARGE",
            message=f"Uploaded audio exceeds maximum {settings.max_upload_bytes} bytes.",
            details={"max_bytes": settings.max_upload_bytes},
        )
    if not payload:
        raise ApiError(
            status_code=400,
            code="MALFORMED_REQUEST",
            message="Uploaded audio file is empty.",
            details={"reason": "empty_audio"},
        )

    raise ApiError(
        status_code=503,
        code="PROVIDER_UNAVAILABLE",
        message=f"Server transcription adapter for '{speech_provider}' is not enabled in this offline runtime.",
        details={
            "provider": speech_provider,
            "reason": "upstream_error",
            "fallback": "manual_transcript_or_touch",
        },
        retryable=True,
    )
