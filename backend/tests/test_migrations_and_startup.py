"""Smoke tests for automatic SQLite migrations and non-destructive restarts."""

from __future__ import annotations

import sqlite3
from collections.abc import Callable
from pathlib import Path

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.database import DEFAULT_WORKSPACE_ID, get_connection, initialize_database


def test_first_startup_initializes_schema_and_demo_workspace(
    db_path: Path,
    client: TestClient,
) -> None:
    """First boot applies migration v1 and seeds only `ws_demo_default` with 0 orders."""
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["schema_version"] == 3
    assert db_path.is_file()

    conn = get_connection(db_path)
    try:
        foreign_keys = conn.execute("PRAGMA foreign_keys").fetchone()[0]
        journal_mode = conn.execute("PRAGMA journal_mode").fetchone()[0]
        assert int(foreign_keys) == 1
        assert str(journal_mode).lower() == "wal"

        migrations = conn.execute(
            "SELECT version, name, applied_at_utc FROM schema_migrations ORDER BY version"
        ).fetchall()
        assert len(migrations) == 3
        assert migrations[0]["version"] == 1
        assert migrations[0]["name"] == "001_initial_schema.sql"
        assert migrations[1]["version"] == 2
        assert migrations[1]["name"] == "002_worker_profiles.sql"
        assert migrations[2]["version"] == 3
        assert migrations[2]["name"] == "003_phase6_followup_and_closure.sql"
        assert str(migrations[0]["applied_at_utc"]).endswith("Z")

        workspaces = conn.execute(
            "SELECT id, display_name, locale, is_demo, version FROM workspaces"
        ).fetchall()
        assert len(workspaces) == 1
        assert workspaces[0]["id"] == DEFAULT_WORKSPACE_ID
        assert workspaces[0]["locale"] == "hi-IN"
        assert workspaces[0]["is_demo"] == 1
        assert workspaces[0]["version"] == 1

        order_count = conn.execute("SELECT COUNT(*) AS cnt FROM work_orders").fetchone()["cnt"]
        event_count = conn.execute("SELECT COUNT(*) AS cnt FROM work_events").fetchone()["cnt"]
        assert order_count == 0
        assert event_count == 0
    finally:
        conn.close()


def test_restart_and_reinit_preserve_existing_orders_and_workspace(
    db_path: Path,
    app_factory: Callable[..., FastAPI],
) -> None:
    """Restarting `create_app` and re-running `initialize_database` never wipes saved rows."""
    first_app = app_factory()
    with TestClient(first_app) as first_client:
        assert first_client.get("/api/health").status_code == 200

    synthetic_order = {
        "id": "ord_synthetic_persist_01",
        "workspace_id": DEFAULT_WORKSPACE_ID,
        "contractor_alias_snap": "Synthetic Contractor",
        "work_type": "stitching",
        "unit": "pair",
        "assigned_qty": 100,
        "agreed_rate_paise": 1800,
        "delivery_due_date_ist": "2026-12-04",
        "payment_due_date_ist": None,
        "status": "active",
        "is_demo_seed": 0,
        "version": 1,
        "created_at_utc": "2026-11-28T08:00:00Z",
        "updated_at_utc": "2026-11-28T08:00:00Z",
    }

    conn = get_connection(db_path)
    try:
        conn.execute(
            """
            INSERT INTO work_orders (
              id,
              workspace_id,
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
            ) VALUES (
              :id,
              :workspace_id,
              :contractor_alias_snap,
              :work_type,
              :unit,
              :assigned_qty,
              :agreed_rate_paise,
              :delivery_due_date_ist,
              :payment_due_date_ist,
              :status,
              :is_demo_seed,
              :version,
              :created_at_utc,
              :updated_at_utc
            )
            """,
            synthetic_order,
        )
        conn.commit()
    finally:
        conn.close()

    schema_version = initialize_database(db_path)
    assert schema_version == 3

    restarted_app = app_factory()
    with TestClient(restarted_app) as restarted_client:
        health_resp = restarted_client.get("/api/health")
        assert health_resp.status_code == 200
        assert health_resp.json()["schema_version"] == 3

    verify_conn = sqlite3.connect(db_path)
    verify_conn.row_factory = sqlite3.Row
    try:
        migrations = verify_conn.execute(
            "SELECT version FROM schema_migrations ORDER BY version"
        ).fetchall()
        assert [row["version"] for row in migrations] == [1, 2, 3]

        workspaces = verify_conn.execute(
            "SELECT id, is_demo, version FROM workspaces"
        ).fetchall()
        assert len(workspaces) == 1
        assert workspaces[0]["id"] == DEFAULT_WORKSPACE_ID
        assert workspaces[0]["is_demo"] == 1

        orders = verify_conn.execute(
            """
            SELECT id, workspace_id, contractor_alias_snap, work_type, unit,
                   assigned_qty, agreed_rate_paise, status, version
            FROM work_orders
            """
        ).fetchall()
        assert len(orders) == 1
        row = orders[0]
        assert row["id"] == synthetic_order["id"]
        assert row["workspace_id"] == DEFAULT_WORKSPACE_ID
        assert row["contractor_alias_snap"] == "Synthetic Contractor"
        assert row["work_type"] == "stitching"
        assert row["unit"] == "pair"
        assert row["assigned_qty"] == 100
        assert row["agreed_rate_paise"] == 1800
        assert row["status"] == "active"
        assert row["version"] == 1
    finally:
        verify_conn.close()
