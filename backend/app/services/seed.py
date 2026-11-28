"""Synthetic demo workspace reset and canonical Lakshmi sample seeding service.

Only workspaces flagged ``is_demo == 1`` may be reset, and resets never execute
automatically on application startup. All deletes and optional canonical sample
inserts run atomically inside a single SQLite ``BEGIN IMMEDIATE`` transaction.
"""

from __future__ import annotations

import sqlite3
import uuid
from datetime import date
from pathlib import Path
from typing import Literal

from app.database import get_connection
from app.errors import ApiError
from app.schemas_ledger import DemoResetResponse
from app.services.clock import Clock, format_utc_iso, resolve_weekday_ist

_DEMO_CONTRACTOR_ALIAS = "Ramesh (Sample)"
_DEMO_CONTRACTOR_NOTE = "Synthetic sample contractor for illustrative demo passbook"
_DEMO_WORK_TYPE = "stitching"
_DEMO_UNIT = "pair"
_DEMO_ASSIGNED_QTY = 100
_DEMO_AGREED_RATE_PAISE = 1800
_DEMO_ORDER_VERSION = 5
_DEMO_ORDER_NOTE = "Synthetic Lakshmi sample footwear batch (illustrative demo data)"


def _new_id(prefix: str) -> str:
    """Generate a prefixed unique identifier."""
    return f"{prefix}_{uuid.uuid4().hex[:12]}"


def _seed_canonical_demo(
    conn: sqlite3.Connection,
    *,
    workspace_id: str,
    now_utc_iso: str,
    today_ist_date: date,
) -> str:
    """Insert the synthetic Lakshmi footwear batch and canonical events into an open transaction."""
    contractor_id = _new_id("ctr")
    order_id = _new_id("ord")
    bundle_id = _new_id("bnd")
    batch_tag = uuid.uuid4().hex[:6]

    delivery_due_date_ist = resolve_weekday_ist("Friday", today_ist_date).isoformat()
    occurred_date_ist = today_ist_date.isoformat()

    conn.execute(
        """
        INSERT INTO contractors (
          id,
          workspace_id,
          alias,
          contact_note,
          created_at_utc,
          deleted_at_utc
        ) VALUES (?, ?, ?, ?, ?, NULL)
        """,
        (
            contractor_id,
            workspace_id,
            _DEMO_CONTRACTOR_ALIAS,
            _DEMO_CONTRACTOR_NOTE,
            now_utc_iso,
        ),
    )

    conn.execute(
        """
        INSERT INTO work_orders (
          id,
          workspace_id,
          contractor_id,
          contractor_alias_snap,
          work_type,
          unit,
          assigned_qty,
          agreed_rate_paise,
          delivery_due_date_ist,
          payment_due_date_ist,
          status,
          is_demo_seed,
          version,
          created_at_utc,
          updated_at_utc
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            order_id,
            workspace_id,
            contractor_id,
            _DEMO_CONTRACTOR_ALIAS,
            _DEMO_WORK_TYPE,
            _DEMO_UNIT,
            _DEMO_ASSIGNED_QTY,
            _DEMO_AGREED_RATE_PAISE,
            delivery_due_date_ist,
            None,
            "active",
            1,
            _DEMO_ORDER_VERSION,
            now_utc_iso,
            now_utc_iso,
        ),
    )

    canonical_events = [
        (
            f"evt_{batch_tag}_01",
            None,
            "order_created",
            _DEMO_ASSIGNED_QTY,
            None,
            None,
            None,
            None,
            None,
            None,
            _DEMO_AGREED_RATE_PAISE,
            None,
            _DEMO_ORDER_NOTE,
        ),
        (
            f"evt_{batch_tag}_02",
            bundle_id,
            "progress_added",
            35,
            None,
            None,
            None,
            None,
            None,
            None,
            None,
            None,
            None,
        ),
        (
            f"evt_{batch_tag}_03",
            bundle_id,
            "expense_recorded",
            None,
            None,
            None,
            None,
            None,
            None,
            4000,
            None,
            None,
            "dhaga/thread",
        ),
        (
            f"evt_{batch_tag}_04",
            None,
            "progress_added",
            65,
            None,
            None,
            None,
            None,
            None,
            None,
            None,
            None,
            None,
        ),
        (
            f"evt_{batch_tag}_05",
            None,
            "delivery_classified",
            None,
            100,
            80,
            15,
            0,
            5,
            None,
            _DEMO_AGREED_RATE_PAISE,
            None,
            None,
        ),
        (
            f"evt_{batch_tag}_06",
            None,
            "payment_received",
            None,
            None,
            None,
            None,
            None,
            None,
            100000,
            None,
            "partial",
            None,
        ),
    ]

    for (
        event_id,
        ev_bundle_id,
        event_kind,
        quantity,
        delivered_qty,
        accepted_qty,
        rework_qty,
        rejected_qty,
        unaccounted_qty,
        amount_paise,
        unit_rate_paise,
        payment_kind,
        note,
    ) in canonical_events:
        conn.execute(
            """
            INSERT INTO work_events (
              id,
              workspace_id,
              order_id,
              bundle_id,
              event_kind,
              status,
              supersedes_event_id,
              superseded_by_event_id,
              quantity,
              delivered_qty,
              accepted_qty,
              rework_qty,
              rejected_qty,
              unaccounted_qty,
              amount_paise,
              unit_rate_paise,
              payment_kind,
              duration_minutes,
              source,
              note,
              raw_transcript,
              occurred_at_utc,
              occurred_date_ist,
              created_at_utc
            ) VALUES (
              ?, ?, ?, ?, ?, 'effective', NULL, NULL,
              ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL,
              'worker_reported', ?, NULL, ?, ?, ?
            )
            """,
            (
                event_id,
                workspace_id,
                order_id,
                ev_bundle_id,
                event_kind,
                quantity,
                delivered_qty,
                accepted_qty,
                rework_qty,
                rejected_qty,
                unaccounted_qty,
                amount_paise,
                unit_rate_paise,
                payment_kind,
                note,
                now_utc_iso,
                occurred_date_ist,
                now_utc_iso,
            ),
        )

    return order_id


def reset_demo_workspace(
    db_path: str | Path,
    workspace_id: str,
    seed_mode: Literal["empty", "canonical_demo"],
    clock: Clock,
) -> DemoResetResponse:
    """Reset a demo workspace to an empty or canonical synthetic Lakshmi sample state.

    Executes inside a single SQLite ``BEGIN IMMEDIATE`` transaction, raising
    ``ApiError(404, "NOT_FOUND")`` if the workspace does not exist and
    ``ApiError(403, "DEMO_WORKSPACE_ONLY")`` if ``workspaces.is_demo != 1``.
    """
    ws_id = workspace_id.strip() if isinstance(workspace_id, str) else ""
    if not ws_id:
        raise ApiError(
            status_code=422,
            code="VALIDATION_ERROR",
            message="workspace_id is required.",
            details={
                "field_errors": [
                    {
                        "field": "workspace_id",
                        "subcode": "REQUIRED",
                        "message": "workspace_id cannot be empty.",
                    }
                ]
            },
        )

    if seed_mode not in ("empty", "canonical_demo"):
        raise ApiError(
            status_code=422,
            code="VALIDATION_ERROR",
            message=f"Unsupported seed_mode: {seed_mode!r}.",
            details={
                "field_errors": [
                    {
                        "field": "seed_mode",
                        "subcode": "INVALID_CHOICE",
                        "message": "seed_mode must be 'empty' or 'canonical_demo'.",
                    }
                ]
            },
        )

    now_utc_iso = format_utc_iso(clock.now_utc())
    today_ist_date = clock.today_ist()

    conn = get_connection(db_path)
    try:
        conn.execute("BEGIN IMMEDIATE")
        ws_row = conn.execute(
            "SELECT id, is_demo, version FROM workspaces WHERE id = ?",
            (ws_id,),
        ).fetchone()
        if ws_row is None:
            raise ApiError(
                status_code=404,
                code="NOT_FOUND",
                message=f"Workspace '{ws_id}' was not found.",
                details={"resource": "workspace", "id": ws_id},
            )
        if int(ws_row["is_demo"]) != 1:
            raise ApiError(
                status_code=403,
                code="DEMO_WORKSPACE_ONLY",
                message="Demo reset is permitted only on synthetic demo workspaces.",
                details={"workspace_id": ws_id},
            )

        conn.execute("DELETE FROM idempotency_records WHERE workspace_id = ?", (ws_id,))
        conn.execute("DELETE FROM work_events WHERE workspace_id = ?", (ws_id,))
        conn.execute("DELETE FROM work_orders WHERE workspace_id = ?", (ws_id,))
        conn.execute("DELETE FROM contractors WHERE workspace_id = ?", (ws_id,))
        if seed_mode == "empty":
            conn.execute("DELETE FROM worker_profiles WHERE workspace_id = ?", (ws_id,))

        new_workspace_version = int(ws_row["version"]) + 1
        conn.execute(
            "UPDATE workspaces SET version = ?, updated_at_utc = ? WHERE id = ?",
            (new_workspace_version, now_utc_iso, ws_id),
        )

        seeded_order_id: str | None = None
        if seed_mode == "canonical_demo":
            seeded_order_id = _seed_canonical_demo(
                conn,
                workspace_id=ws_id,
                now_utc_iso=now_utc_iso,
                today_ist_date=today_ist_date,
            )

        conn.commit()
        return DemoResetResponse(
            workspace_id=ws_id,
            workspace_version=new_workspace_version,
            seed_mode=seed_mode,
            seeded_order_id=seeded_order_id,
        )
    except Exception:
        if conn.in_transaction:
            conn.rollback()
        raise
    finally:
        conn.close()
