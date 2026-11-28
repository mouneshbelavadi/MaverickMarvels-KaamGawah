"""Deterministic integer-paise parsing, unit normalization, and INR formatting."""

from __future__ import annotations

import re
from decimal import Decimal, InvalidOperation

MAX_QUANTITY = 1_000_000
MAX_RATE_PAISE = 10_000_000
MAX_AMOUNT_PAISE = 100_000_000
MAX_ORDER_TOTAL_PAISE = 100_000_000
MAX_DURATION_MINUTES = 100_000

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


def _parse_decimal_input(raw: str | int | Decimal) -> Decimal:
    """Validate and convert a raw rupee value into a finite Decimal without floats."""
    if isinstance(raw, bool):
        raise ValueError("Boolean values are not valid rupee amounts.")
    if isinstance(raw, float):
        raise ValueError("Floating-point values are not permitted for rupee amounts.")
    if isinstance(raw, int):
        return Decimal(raw)
    if isinstance(raw, Decimal):
        if not raw.is_finite():
            raise ValueError("Rupee amount must be a finite number.")
        return raw
    if not isinstance(raw, str):
        raise ValueError("Rupee amount must be a string, int, or Decimal.")

    cleaned = raw.strip()
    if cleaned.startswith("₹"):
        cleaned = cleaned[1:].strip()
    if not cleaned:
        raise ValueError("Rupee amount cannot be empty.")
    if "e" in cleaned or "E" in cleaned:
        raise ValueError("Scientific notation is not allowed for rupee amounts.")

    if "," in cleaned:
        if not (
            _WESTERN_GROUPED_RE.fullmatch(cleaned)
            or _INDIAN_GROUPED_RE.fullmatch(cleaned)
        ):
            raise ValueError(f"Malformed digit separators in rupee amount: {raw!r}")
        normalized = cleaned.replace(",", "")
    else:
        if not _PLAIN_DECIMAL_RE.fullmatch(cleaned):
            raise ValueError(f"Malformed rupee amount: {raw!r}")
        normalized = cleaned

    try:
        dec = Decimal(normalized)
    except InvalidOperation as exc:
        raise ValueError(f"Invalid rupee amount: {raw!r}") from exc

    if not dec.is_finite():
        raise ValueError("Rupee amount must be a finite number.")
    return dec


def parse_rupees_to_paise(raw: str | int | Decimal) -> int:
    """Convert an exact rupee input (<=2 decimal places) into positive integer paise."""
    dec = _parse_decimal_input(raw)
    exponent = dec.as_tuple().exponent
    if not isinstance(exponent, int) or exponent < -2:
        raise ValueError("Rupee amount cannot have more than 2 decimal places.")

    scaled = dec * 100
    if scaled % 1 != 0:
        raise ValueError("Rupee amount must convert to an exact integer number of paise.")

    paise = int(scaled)
    if paise <= 0 or paise > MAX_AMOUNT_PAISE:
        raise ValueError(
            f"Rupee amount in paise must be between 1 and {MAX_AMOUNT_PAISE}."
        )
    return paise


def validate_positive_int(
    value: int,
    field_name: str,
    *,
    minimum: int = 1,
    maximum: int = MAX_QUANTITY,
) -> int:
    """Validate that `value` is a non-boolean int within `[minimum, maximum]`."""
    if isinstance(value, bool) or not isinstance(value, int):
        raise ValueError(f"{field_name} must be an integer.")
    if value < minimum or value > maximum:
        raise ValueError(f"{field_name} must be between {minimum} and {maximum}.")
    return value


def normalize_unit(raw_unit: str) -> str:
    """Normalize supported piecework unit aliases to a canonical unit string."""
    if not isinstance(raw_unit, str):
        raise ValueError("Unit must be a string.")
    key = raw_unit.strip().lower()
    if not key or key not in _UNIT_SYNONYMS:
        raise ValueError(f"Unsupported piecework unit: {raw_unit!r}")
    return _UNIT_SYNONYMS[key]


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
    if isinstance(paise, bool) or not isinstance(paise, int):
        raise ValueError("paise must be an integer.")
    sign = "-" if paise < 0 else ""
    rupees, rem_paise = divmod(abs(paise), 100)
    grouped = _group_indian_digits(str(rupees))
    frac = f".{rem_paise:02d}" if rem_paise else ""
    return f"{sign}₹{grouped}{frac}"
