"""Tests for pure-Python SOC Nexus backend helpers and syntax checks."""

import ast
from pathlib import Path
import sqlite3
import sys

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from soc_service import (  # noqa: E402
    DEFAULT_DB_PATH,
    ensure_schema,
    evaluate_threat_indicator,
    get_database_path,
    list_incidents,
    open_database,
    record_response_approval,
)


def test_get_database_path_supports_env_override(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.delenv("SOC_NEXUS_DB", raising=False)
    assert get_database_path() == DEFAULT_DB_PATH

    override = tmp_path / "custom_soc.db"
    monkeypatch.setenv("SOC_NEXUS_DB", f"  {override}  ")
    assert get_database_path() == override


def test_open_database_closes_connection_on_exit(tmp_path: Path) -> None:
    db_file = tmp_path / "lifecycle.db"
    ensure_schema(db_file)

    with open_database(db_file) as connection:
        row = connection.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'incidents'"
        ).fetchone()
        assert row is not None
        assert row["name"] == "incidents"

    # Closing the connection lets callers unlink the SQLite file immediately on Windows.
    db_file.unlink()
    assert not db_file.exists()


@pytest.mark.parametrize(
    ("raw_indicator", "expected_indicator", "expected_verdict", "expected_detections"),
    [
        (" 185.220.101.17 ", "185.220.101.17", "Malicious", 42),
        ("4a7d1ed414474e4033ac29ccb8653d9b", "4a7d1ed414474e4033ac29ccb8653d9b", "Malicious", 42),
        ("  8.8.8.8  ", "8.8.8.8", "Clean", 0),
    ],
)
def test_evaluate_threat_indicator(
    raw_indicator: str,
    expected_indicator: str,
    expected_verdict: str,
    expected_detections: int,
) -> None:
    result = evaluate_threat_indicator(raw_indicator)
    assert result["indicator"] == expected_indicator
    assert result["verdict"] == expected_verdict
    assert result["detections"] == expected_detections
    assert result["mode"] == "mock fallback"


def test_evaluate_threat_indicator_rejects_blank_input() -> None:
    with pytest.raises(ValueError, match="indicator must not be empty"):
        evaluate_threat_indicator("   ")


def test_record_response_approval_persists_and_validates(tmp_path: Path) -> None:
    db_file = tmp_path / "responses.db"
    result = record_response_approval(
        incident_id=" INC-2026-015 ",
        action="Isolate endpoint",
        approved_by=" Jeeviraj V ",
        db_path=db_file,
    )
    assert result == {
        "ok": True,
        "message": "Isolate endpoint approved by Jeeviraj V and simulated. No external system was changed.",
    }

    with sqlite3.connect(db_file) as conn:
        row = conn.execute(
            "SELECT id, status, response_action, approved_by FROM incidents WHERE id = ?",
            ("INC-2026-015",),
        ).fetchone()
    assert row == ("INC-2026-015", "Contained", "Isolate endpoint", "Jeeviraj V")

    with pytest.raises(ValueError, match="approved_by must not be empty"):
        record_response_approval("INC-2026-015", "Block IP", "   ", db_path=db_file)

    with pytest.raises(ValueError, match="Unsupported response action"):
        record_response_approval("INC-2026-015", "Reboot server", "Jeeviraj V", db_path=db_file)


def test_backend_python_modules_parse_cleanly() -> None:
    for filename in ("main.py", "soc_service.py"):
        source = (BACKEND_DIR / filename).read_text(encoding="utf-8")
        ast.parse(source, filename=filename)


def test_list_incidents_empty_ordering_and_limit_clamping(tmp_path: Path) -> None:
    db_file = tmp_path / "list.db"
    assert list_incidents(db_path=db_file) == []

    record_response_approval("INC-2026-001", "Block IP", "Analyst A", db_path=db_file)
    record_response_approval("INC-2026-002", "Isolate endpoint", "Analyst B", db_path=db_file)

    all_rows = list_incidents(db_path=db_file)
    assert [row["id"] for row in all_rows] == ["INC-2026-002", "INC-2026-001"]

    clamped = list_incidents(db_path=db_file, limit=0)
    assert len(clamped) == 1
    assert clamped[0]["id"] == "INC-2026-002"
