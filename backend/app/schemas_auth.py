"""Strict Pydantic v2 schemas for simple local worker login, registration & preferences."""

from __future__ import annotations

import re

from pydantic import Field, field_validator

from app.schemas_ledger import (
    DEFAULT_WORKSPACE_ID,
    StrictSchema,
    UnitRatePaise,
    _default_workspace_id,
    _normalize_unit,
    _strip_optional_text,
    _strip_required_text,
)

SUPPORTED_PROFILE_LOCALES = frozenset(
    {"en-IN", "hi-IN", "ta-IN", "te-IN", "kn-IN", "ml-IN"}
)
_PIN_RE = re.compile(r"^\d{4,6}$")


def _validate_profile_locale(value: object) -> str:
    cleaned = _strip_required_text(value) if value is not None else "en-IN"
    if cleaned not in SUPPORTED_PROFILE_LOCALES:
        raise ValueError(
            "preferred_locale must be one of en-IN, hi-IN, ta-IN, te-IN, kn-IN, ml-IN."
        )
    return cleaned


def _validate_optional_pin(value: object) -> str | None:
    cleaned = _strip_optional_text(value)
    if cleaned is None:
        return None
    if not _PIN_RE.fullmatch(cleaned):
        raise ValueError("PIN must be 4 to 6 digits.")
    return cleaned


def _normalize_optional_unit(value: object) -> str | None:
    cleaned = _strip_optional_text(value)
    if cleaned is None:
        return None
    return _normalize_unit(cleaned)


class WorkerProfileDTO(StrictSchema):
    """Public worker profile and saved passbook preferences (never exposes PIN hash)."""

    id: str = Field(..., min_length=1)
    workspace_id: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1, max_length=80)
    phone: str | None = Field(default=None, max_length=24)
    has_pin: bool = False
    preferred_locale: str = "en-IN"
    default_work_type: str | None = None
    default_unit: str | None = None
    default_rate_paise: int | None = None
    default_contractor: str | None = None
    is_active: bool = False
    created_at_utc: str
    updated_at_utc: str


class AuthRegisterRequest(StrictSchema):
    """Simple local worker registration request (zero password/OTP requirement)."""

    workspace_id: str = Field(default=DEFAULT_WORKSPACE_ID, min_length=1)
    name: str = Field(..., min_length=1, max_length=80)
    phone: str | None = Field(default=None, max_length=24)
    pin: str | None = Field(default=None, max_length=6)
    preferred_locale: str = "en-IN"
    default_work_type: str | None = Field(default=None, max_length=120)
    default_unit: str | None = Field(default=None, max_length=20)
    default_rate_paise: UnitRatePaise | None = None
    default_contractor: str | None = Field(default=None, max_length=60)

    _norm_ws = field_validator("workspace_id", mode="before")(_default_workspace_id)
    _norm_name = field_validator("name", mode="before")(_strip_required_text)
    _norm_phone = field_validator("phone", mode="before")(_strip_optional_text)
    _check_pin = field_validator("pin", mode="before")(_validate_optional_pin)
    _check_loc = field_validator("preferred_locale", mode="before")(
        _validate_profile_locale
    )
    _norm_wt = field_validator("default_work_type", mode="before")(
        _strip_optional_text
    )
    _norm_unit = field_validator("default_unit", mode="before")(
        _normalize_optional_unit
    )
    _norm_ctr = field_validator("default_contractor", mode="before")(
        _strip_optional_text
    )


class AuthLoginRequest(StrictSchema):
    """Sign-in request using 1-tap profile_id or name/phone (+ optional PIN if set)."""

    workspace_id: str = Field(default=DEFAULT_WORKSPACE_ID, min_length=1)
    profile_id: str | None = Field(default=None, max_length=64)
    name: str | None = Field(default=None, max_length=80)
    phone: str | None = Field(default=None, max_length=24)
    pin: str | None = Field(default=None, max_length=6)

    _norm_ws = field_validator("workspace_id", mode="before")(_default_workspace_id)
    _norm_pid = field_validator("profile_id", mode="before")(_strip_optional_text)
    _norm_name = field_validator("name", mode="before")(_strip_optional_text)
    _norm_phone = field_validator("phone", mode="before")(_strip_optional_text)
    _check_pin = field_validator("pin", mode="before")(_validate_optional_pin)


class AuthPreferencesUpdateRequest(StrictSchema):
    """Update active worker name, language, and saved work/rate defaults."""

    workspace_id: str = Field(default=DEFAULT_WORKSPACE_ID, min_length=1)
    name: str | None = Field(default=None, max_length=80)
    phone: str | None = Field(default=None, max_length=24)
    preferred_locale: str | None = None
    default_work_type: str | None = Field(default=None, max_length=120)
    default_unit: str | None = Field(default=None, max_length=20)
    default_rate_paise: UnitRatePaise | None = None
    default_contractor: str | None = Field(default=None, max_length=60)

    _norm_ws = field_validator("workspace_id", mode="before")(_default_workspace_id)
    _norm_name = field_validator("name", mode="before")(_strip_optional_text)
    _norm_phone = field_validator("phone", mode="before")(_strip_optional_text)
    _check_loc = field_validator("preferred_locale", mode="before")(
        lambda v: None if v is None else _validate_profile_locale(v)
    )
    _norm_wt = field_validator("default_work_type", mode="before")(
        _strip_optional_text
    )
    _norm_unit = field_validator("default_unit", mode="before")(
        _normalize_optional_unit
    )
    _norm_ctr = field_validator("default_contractor", mode="before")(
        _strip_optional_text
    )


class AuthSessionResponse(StrictSchema):
    """Session state returned after session check, login, registration, update, or logout."""

    authenticated: bool
    active_profile: WorkerProfileDTO | None = None
    saved_profiles: list[WorkerProfileDTO] = Field(default_factory=list)
