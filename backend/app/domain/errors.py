"""Pure domain exception types for deterministic reconciliation and validation."""

from __future__ import annotations

from typing import Any


class DomainValidationError(ValueError):
    """Structured domain validation error suitable for clarification prompts.

    Subclasses ``ValueError`` so callers checking for ``ValueError`` continue to
    work while structured attributes expose machine-readable codes and
    clarification choices without depending on web frameworks.
    """

    def __init__(
        self,
        message: str,
        *,
        code: str = "VALIDATION_ERROR",
        subcode: str = "VALIDATION_ERROR",
        field: str | None = None,
        clarification_needed: bool = False,
        clarification_options: tuple[str, ...] = (),
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.code = code
        self.subcode = subcode
        self.field = field
        self.clarification_needed = clarification_needed
        self.clarification_options = tuple(clarification_options)
        self.details = dict(details) if details else {}

    def to_dict(self) -> dict[str, Any]:
        """Return a JSON-serializable representation for clarification flows."""
        return {
            "code": self.code,
            "subcode": self.subcode,
            "field": self.field,
            "message": self.message,
            "clarification_needed": self.clarification_needed,
            "clarification_options": list(self.clarification_options),
            "details": dict(self.details),
        }
