"""Lazy keyless capability inspection for KaamGawah — Bolti Passbook.

All checks inspect local configuration booleans only; zero outbound network
calls are executed and zero secret values are ever returned.
"""

from __future__ import annotations

from app.config import AppSettings
from app.schemas import CapabilitiesFeatures, CapabilitiesResponse

UI_LOCALES: tuple[str, ...] = ("en-IN", "hi-IN", "ta-IN", "te-IN", "kn-IN", "ml-IN")
PARSER_LOCALES: tuple[str, ...] = ("en-IN", "hi-IN", "ta-IN", "te-IN", "kn-IN", "ml-IN")
SUPPORTED_UNITS: tuple[str, ...] = ("pair", "piece", "dozen", "bundle")
CLIENT_SPEECH_NOTE = "Browser Web Speech availability is detected client-side"


def build_capabilities(settings: AppSettings) -> CapabilitiesResponse:
    """Build a truthful server capability report without network calls or secret leaks."""
    upload_stt_configured = bool(settings.optional_speech_api_key.strip())
    llm_parser_configured = bool(settings.optional_llm_api_key.strip())
    keyless_mode = not (upload_stt_configured or llm_parser_configured)
    speech_provider = settings.speech_provider.strip().lower() or "browser"

    return CapabilitiesResponse(
        keyless_mode=keyless_mode,
        speech_provider=speech_provider,
        upload_stt_configured=upload_stt_configured,
        llm_parser_configured=llm_parser_configured,
        ui_locales=list(UI_LOCALES),
        parser_locales=list(PARSER_LOCALES),
        supported_units=list(SUPPORTED_UNITS),
        features=CapabilitiesFeatures(
            single_delivery_plus_correction=True,
            rework_resubmission_lifecycle=False,
            contractor_verified_acknowledgment=False,
        ),
        note=CLIENT_SPEECH_NOTE,
    )
