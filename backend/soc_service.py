"""Pure-Python persistence and validation helpers for the SOC Nexus API."""

from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager
from datetime import datetime, timezone
import os
from pathlib import Path
import sqlite3

DEFAULT_DB_PATH = Path(__file__).with_name("soc_nexus.db")
MALICIOUS_INDICATORS = frozenset({"185.220.101.17", "4a7d1ed414474e4033ac29ccb8653d9b"})
ALLOWED_RESPONSE_ACTIONS = frozenset({
    "Isolate endpoint",
    "Block IP",
    "Block domain",
    "Terminate suspicious process",
    "Disable user",
})


def get_database_path(db_path: Path | str | None = None) -> Path:
    """Resolve the SQLite database path from an argument or SOC_NEXUS_DB env var."""
    if db_path is not None:
        return Path(db_path)
    configured = os.environ.get("SOC_NEXUS_DB", "").strip()
    return Path(configured) if configured else DEFAULT_DB_PATH


@contextmanager
def open_database(db_path: Path | str | None = None) -> Iterator[sqlite3.Connection]:
    """Open a SQLite connection, manage its transaction, and always close it."""
    connection = sqlite3.connect(get_database_path(db_path))
    connection.row_factory = sqlite3.Row
    try:
        with connection:
            yield connection
    finally:
        connection.close()


def _ensure_incidents_table(connection: sqlite3.Connection) -> None:
    connection.execute(
        """CREATE TABLE IF NOT EXISTS incidents (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, severity TEXT NOT NULL,
        status TEXT NOT NULL, response_action TEXT, approved_by TEXT,
        created_at TEXT NOT NULL
    )"""
    )


def ensure_schema(db_path: Path | str | None = None) -> None:
    """Create the incidents table if it does not already exist."""
    with open_database(db_path) as connection:
        _ensure_incidents_table(connection)


def normalize_non_empty(value: str, field_name: str) -> str:
    """Trim whitespace from a string field and reject blank values."""
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} must not be empty.")
    return cleaned


def evaluate_threat_indicator(indicator: str) -> dict:
    """Return mock threat intelligence details for a normalized indicator."""
    cleaned = normalize_non_empty(indicator, "indicator")
    malicious = cleaned in MALICIOUS_INDICATORS
    return {
        "indicator": cleaned,
        "verdict": "Malicious" if malicious else "Clean",
        "detections": 42 if malicious else 0,
        "confidence": 96 if malicious else 88,
        "mode": "mock fallback",
    }


def record_response_approval(
    incident_id: str,
    action: str,
    approved_by: str,
    db_path: Path | str | None = None,
) -> dict:
    """Validate and record a simulated incident response approval in SQLite."""
    cleaned_incident_id = normalize_non_empty(incident_id, "incident_id")
    cleaned_action = normalize_non_empty(action, "action")
    if cleaned_action not in ALLOWED_RESPONSE_ACTIONS:
        raise ValueError(f"Unsupported response action: {cleaned_action}")
    cleaned_approver = normalize_non_empty(approved_by, "approved_by")

    created_at = datetime.now(timezone.utc).isoformat()
    with open_database(db_path) as connection:
        _ensure_incidents_table(connection)
        connection.execute(
            """INSERT OR REPLACE INTO incidents
            (id, title, severity, status, response_action, approved_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (
                cleaned_incident_id,
                "Mock SOC incident",
                "High",
                "Contained",
                cleaned_action,
                cleaned_approver,
                created_at,
            ),
        )
    return {
        "ok": True,
        "message": f"{cleaned_action} approved by {cleaned_approver} and simulated. No external system was changed.",
    }


def list_incidents(db_path: Path | str | None = None, limit: int = 100) -> list[dict]:
    """Return recorded simulated incidents ordered newest first."""
    bounded_limit = max(1, min(int(limit), 500))
    with open_database(db_path) as connection:
        _ensure_incidents_table(connection)
        rows = connection.execute(
            """SELECT id, title, severity, status, response_action, approved_by, created_at
            FROM incidents ORDER BY created_at DESC LIMIT ?""",
            (bounded_limit,),
        ).fetchall()
    return [dict(row) for row in rows]
