"""Backward-compatible service facade delegating integer-paise helpers to app.domain.money."""

from __future__ import annotations

from app.domain.money import (
    CANONICAL_UNITS,
    MAX_AMOUNT_PAISE,
    MAX_DURATION_MINUTES,
    MAX_ORDER_TOTAL_PAISE,
    MAX_QUANTITY,
    MAX_RATE_PAISE,
    _UNIT_SYNONYMS,
    format_inr_paise,
    format_optional_inr_paise,
    normalize_unit,
    parse_rate_to_paise,
    parse_rupees_to_paise,
    validate_compatible_unit,
    validate_non_negative_int,
    validate_positive_int,
)

__all__ = [
    "CANONICAL_UNITS",
    "MAX_AMOUNT_PAISE",
    "MAX_DURATION_MINUTES",
    "MAX_ORDER_TOTAL_PAISE",
    "MAX_QUANTITY",
    "MAX_RATE_PAISE",
    "_UNIT_SYNONYMS",
    "format_inr_paise",
    "format_optional_inr_paise",
    "normalize_unit",
    "parse_rate_to_paise",
    "parse_rupees_to_paise",
    "validate_compatible_unit",
    "validate_non_negative_int",
    "validate_positive_int",
]
