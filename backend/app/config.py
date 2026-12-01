"""Runtime configuration for KaamGawah — Bolti Passbook.

All settings default safely for keyless, zero-`.env` startup in both Docker
containers and local development environments.
"""

from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_DOCKERENV_PATH = Path("/.dockerenv")
_DOCKER_DEFAULT_DB_PATH = "/data/kaamgawah.db"
_LOCAL_DEFAULT_DB_PATH = "./data/kaamgawah.db"
_DOCKER_DEFAULT_STATIC_DIR = "/app/static"


def _default_db_path() -> str:
    """Resolve the default SQLite path based on env var or container runtime."""
    env_value = os.getenv("APP_DB_PATH", "").strip()
    if env_value:
        return env_value
    if _DOCKERENV_PATH.exists():
        return _DOCKER_DEFAULT_DB_PATH
    return _LOCAL_DEFAULT_DB_PATH


def _default_static_dir() -> str:
    """Resolve the built frontend static directory without requiring env vars."""
    env_value = os.getenv("APP_STATIC_DIR", "").strip()
    if env_value:
        return env_value

    module_path = Path(__file__).resolve()
    candidates: list[Path] = []
    if len(module_path.parents) > 2:
        candidates.append(module_path.parents[2] / "frontend" / "dist")
    candidates.append(Path("frontend/dist").resolve())
    candidates.append(Path(_DOCKER_DEFAULT_STATIC_DIR))

    for candidate in candidates:
        if candidate.is_dir():
            return str(candidate)

    if _DOCKERENV_PATH.exists():
        return _DOCKER_DEFAULT_STATIC_DIR
    return str(candidates[0])


class AppSettings(BaseSettings):
    """Typed application settings loaded from process environment variables.

    No `.env` file or external API keys are required for startup. Optional API
    keys remain empty by default, are excluded from `repr()`, and must never be
    exposed in logs or `/api/capabilities`.
    """

    model_config = SettingsConfigDict(
        extra="ignore",
        case_sensitive=False,
        validate_default=True,
    )

    app_db_path: str = Field(
        default_factory=_default_db_path,
        description="SQLite database file path.",
    )
    speech_provider: str = Field(
        default="browser",
        description="Active speech provider identifier ('browser' when keyless).",
    )
    optional_speech_api_key: str = Field(
        default="",
        repr=False,
        description="Optional server-side upload STT API key; empty in keyless mode.",
    )
    optional_llm_api_key: str = Field(
        default="",
        repr=False,
        description="Optional server-side LLM parser API key; empty in keyless mode.",
    )
    max_json_body_bytes: int = Field(
        default=1_048_576,
        gt=0,
        description="Maximum allowed byte size for non-multipart JSON/text bodies (1 MiB).",
    )
    max_upload_bytes: int = Field(
        default=10_485_760,
        gt=0,
        description="Maximum allowed byte size for multipart audio uploads (10 MiB).",
    )
    app_static_dir: str = Field(
        default_factory=_default_static_dir,
        description="Directory containing compiled frontend static bundle assets.",
    )
    cors_allow_origins: str = Field(
        default="*",
        description="Comma-separated allowed CORS origins for split frontend/backend hosting.",
    )

    @field_validator("app_db_path", mode="before")
    @classmethod
    def _normalize_db_path(cls, value: object) -> str:
        if value is None or (isinstance(value, str) and not value.strip()):
            return _default_db_path()
        return str(value).strip()

    @field_validator("app_static_dir", mode="before")
    @classmethod
    def _normalize_static_dir(cls, value: object) -> str:
        if value is None or (isinstance(value, str) and not value.strip()):
            return _default_static_dir()
        return str(value).strip()

    @field_validator("speech_provider", mode="before")
    @classmethod
    def _normalize_speech_provider(cls, value: object) -> str:
        if value is None or (isinstance(value, str) and not value.strip()):
            return "browser"
        return str(value).strip().lower()

    @field_validator("optional_speech_api_key", "optional_llm_api_key", mode="before")
    @classmethod
    def _normalize_optional_key(cls, value: object) -> str:
        if value is None:
            return ""
        return str(value).strip()

    @property
    def upload_stt_configured(self) -> bool:
        """Whether an optional server upload STT API key is configured."""
        return bool(self.optional_speech_api_key)

    @property
    def llm_parser_configured(self) -> bool:
        """Whether an optional server LLM parser API key is configured."""
        return bool(self.optional_llm_api_key)

    @property
    def keyless_mode(self) -> bool:
        """Whether the backend is operating without any external speech/LLM keys."""
        return not (self.upload_stt_configured or self.llm_parser_configured)

    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated CORS origins cleanly."""
        raw = (self.cors_allow_origins or "*").strip()
        if not raw or raw == "*":
            return ["*"]
        return [item.strip() for item in raw.split(",") if item.strip()] or ["*"]


@lru_cache(maxsize=1)
def get_settings() -> AppSettings:
    """Return cached runtime settings instance."""
    return AppSettings()
