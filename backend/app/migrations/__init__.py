"""Forward-only SQLite schema migration package for KaamGawah — Bolti Passbook."""

from pathlib import Path

MIGRATIONS_DIR: Path = Path(__file__).resolve().parent

__all__ = ["MIGRATIONS_DIR"]
