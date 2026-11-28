"""SQLite persistence service for local worker profiles, login, and preferences."""

from __future__ import annotations

import hashlib
import sqlite3
import uuid
from pathlib import Path

from app.database import DEFAULT_WORKSPACE_ID, get_connection
from app.errors import ApiError
from app.schemas_auth import (
    AuthLoginRequest,
    AuthPreferencesUpdateRequest,
    AuthRegisterRequest,
    AuthSessionResponse,
    WorkerProfileDTO,
)
from app.services.clock import Clock, format_utc_iso


def _hash_pin(pin: str | None) -> str | None:
    if pin is None:
        return None
    return hashlib.sha256(f"kaamgawah-local-pin:{pin}".encode("utf-8")).hexdigest()


def _row_to_dto(row: sqlite3.Row) -> WorkerProfileDTO:
    return WorkerProfileDTO(
        id=str(row["id"]),
        workspace_id=str(row["workspace_id"]),
        name=str(row["name"]),
        phone=str(row["phone"]) if row["phone"] is not None else None,
        has_pin=bool(row["pin_hash"]),
        preferred_locale=str(row["preferred_locale"]),
        default_work_type=(
            str(row["default_work_type"]) if row["default_work_type"] is not None else None
        ),
        default_unit=str(row["default_unit"]) if row["default_unit"] is not None else None,
        default_rate_paise=(
            int(row["default_rate_paise"]) if row["default_rate_paise"] is not None else None
        ),
        default_contractor=(
            str(row["default_contractor"]) if row["default_contractor"] is not None else None
        ),
        is_active=bool(int(row["is_active"])),
        created_at_utc=str(row["created_at_utc"]),
        updated_at_utc=str(row["updated_at_utc"]),
    )


def get_active_profile_with_conn(
    conn: sqlite3.Connection, workspace_id: str = DEFAULT_WORKSPACE_ID
) -> WorkerProfileDTO | None:
    """Return active worker profile within an already-open connection."""
    row = conn.execute(
        """
        SELECT *
        FROM worker_profiles
        WHERE workspace_id = ? AND is_active = 1
        ORDER BY updated_at_utc DESC
        LIMIT 1
        """,
        (workspace_id,),
    ).fetchone()
    return _row_to_dto(row) if row is not None else None


def _build_session_response(
    conn: sqlite3.Connection, workspace_id: str
) -> AuthSessionResponse:
    rows = conn.execute(
        """
        SELECT *
        FROM worker_profiles
        WHERE workspace_id = ?
        ORDER BY is_active DESC, updated_at_utc DESC
        """,
        (workspace_id,),
    ).fetchall()
    profiles = [_row_to_dto(r) for r in rows]
    active = next((p for p in profiles if p.is_active), None)
    return AuthSessionResponse(
        authenticated=active is not None,
        active_profile=active,
        saved_profiles=profiles,
    )


def _require_workspace(conn: sqlite3.Connection, workspace_id: str) -> None:
    row = conn.execute(
        "SELECT id FROM workspaces WHERE id = ?", (workspace_id,)
    ).fetchone()
    if row is None:
        raise ApiError(
            status_code=404,
            code="NOT_FOUND",
            message=f"Workspace '{workspace_id}' was not found.",
            details={"resource": "workspace", "id": workspace_id},
        )


def get_auth_session(
    db_path: str | Path, workspace_id: str = DEFAULT_WORKSPACE_ID
) -> AuthSessionResponse:
    """Read current active profile and saved profiles without mutation."""
    conn = get_connection(db_path)
    try:
        _require_workspace(conn, workspace_id)
        return _build_session_response(conn, workspace_id)
    finally:
        conn.close()


def register_worker_profile(
    db_path: str | Path, req: AuthRegisterRequest, clock: Clock
) -> AuthSessionResponse:
    """Register a simple local worker profile with optional saved preferences and sign in."""
    now_iso = format_utc_iso(clock.now_utc())
    conn = get_connection(db_path)
    try:
        conn.execute("BEGIN IMMEDIATE")
        _require_workspace(conn, req.workspace_id)

        if req.phone:
            existing_phone = conn.execute(
                "SELECT id FROM worker_profiles WHERE workspace_id = ? AND phone = ?",
                (req.workspace_id, req.phone),
            ).fetchone()
            if existing_phone is not None:
                raise ApiError(
                    status_code=409,
                    code="PROFILE_EXISTS",
                    message="This phone number is already registered. Please tap Sign In.",
                    details={"field": "phone"},
                )

        conn.execute(
            "UPDATE worker_profiles SET is_active = 0 WHERE workspace_id = ?",
            (req.workspace_id,),
        )

        profile_id = f"prof_{uuid.uuid4().hex[:12]}"
        conn.execute(
            """
            INSERT INTO worker_profiles (
              id, workspace_id, name, phone, pin_hash, preferred_locale,
              default_work_type, default_unit, default_rate_paise, default_contractor,
              is_active, created_at_utc, updated_at_utc
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
            """,
            (
                profile_id,
                req.workspace_id,
                req.name,
                req.phone,
                _hash_pin(req.pin),
                req.preferred_locale,
                req.default_work_type,
                req.default_unit,
                req.default_rate_paise,
                req.default_contractor,
                now_iso,
                now_iso,
            ),
        )
        conn.execute(
            "UPDATE workspaces SET locale = ?, updated_at_utc = ? WHERE id = ?",
            (req.preferred_locale, now_iso, req.workspace_id),
        )
        conn.commit()
        return _build_session_response(conn, req.workspace_id)
    except Exception:
        if conn.in_transaction:
            conn.rollback()
        raise
    finally:
        conn.close()


def login_worker_profile(
    db_path: str | Path, req: AuthLoginRequest, clock: Clock
) -> AuthSessionResponse:
    """Sign into a previously registered profile by profile_id, phone, or name (+ optional PIN)."""
    now_iso = format_utc_iso(clock.now_utc())
    conn = get_connection(db_path)
    try:
        conn.execute("BEGIN IMMEDIATE")
        _require_workspace(conn, req.workspace_id)

        target: sqlite3.Row | None = None
        if req.profile_id:
            target = conn.execute(
                "SELECT * FROM worker_profiles WHERE workspace_id = ? AND id = ?",
                (req.workspace_id, req.profile_id),
            ).fetchone()
        elif req.phone:
            target = conn.execute(
                "SELECT * FROM worker_profiles WHERE workspace_id = ? AND phone = ? LIMIT 1",
                (req.workspace_id, req.phone),
            ).fetchone()
        elif req.name:
            target = conn.execute(
                "SELECT * FROM worker_profiles WHERE workspace_id = ? AND LOWER(TRIM(name)) = LOWER(?) LIMIT 1",
                (req.workspace_id, req.name),
            ).fetchone()
        else:
            raise ApiError(
                status_code=422,
                code="VALIDATION_ERROR",
                message="Please enter your name or phone number to sign in.",
                details={"field": "name"},
            )

        if target is None:
            raise ApiError(
                status_code=404,
                code="PROFILE_NOT_FOUND",
                message="No account matched that name or phone yet. Tap New Account above to create one.",
                details={"field": "name"},
            )

        stored_hash = target["pin_hash"]
        if stored_hash:
            if not req.pin:
                raise ApiError(
                    status_code=401,
                    code="PIN_REQUIRED",
                    message="Please enter your PIN to sign in.",
                    details={"field": "pin", "has_pin": True},
                )
            if _hash_pin(req.pin) != stored_hash:
                raise ApiError(
                    status_code=401,
                    code="INVALID_PIN",
                    message="Incorrect PIN. Please try again.",
                    details={"field": "pin"},
                )

        conn.execute(
            "UPDATE worker_profiles SET is_active = 0 WHERE workspace_id = ?",
            (req.workspace_id,),
        )
        conn.execute(
            "UPDATE worker_profiles SET is_active = 1, updated_at_utc = ? WHERE id = ?",
            (now_iso, str(target["id"])),
        )
        conn.execute(
            "UPDATE workspaces SET locale = ?, updated_at_utc = ? WHERE id = ?",
            (str(target["preferred_locale"]), now_iso, req.workspace_id),
        )
        conn.commit()
        return _build_session_response(conn, req.workspace_id)
    except Exception:
        if conn.in_transaction:
            conn.rollback()
        raise
    finally:
        conn.close()


def update_active_preferences(
    db_path: str | Path, req: AuthPreferencesUpdateRequest, clock: Clock
) -> AuthSessionResponse:
    """Update the active worker's profile and saved default work preferences."""
    now_iso = format_utc_iso(clock.now_utc())
    conn = get_connection(db_path)
    try:
        conn.execute("BEGIN IMMEDIATE")
        _require_workspace(conn, req.workspace_id)
        active = get_active_profile_with_conn(conn, req.workspace_id)
        if active is None:
            raise ApiError(
                status_code=401,
                code="NOT_SIGNED_IN",
                message="Please sign in first to update preferences.",
                details={},
            )

        fields_set = req.model_fields_set
        next_name = req.name if "name" in fields_set and req.name is not None else active.name
        next_phone = req.phone if "phone" in fields_set else active.phone
        next_locale = (
            req.preferred_locale
            if "preferred_locale" in fields_set and req.preferred_locale is not None
            else active.preferred_locale
        )
        next_work_type = (
            req.default_work_type
            if "default_work_type" in fields_set
            else active.default_work_type
        )
        next_unit = (
            req.default_unit if "default_unit" in fields_set else active.default_unit
        )
        next_rate = (
            req.default_rate_paise
            if "default_rate_paise" in fields_set
            else active.default_rate_paise
        )
        next_contractor = (
            req.default_contractor
            if "default_contractor" in fields_set
            else active.default_contractor
        )

        conn.execute(
            """
            UPDATE worker_profiles
            SET name = ?, phone = ?, preferred_locale = ?,
                default_work_type = ?, default_unit = ?,
                default_rate_paise = ?, default_contractor = ?,
                updated_at_utc = ?
            WHERE id = ?
            """,
            (
                next_name,
                next_phone,
                next_locale,
                next_work_type,
                next_unit,
                next_rate,
                next_contractor,
                now_iso,
                active.id,
            ),
        )
        conn.execute(
            "UPDATE workspaces SET locale = ?, updated_at_utc = ? WHERE id = ?",
            (next_locale, now_iso, req.workspace_id),
        )
        conn.commit()
        return _build_session_response(conn, req.workspace_id)
    except Exception:
        if conn.in_transaction:
            conn.rollback()
        raise
    finally:
        conn.close()


def logout_worker_profile(
    db_path: str | Path, workspace_id: str = DEFAULT_WORKSPACE_ID, clock: Clock | None = None
) -> AuthSessionResponse:
    """Deactivate the currently signed-in worker profile while keeping records safe."""
    conn = get_connection(db_path)
    try:
        conn.execute("BEGIN IMMEDIATE")
        _require_workspace(conn, workspace_id)
        conn.execute(
            "UPDATE worker_profiles SET is_active = 0 WHERE workspace_id = ?",
            (workspace_id,),
        )
        conn.commit()
        return _build_session_response(conn, workspace_id)
    except Exception:
        if conn.in_transaction:
            conn.rollback()
        raise
    finally:
        conn.close()
