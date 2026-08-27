"""Optional, student-friendly FastAPI + SQLite learning companion for SOC Nexus.

The managed dashboard uses its integrated TypeScript service at runtime. Run this
file locally when you want to study a small FastAPI/SQLite implementation of the
same mock-first SOC API contract.
"""

from datetime import datetime, timezone
import sqlite3
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI(title="SOC Nexus Learning API", version="0.1.0")
DATABASE_PATH = Path(__file__).with_name("soc_nexus.db")

ALERTS = [
    {"id": 1024, "timestamp": "2026-08-27T08:42:00Z", "severity": "High", "source": "Wazuh", "host": "WIN-CLIENT-01", "source_ip": "185.220.101.17", "destination_ip": "10.24.8.31", "status": "Open", "description": "Suspicious PowerShell activity detected with an encoded command.", "technique_id": "T1059.001"},
    {"id": 1023, "timestamp": "2026-08-27T08:35:00Z", "severity": "Critical", "source": "Zeek", "host": "WIN-CLIENT-01", "source_ip": "10.24.8.31", "destination_ip": "185.220.101.17", "status": "Open", "description": "Encrypted outbound session matched a suspicious indicator.", "technique_id": "T1071.001"},
]

class ResponseApproval(BaseModel):
    incident_id: str
    action: Literal["Isolate endpoint", "Block IP", "Block domain", "Terminate suspicious process", "Disable user"]
    approved_by: str

def database() -> sqlite3.Connection:
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection

def initialize_database() -> None:
    with database() as connection:
        connection.execute("""CREATE TABLE IF NOT EXISTS incidents (
            id TEXT PRIMARY KEY, title TEXT NOT NULL, severity TEXT NOT NULL,
            status TEXT NOT NULL, response_action TEXT, approved_by TEXT,
            created_at TEXT NOT NULL
        )""")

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
    malicious = indicator in {"185.220.101.17", "4a7d1ed414474e4033ac29ccb8653d9b"}
    return {"indicator": indicator, "verdict": "Malicious" if malicious else "Clean", "detections": 42 if malicious else 0, "confidence": 96 if malicious else 88, "mode": "mock fallback"}

@app.post("/responses/approve")
def approve_response(approval: ResponseApproval) -> dict:
    created_at = datetime.now(timezone.utc).isoformat()
    with database() as connection:
        connection.execute("""INSERT OR REPLACE INTO incidents
            (id, title, severity, status, response_action, approved_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)""", (approval.incident_id, "Mock SOC incident", "High", "Contained", approval.action, approval.approved_by, created_at))
    return {"ok": True, "message": f"{approval.action} approved by {approval.approved_by} and simulated. No external system was changed."}
