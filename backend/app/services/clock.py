"""UTC storage and Asia/Kolkata (IST) calendar clock utilities for KaamGawah."""

from __future__ import annotations

import re
from datetime import UTC, date, datetime, timedelta
from typing import Protocol, runtime_checkable
from zoneinfo import ZoneInfo

IST_ZONE = ZoneInfo("Asia/Kolkata")

_ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

_WEEKDAY_ALIASES: dict[str, int] = {
    "monday": 0,
    "mon": 0,
    "somwar": 0,
    "somvaar": 0,
    "tuesday": 1,
    "tue": 1,
    "tues": 1,
    "mangalwar": 1,
    "mangalvaar": 1,
    "wednesday": 2,
    "wed": 2,
    "budhwar": 2,
    "budhvaar": 2,
    "thursday": 3,
    "thu": 3,
    "thur": 3,
    "thurs": 3,
    "guruwar": 3,
    "guruvaar": 3,
    "brihaspatiwar": 3,
    "virwar": 3,
    "friday": 4,
    "fri": 4,
    "shukrawar": 4,
    "shukravaar": 4,
    "saturday": 5,
    "sat": 5,
    "shaniwar": 5,
    "shanivaar": 5,
    "sunday": 6,
    "sun": 6,
    "ravivar": 6,
    "ravivaar": 6,
    "itwar": 6,
    "itvaar": 6,
}


def _normalize_utc(dt: datetime) -> datetime:
    """Return a timezone-aware UTC datetime (treating naive datetimes as UTC)."""
    if not isinstance(dt, datetime):
        raise TypeError("Expected a datetime instance.")
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC)


@runtime_checkable
class Clock(Protocol):
    """Injectable clock interface returning UTC timestamps and IST calendar dates."""

    def now_utc(self) -> datetime:
        """Return the current timestamp in UTC."""

    def today_ist(self) -> date:
        """Return the current calendar date in Asia/Kolkata (IST)."""


class SystemClock:
    """Production clock reading real system UTC time."""

    def now_utc(self) -> datetime:
        """Return the current system UTC timestamp."""
        return datetime.now(UTC)

    def today_ist(self) -> date:
        """Return today's calendar date in Asia/Kolkata (IST)."""
        return utc_to_ist_date(self.now_utc())


class FixedClock:
    """Deterministic clock for tests and labeled demos."""

    def __init__(self, now_utc: datetime) -> None:
        self._now_utc = _normalize_utc(now_utc)

    def now_utc(self) -> datetime:
        """Return the fixed UTC timestamp."""
        return self._now_utc

    def today_ist(self) -> date:
        """Return the fixed calendar date in Asia/Kolkata (IST)."""
        return utc_to_ist_date(self._now_utc)

    def __repr__(self) -> str:
        return f"FixedClock(now_utc={self._now_utc!r})"

    def __eq__(self, other: object) -> bool:
        if not isinstance(other, FixedClock):
            return NotImplemented
        return self._now_utc == other._now_utc


def format_utc_iso(dt: datetime) -> str:
    """Format a datetime as ISO-8601 UTC string with trailing `Z`."""
    return _normalize_utc(dt).strftime("%Y-%m-%dT%H:%M:%SZ")


def parse_utc_iso(raw: str) -> datetime:
    """Parse an ISO-8601 UTC/offset timestamp string into a UTC-aware datetime."""
    if not isinstance(raw, str):
        raise ValueError("UTC ISO timestamp must be a string.")
    cleaned = raw.strip()
    if not cleaned or ("T" not in cleaned and "t" not in cleaned and " " not in cleaned):
        raise ValueError(f"Invalid UTC ISO timestamp: {raw!r}")
    try:
        parsed = datetime.fromisoformat(cleaned)
    except ValueError as exc:
        raise ValueError(f"Invalid UTC ISO timestamp: {raw!r}") from exc
    if parsed.tzinfo is None:
        raise ValueError(f"UTC ISO timestamp must include timezone offset or 'Z': {raw!r}")
    return parsed.astimezone(UTC)


def utc_to_ist_date(dt: datetime) -> date:
    """Convert a UTC (or timezone-aware) datetime to its Asia/Kolkata calendar date."""
    return _normalize_utc(dt).astimezone(IST_ZONE).date()


def parse_iso_date(raw: str) -> date:
    """Strictly parse a `YYYY-MM-DD` calendar date string, raising ValueError otherwise."""
    if not isinstance(raw, str) or not _ISO_DATE_RE.fullmatch(raw):
        raise ValueError(f"Invalid ISO calendar date (expected YYYY-MM-DD): {raw!r}")
    return date.fromisoformat(raw)


def resolve_weekday_ist(weekday_name: str, base_date: date) -> date:
    """Resolve a weekday name to the upcoming matching date `>= base_date`."""
    if not isinstance(base_date, date) or isinstance(base_date, datetime):
        raise TypeError("base_date must be a datetime.date instance.")
    if not isinstance(weekday_name, str):
        raise ValueError("Weekday name must be a string.")
    key = weekday_name.strip().lower()
    if key not in _WEEKDAY_ALIASES:
        raise ValueError(f"Unknown weekday name: {weekday_name!r}")
    target_weekday = _WEEKDAY_ALIASES[key]
    delta_days = (target_weekday - base_date.weekday()) % 7
    return base_date + timedelta(days=delta_days)


def resolve_period_window(
    period: str,
    today_ist: date,
    from_date_ist: date | None = None,
    to_date_ist: date | None = None,
) -> tuple[date | None, date | None]:
    """Resolve a summary period into an inclusive `(from_date_ist, to_date_ist)` window."""
    if not isinstance(today_ist, date) or isinstance(today_ist, datetime):
        raise TypeError("today_ist must be a datetime.date instance.")
    if not isinstance(period, str):
        raise ValueError("Period must be a string.")

    normalized = period.strip().lower()
    if normalized == "all":
        return (None, None)
    if normalized == "today":
        return (today_ist, today_ist)
    if normalized == "this_month":
        return (today_ist.replace(day=1), today_ist)
    if normalized == "custom":
        if from_date_ist is None or to_date_ist is None:
            raise ValueError("Custom period requires both from_date_ist and to_date_ist.")
        if from_date_ist > to_date_ist:
            raise ValueError("from_date_ist must be on or before to_date_ist.")
        return (from_date_ist, to_date_ist)
    raise ValueError(f"Unsupported period: {period!r}")
