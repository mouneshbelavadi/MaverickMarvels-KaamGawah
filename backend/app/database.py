"""SQLite connection, non-destructive migration runner, and readiness checks."""

from __future__ import annotations

import os
import re
import sqlite3
from collections.abc import Iterator
from datetime import UTC, datetime
from pathlib import Path

DEFAULT_WORKSPACE_ID = "ws_demo_default"
DEFAULT_WORKSPACE_DISPLAY_NAME = "Demo Passbook"
DEFAULT_WORKSPACE_LOCALE = "hi-IN"

MIGRATIONS_DIR = Path(__file__).resolve().parent / "migrations"
_MIGRATION_FILE_RE = re.compile(r"^(\d+)_.+\.sql$")
_BUSY_TIMEOUT_MS = 5000


def _utc_now_iso() -> str:
    """Return current UTC timestamp in ISO-8601 format with Z suffix."""
    return datetime.now(UTC).isoformat(timespec="seconds").replace("+00:00", "Z")


def _discover_migrations(migrations_dir: Path) -> list[tuple[int, Path]]:
    """Return sorted (version, path) pairs for numbered *.sql migration files."""
    if not migrations_dir.is_dir():
        raise FileNotFoundError(f"Migrations directory not found: {migrations_dir}")

    discovered: list[tuple[int, Path]] = []
    seen_versions: set[int] = set()
    for path in sorted(migrations_dir.glob("*.sql"), key=lambda p: p.name):
        match = _MIGRATION_FILE_RE.match(path.name)
        if match is None:
            raise ValueError(
                f"Migration filename must start with '<version>_': {path.name}"
            )
        version = int(match.group(1))
        if version in seen_versions:
            raise ValueError(f"Duplicate migration version {version}: {path.name}")
        seen_versions.add(version)
        discovered.append((version, path))

    discovered.sort(key=lambda item: (item[0], item[1].name))
    return discovered


def _iter_sql_statements(sql_text: str) -> Iterator[str]:
    """Split a SQL script into executable statements without leaving transactions.

    Respects SQL comments, quoted literals/identifiers, and trigger BEGIN..END
    blocks so each statement can run via Connection.execute() inside an explicit
    BEGIN IMMEDIATE transaction instead of Connection.executescript().
    """
    buf: list[str] = []
    has_code_token = False
    state = "normal"
    idx = 0
    length = len(sql_text)

    while idx < length:
        ch = sql_text[idx]
        nxt = sql_text[idx + 1] if idx + 1 < length else ""

        if state == "normal":
            if ch == "-" and nxt == "-":
                buf.append("--")
                state = "line_comment"
                idx += 2
                continue
            if ch == "/" and nxt == "*":
                buf.append("/*")
                state = "block_comment"
                idx += 2
                continue
            if ch == "'":
                buf.append(ch)
                has_code_token = True
                state = "single_quote"
                idx += 1
                continue
            if ch == '"':
                buf.append(ch)
                has_code_token = True
                state = "double_quote"
                idx += 1
                continue
            if ch == "`":
                buf.append(ch)
                has_code_token = True
                state = "backtick"
                idx += 1
                continue
            if ch == "[":
                buf.append(ch)
                has_code_token = True
                state = "bracket"
                idx += 1
                continue

            buf.append(ch)
            if not ch.isspace():
                has_code_token = True
            if ch == ";":
                candidate = "".join(buf)
                if sqlite3.complete_statement(candidate):
                    if has_code_token:
                        yield candidate.strip()
                    buf.clear()
                    has_code_token = False
            idx += 1
        elif state == "line_comment":
            buf.append(ch)
            if ch == "\n":
                state = "normal"
            idx += 1
        elif state == "block_comment":
            buf.append(ch)
            if ch == "*" and nxt == "/":
                buf.append("/")
                state = "normal"
                idx += 2
                continue
            idx += 1
        elif state == "single_quote":
            buf.append(ch)
            if ch == "'":
                if nxt == "'":
                    buf.append("'")
                    idx += 2
                    continue
                state = "normal"
            idx += 1
        elif state == "double_quote":
            buf.append(ch)
            if ch == '"':
                if nxt == '"':
                    buf.append('"')
                    idx += 2
                    continue
                state = "normal"
            idx += 1
        elif state == "backtick":
            buf.append(ch)
            if ch == "`":
                if nxt == "`":
                    buf.append("`")
                    idx += 2
                    continue
                state = "normal"
            idx += 1
        elif state == "bracket":
            buf.append(ch)
            if ch == "]":
                state = "normal"
            idx += 1

    if has_code_token and buf:
        yield "".join(buf).strip()


def get_connection(db_path: str | Path) -> sqlite3.Connection:
    """Open a configured SQLite connection, ensuring its parent directory exists."""
    db_str = str(db_path)
    if db_str != ":memory:":
        Path(db_path).parent.mkdir(parents=True, exist_ok=True)

    conn = sqlite3.connect(
        db_str,
        timeout=_BUSY_TIMEOUT_MS / 1000.0,
        check_same_thread=False,
    )
    conn.row_factory = sqlite3.Row
    try:
        # Set busy_timeout first so concurrent WAL negotiation waits rather than failing fast.
        conn.execute(f"PRAGMA busy_timeout = {_BUSY_TIMEOUT_MS}")
        conn.execute("PRAGMA foreign_keys = ON")
        conn.execute("PRAGMA journal_mode = WAL")
    except Exception:
        conn.close()
        raise
    return conn


def initialize_database(db_path: str | Path) -> int:
    """Apply unapplied forward-only migrations and seed default demo workspace if empty.

    Never drops tables or wipes existing rows. Returns the highest applied schema version.
    """
    migrations = _discover_migrations(MIGRATIONS_DIR)
    conn = get_connection(db_path)
    try:
        conn.execute("BEGIN IMMEDIATE")
        try:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS schema_migrations (
                  version         INTEGER PRIMARY KEY,
                  name            TEXT NOT NULL,
                  applied_at_utc  TEXT NOT NULL
                )
                """
            )
            conn.commit()
        except Exception:
            if conn.in_transaction:
                conn.rollback()
            raise

        for version, migration_path in migrations:
            sql_text = migration_path.read_text(encoding="utf-8")
            conn.execute("BEGIN IMMEDIATE")
            try:
                already_applied = conn.execute(
                    "SELECT 1 FROM schema_migrations WHERE version = ?",
                    (version,),
                ).fetchone()
                if already_applied is not None:
                    conn.rollback()
                    continue

                for statement in _iter_sql_statements(sql_text):
                    conn.execute(statement)

                conn.execute(
                    """
                    INSERT INTO schema_migrations (version, name, applied_at_utc)
                    VALUES (?, ?, ?)
                    """,
                    (version, migration_path.name, _utc_now_iso()),
                )
                conn.commit()
            except Exception:
                if conn.in_transaction:
                    conn.rollback()
                raise

        conn.execute("BEGIN IMMEDIATE")
        try:
            workspace_count_row = conn.execute(
                "SELECT COUNT(*) AS cnt FROM workspaces"
            ).fetchone()
            workspace_count = int(workspace_count_row["cnt"]) if workspace_count_row else 0
            if workspace_count == 0:
                now_utc = _utc_now_iso()
                conn.execute(
                    """
                    INSERT INTO workspaces (
                      id,
                      display_name,
                      locale,
                      is_demo,
                      version,
                      created_at_utc,
                      updated_at_utc
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        DEFAULT_WORKSPACE_ID,
                        DEFAULT_WORKSPACE_DISPLAY_NAME,
                        DEFAULT_WORKSPACE_LOCALE,
                        1,
                        1,
                        now_utc,
                        now_utc,
                    ),
                )
            version_row = conn.execute(
                "SELECT COALESCE(MAX(version), 0) AS max_version FROM schema_migrations"
            ).fetchone()
            conn.commit()
            return int(version_row["max_version"]) if version_row else 0
        except Exception:
            if conn.in_transaction:
                conn.rollback()
            raise
    finally:
        conn.close()


def check_database_readiness(db_path: str | Path) -> int:
    """Verify SQLite read and write readiness without modifying persisted user tables.

    Returns the latest applied schema version from schema_migrations, or raises on failure.
    """
    if str(db_path) != ":memory:":
        path = Path(db_path)
        if not path.is_file():
            raise FileNotFoundError(f"SQLite database file not found: {path}")
        if not os.access(path, os.R_OK | os.W_OK):
            raise PermissionError(f"SQLite database file is not readable/writable: {path}")
        if not os.access(path.parent, os.W_OK):
            raise PermissionError(
                f"SQLite database directory is not writable for WAL files: {path.parent}"
            )

    conn = get_connection(db_path)
    try:
        row = conn.execute(
            "SELECT MAX(version) AS max_version FROM schema_migrations"
        ).fetchone()
        max_version = row["max_version"] if row is not None else None
        if max_version is None:
            raise RuntimeError("Database schema is not initialized (schema_migrations is empty)")

        conn.execute("CREATE TEMP TABLE _health_probe(ok INTEGER)")
        conn.execute("INSERT INTO _health_probe(ok) VALUES (1)")
        probe_row = conn.execute("SELECT ok FROM _health_probe").fetchone()
        conn.execute("DROP TABLE _health_probe")
        if conn.in_transaction:
            conn.commit()
        if probe_row is None or int(probe_row["ok"]) != 1:
            raise RuntimeError("SQLite temp table health probe returned unexpected result")

        return int(max_version)
    except Exception:
        if conn.in_transaction:
            conn.rollback()
        raise
    finally:
        conn.close()
