"""Pure integer-paise money arithmetic, exact Decimal parsing, and unit rules."""

from __future__ import annotations

import re
from collections.abc import Mapping
from decimal import Decimal, InvalidOperation
from typing import Any

from app.domain.errors import DomainValidationError

MAX_QUANTITY = 1_000_000
MAX_RATE_PAISE = 10_000_000
MAX_AMOUNT_PAISE = 100_000_000
MAX_ORDER_TOTAL_PAISE = 100_000_000
MAX_DURATION_MINUTES = 100_000

CANONICAL_UNITS = frozenset({"piece", "pair", "dozen", "bundle"})

_PLAIN_DECIMAL_RE = re.compile(r"^-?(?:\d+(?:\.\d+)?|\.\d+)$")
_WESTERN_GROUPED_RE = re.compile(r"^-?\d{1,3}(?:,\d{3})+(?:\.\d+)?$")
_INDIAN_GROUPED_RE = re.compile(r"^-?\d{1,2}(?:,\d{2})*,\d{3}(?:\.\d+)?$")

_UNIT_SYNONYMS: dict[str, str] = {
    "jodi": "pair",
    "jode": "pair",
    "pair": "pair",
    "pairs": "pair",
    "piece": "piece",
    "pieces": "piece",
    "pcs": "piece",
    "pc": "piece",
    "nag": "piece",
    "dozen": "dozen",
    "dozens": "dozen",
    "darjan": "dozen",
    "bundle": "bundle",
    "bundles": "bundle",
}


def require_exact_int(value: Any, field_name: str) -> int:
    """Validate that a numeric field is an exact Python int (never bool or float)."""
    if isinstance(value, (bool, float)) or not isinstance(value, int):
        raise DomainValidationError(
            f"Expected integer for '{field_name}', got {type(value).__name__}.",
            code="INVALID_NUMBER",
            subcode="FLOAT_OR_NON_INT_NOT_ALLOWED",
            field=field_name,
        )
    return value


def optional_exact_int(value: Any, field_name: str) -> int | None:
    """Validate an optional integer field (never bool or float)."""
    if value is None:
        return None
    return require_exact_int(value, field_name)


def _parse_decimal_input(
    raw: str | int | Decimal,
    *,
    field_name: str = "amount_rupees",
) -> Decimal:
    """Validate and convert a raw rupee value into a finite Decimal without floats."""
    if isinstance(raw, bool):
        raise DomainValidationError(
            "Boolean values are not valid rupee amounts.",
            code="INVALID_CURRENCY",
            subcode="BOOLEAN_NOT_ALLOWED",
            field=field_name,
        )
    if isinstance(raw, float):
        raise DomainValidationError(
            "Floating-point values are not permitted for rupee amounts.",
            code="INVALID_CURRENCY",
            subcode="FLOAT_NOT_ALLOWED",
            field=field_name,
        )
    if isinstance(raw, int):
        return Decimal(raw)
    if isinstance(raw, Decimal):
        if not raw.is_finite():
            raise DomainValidationError(
                "Rupee amount must be a finite number.",
                code="INVALID_CURRENCY",
                subcode="NON_FINITE_DECIMAL",
                field=field_name,
            )
        return raw
    if not isinstance(raw, str):
        raise DomainValidationError(
            "Rupee amount must be a string, int, or Decimal.",
            code="INVALID_CURRENCY",
            subcode="UNSUPPORTED_CURRENCY_TYPE",
            field=field_name,
        )

    cleaned = raw.strip()
    if cleaned.startswith("₹"):
        cleaned = cleaned[1:].strip()
    if not cleaned:
        raise DomainValidationError(
            "Rupee amount cannot be empty.",
            code="INVALID_CURRENCY",
            subcode="EMPTY_AMOUNT",
            field=field_name,
            clarification_needed=True,
        )
    if "e" in cleaned or "E" in cleaned:
        raise DomainValidationError(
            "Scientific notation is not allowed for rupee amounts.",
            code="INVALID_CURRENCY",
            subcode="SCIENTIFIC_NOTATION_NOT_ALLOWED",
            field=field_name,
        )

    if "," in cleaned:
        if not (
            _WESTERN_GROUPED_RE.fullmatch(cleaned)
            or _INDIAN_GROUPED_RE.fullmatch(cleaned)
        ):
            raise DomainValidationError(
                f"Malformed digit separators in rupee amount: {raw!r}",
                code="INVALID_CURRENCY",
                subcode="MALFORMED_SEPARATORS",
                field=field_name,
                clarification_needed=True,
            )
        normalized = cleaned.replace(",", "")
    else:
        if not _PLAIN_DECIMAL_RE.fullmatch(cleaned):
            raise DomainValidationError(
                f"Malformed rupee amount: {raw!r}",
                code="INVALID_CURRENCY",
                subcode="MALFORMED_CURRENCY",
                field=field_name,
                clarification_needed=True,
            )
        normalized = cleaned

    try:
        dec = Decimal(normalized)
    except InvalidOperation as exc:
        raise DomainValidationError(
            f"Invalid rupee amount: {raw!r}",
            code="INVALID_CURRENCY",
            subcode="INVALID_DECIMAL",
            field=field_name,
            clarification_needed=True,
        ) from exc

    if not dec.is_finite():
        raise DomainValidationError(
            "Rupee amount must be a finite number.",
            code="INVALID_CURRENCY",
            subcode="NON_FINITE_DECIMAL",
            field=field_name,
        )
    return dec


def parse_rupees_to_paise(
    raw: str | int | Decimal,
    *,
    allow_zero: bool = False,
    maximum: int = MAX_AMOUNT_PAISE,
    field_name: str = "amount_rupees",
) -> int:
    """Convert an exact rupee input (<=2 decimal places) into exact integer paise."""
    dec = _parse_decimal_input(raw, field_name=field_name)
    exponent = dec.as_tuple().exponent
    if not isinstance(exponent, int) or exponent < -2:
        raise DomainValidationError(
            "Rupee amount cannot have more than 2 decimal places.",
            code="INVALID_CURRENCY",
            subcode="TOO_MANY_DECIMAL_PLACES",
            field=field_name,
            clarification_needed=True,
        )

    scaled = dec * 100
    if scaled % 1 != 0:
        raise DomainValidationError(
            "Rupee amount must convert to an exact integer number of paise.",
            code="INVALID_CURRENCY",
            subcode="INEXACT_PAISE",
            field=field_name,
        )

    paise = int(scaled)
    if paise < 0:
        raise DomainValidationError(
            f"{field_name} cannot be negative.",
            code="INVALID_CURRENCY",
            subcode="NEGATIVE_INPUT",
            field=field_name,
        )
    minimum = 0 if allow_zero else 1
    if paise < minimum or paise > maximum:
        raise DomainValidationError(
            f"Rupee amount in paise must be between {minimum} and {maximum}.",
            code="INVALID_CURRENCY",
            subcode="ZERO_AMOUNT_NOT_ALLOWED" if paise == 0 else "AMOUNT_OUT_OF_RANGE",
            field=field_name,
            clarification_needed=paise == 0,
        )
    return paise


def parse_rate_to_paise(
    raw: str | int | Decimal | None,
    *,
    allow_unknown: bool = False,
    field_name: str = "agreed_rate_paise",
) -> int | None:
    """Parse an optional or required piece rate strictly, distinguishing missing from zero."""
    if raw is None:
        if allow_unknown:
            return None
        raise DomainValidationError(
            "Piece rate is missing and must be provided or clarified.",
            code="MISSING_RATE",
            subcode="RATE_REQUIRED",
            field=field_name,
            clarification_needed=True,
        )
    try:
        return parse_rupees_to_paise(
            raw,
            allow_zero=False,
            maximum=MAX_RATE_PAISE,
            field_name=field_name,
        )
    except DomainValidationError as exc:
        subcode = "ZERO_RATE_NOT_ALLOWED" if exc.subcode == "ZERO_AMOUNT_NOT_ALLOWED" else exc.subcode
        raise DomainValidationError(
            exc.message,
            code="INVALID_RATE",
            subcode=subcode,
            field=field_name,
            clarification_needed=True,
        ) from exc


def validate_positive_int(
    value: int,
    field_name: str,
    *,
    minimum: int = 1,
    maximum: int = MAX_QUANTITY,
) -> int:
    """Validate that `value` is a non-boolean int within `[minimum, maximum]`."""
    checked = require_exact_int(value, field_name)
    if checked < 0:
        raise DomainValidationError(
            f"{field_name} cannot be negative.",
            code="INVALID_QUANTITY",
            subcode="NEGATIVE_INPUT",
            field=field_name,
        )
    if checked < minimum or checked > maximum:
        raise DomainValidationError(
            f"{field_name} must be between {minimum} and {maximum}.",
            code="INVALID_QUANTITY",
            subcode="VALUE_OUT_OF_RANGE",
            field=field_name,
        )
    return checked


def validate_non_negative_int(
    value: int,
    field_name: str,
    *,
    maximum: int = MAX_QUANTITY,
) -> int:
    """Validate that `value` is a non-negative non-boolean int within `[0, maximum]`."""
    return validate_positive_int(value, field_name, minimum=0, maximum=maximum)


def normalize_unit(raw_unit: str) -> str:
    """Normalize supported piecework unit aliases to a canonical unit string."""
    if not isinstance(raw_unit, str):
        raise DomainValidationError(
            "Unit must be a string.",
            code="INVALID_UNIT",
            subcode="INVALID_UNIT_TYPE",
            field="unit",
            clarification_needed=True,
            clarification_options=tuple(sorted(CANONICAL_UNITS)),
        )
    key = raw_unit.strip().lower()
    if not key or key not in _UNIT_SYNONYMS:
        raise DomainValidationError(
            f"Unsupported piecework unit: {raw_unit!r}",
            code="INVALID_UNIT",
            subcode="UNSUPPORTED_UNIT",
            field="unit",
            clarification_needed=True,
            clarification_options=tuple(sorted(CANONICAL_UNITS)),
            details={"received_unit": raw_unit},
        )
    return _UNIT_SYNONYMS[key]


def validate_compatible_unit(
    expected_unit: str,
    observed_unit: str | None,
    *,
    conversion_rule: Mapping[tuple[str, str], int] | None = None,
    field_name: str = "unit",
) -> tuple[str, int]:
    """Ensure event units match the batch unit unless an explicit conversion rule applies.

    Returns ``(canonical_order_unit, integer_multiplier)``. Never mixes piece
    and pair (or dozen/bundle) counts implicitly without an agreed rule.
    """
    canon_expected = normalize_unit(expected_unit)
    if observed_unit is None:
        return canon_expected, 1
    canon_observed = normalize_unit(observed_unit)
    if canon_observed == canon_expected:
        return canon_expected, 1

    if conversion_rule and (canon_observed, canon_expected) in conversion_rule:
        factor = require_exact_int(
            conversion_rule[(canon_observed, canon_expected)],
            "unit_conversion_factor",
        )
        if factor > 0:
            return canon_expected, factor

    raise DomainValidationError(
        (
            f"Incompatible unit {canon_observed!r} for batch unit {canon_expected!r}; "
            f"confirm the unit or provide an agreed conversion rule."
        ),
        code="UNIT_MISMATCH",
        subcode="INCOMPATIBLE_UNIT",
        field=field_name,
        clarification_needed=True,
        clarification_options=(canon_expected, canon_observed),
        details={
            "expected_unit": canon_expected,
            "received_unit": canon_observed,
        },
    )


def _group_indian_digits(digits: str) -> str:
    """Apply Indian digit grouping (`1,44,000`) to a non-negative integer string."""
    if len(digits) <= 3:
        return digits
    last_three = digits[-3:]
    rest = digits[:-3]
    groups: list[str] = []
    while len(rest) > 2:
        groups.append(rest[-2:])
        rest = rest[:-2]
    if rest:
        groups.append(rest)
    groups.reverse()
    return f"{','.join(groups)},{last_three}"


def format_inr_paise(paise: int) -> str:
    """Format integer paise into Indian-grouped INR text (e.g. `144000 -> '₹1,440'`)."""
    checked = require_exact_int(paise, "paise")
    sign = "-" if checked < 0 else ""
    rupees, rem_paise = divmod(abs(checked), 100)
    grouped = _group_indian_digits(str(rupees))
    frac = f".{rem_paise:02d}" if rem_paise else ""
    return f"{sign}₹{grouped}{frac}"


def format_optional_inr_paise(paise: int | None, unknown_label: str = "Rate pending") -> str:
    """Format an optional paise value without masquerading None as ₹0."""
    if paise is None:
        return unknown_label
    return format_inr_paise(paise)
