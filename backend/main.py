"""Optional, student-friendly FastAPI + SQLite learning companion for SOC Nexus.

The managed dashboard uses its integrated TypeScript service at runtime. Run this
file locally when you want to study a small FastAPI/SQLite implementation of the
same mock-first SOC API contract.
"""

from typing import Literal

from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel

try:
    from .soc_service import (
        ensure_schema,
        evaluate_threat_indicator,
        get_database_path,
        list_incidents,
        open_database,
        record_response_approval,
    )
except ImportError:
    from soc_service import (
        ensure_schema,
        evaluate_threat_indicator,
        get_database_path,
        list_incidents,
        open_database,
        record_response_approval,
    )

app = FastAPI(title="SOC Nexus Learning API", version="0.1.0")
DATABASE_PATH = get_database_path()

ALERTS = [
    {"id": 1024, "timestamp": "2026-08-27T08:42:00Z", "severity": "High", "source": "Wazuh", "host": "WIN-CLIENT-01", "source_ip": "185.220.101.17", "destination_ip": "10.24.8.31", "status": "Open", "description": "Suspicious PowerShell activity detected with an encoded command.", "technique_id": "T1059.001"},
    {"id": 1023, "timestamp": "2026-08-27T08:35:00Z", "severity": "Critical", "source": "Zeek", "host": "WIN-CLIENT-01", "source_ip": "10.24.8.31", "destination_ip": "185.220.101.17", "status": "Open", "description": "Encrypted outbound session matched a suspicious indicator.", "technique_id": "T1071.001"},
]

class ResponseApproval(BaseModel):
    incident_id: str
    action: Literal["Isolate endpoint", "Block IP", "Block domain", "Terminate suspicious process", "Disable user"]
    approved_by: str

def database():
    return open_database(DATABASE_PATH)


def initialize_database() -> None:
    ensure_schema(DATABASE_PATH)

@app.on_event("startup")
def on_startup() -> None:
    initialize_database()

@app.get("/health")
def health() -> dict:
    return {"ok": True, "mode": "mock", "database": "sqlite"}

@app.get("/alerts")
def list_alerts() -> list[dict]:
    return ALERTS

@app.get("/alerts/{alert_id}")
def alert_detail(alert_id: int) -> dict:
    alert = next((item for item in ALERTS if item["id"] == alert_id), None)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return {
        "alert": alert,
        "endpoint": {"hostname": alert["host"], "ip": "10.24.8.31", "operating_system": "Windows 11 Enterprise", "status": "Online"},
        "mitre": {"id": alert["technique_id"], "name": "PowerShell" if alert["technique_id"] == "T1059.001" else "Web Protocols"},
        "mode": "mock fallback",
    }

@app.get("/threat/{indicator}")
def threat_lookup(indicator: str) -> dict:
    try:
        return evaluate_threat_indicator(indicator)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/incidents")
def get_incidents(limit: int = Query(default=100, ge=1, le=500)) -> list[dict]:
    return list_incidents(db_path=DATABASE_PATH, limit=limit)


@app.post("/responses/approve")
def approve_response(approval: ResponseApproval) -> dict:
    try:
        return record_response_approval(
            approval.incident_id,
            approval.action,
            approval.approved_by,
            db_path=DATABASE_PATH,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
