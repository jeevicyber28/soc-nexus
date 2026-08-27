# SOC Nexus

SOC Nexus is a **student-friendly Security Operations Center (SOC) investigation workspace**. It combines realistic mock alert data with an MCP-style connector layer so that a learner can follow one complete workflow: review an alert, enrich the evidence, map an ATT&CK technique, create an incident, approve a simulated response, and generate a professional report.

The default environment is **mock-first**. It works with no external API key, does not contact any security platform, and does not modify an endpoint, network device, domain, IP block list, or user account.

## What is included

| Area | Included capability |
| --- | --- |
| SOC dashboard | Concise metrics, recent alerts, incident activity, severity, trend, source, and ATT&CK charts. |
| Alert workflow | Filters, alert detail, host/process/network evidence, linked timeline, and an investigation action. |
| MCP-style enrichment | Wazuh, VirusTotal, Velociraptor, Zeek, and MITRE connector modules with deterministic mock-first results. |
| Investigation | A six-step evidence sequence that correlates SIEM, endpoint, reputation, network, and ATT&CK context. |
| Incident management | New, Investigating, Contained, and Resolved lifecycle; analyst assignment; related alerts and hosts. |
| SOC assistant | Guided questions for an alert, IP, endpoint, MITRE technique, or incident. It only recommends actions. |
| Response safety | A response is never automatic. An analyst must click **Approve response** before the simulation runs. |
| Reporting | Generates a structured incident report from the completed enrichment evidence and response result. |

## Workspace workflow

```mermaid
flowchart LR
  A[Detect: Wazuh / Zeek / Velociraptor] --> B[Investigate alert]
  B --> C[Enrich via MCP-style tools]
  C --> D[Correlate evidence + MITRE]
  D --> E[Recommend response]
  E --> F{Analyst approval}
  F -->|Approved| G[Simulate response]
  F -->|Not approved| H[Continue investigation]
  G --> I[Generate incident report]
```

The seeded scenario centers on **WIN-CLIENT-01**. An encoded PowerShell command, a suspicious temporary-directory process, malicious mock IP/hash reputation, and a related TLS connection are correlated with **T1059.001 – PowerShell**. The recommended response is to isolate the endpoint, but the application only simulates this after explicit approval.

## Architecture

```mermaid
flowchart TB
  UI[React + Vite + Tailwind workspace] --> API[Managed TypeScript service / tRPC procedures]
  API --> DOMAIN[SOC workflow domain layer]
  DOMAIN --> MCP[MCP-style tool facade]
  MCP --> W[Wazuh connector]
  MCP --> V[VirusTotal connector]
  MCP --> R[Velociraptor connector]
  MCP --> Z[Zeek connector]
  MCP --> M[MITRE connector]
  API --> DB[(Managed development database)]
  FAST[FastAPI + SQLite learning companion] -. local study .-> SQLITE[(SQLite)]
```

The managed runtime is organized around a single TypeScript service, which keeps the deployed React workspace and its server procedures in one production process. The project also includes `backend/main.py`, a compact **FastAPI + SQLite learning companion** that mirrors the core mock alert, reputation lookup, and approval-gated response patterns for learners who specifically want to study those technologies locally.

## Project structure

```text
client/src/pages/SOCWorkspace.tsx     Connected SOC dashboard and workflow interface
client/src/index.css                  Blueprint-style visual system
server/soc/engine.ts                  Investigation, incident, response, report, and assistant rules
server/soc/connectors/                One module per mock-first integration
server/soc/persistence.ts             Snapshot persistence for investigations, responses, reports, settings
server/routers.ts                     Typed backend procedures consumed by the UI
shared/soc.ts                         Shared scenario data and SOC domain contracts
drizzle/schema.ts                     Managed database schema
backend/main.py                       Optional FastAPI + SQLite learning companion
```

## Run the SOC workspace

Use the development server provided with this project. The workspace opens with a student-friendly sign-in screen. You may select a local demonstration role, or sign in through the secure flow if you need to test the authenticated role path.

```bash
pnpm dev
```

For an evaluation preview without changing the normal login flow, append `?demo=admin` or `?demo=analyst` to a workspace URL. These preview values exist only to make reviewing the mock interface convenient; real integration settings require a securely authenticated Admin account.

## Run the optional FastAPI + SQLite companion locally

The companion is intentionally small and independent from the managed dashboard. It uses a local SQLite file, seeds two alerts in source code, and exposes mock-only endpoints.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

After it starts, use `/docs` for the generated FastAPI documentation. Helpful endpoints include `GET /alerts`, `GET /alerts/1024`, `GET /threat/185.220.101.17`, and `POST /responses/approve`.

## Integration configuration

Integration mode defaults to **Mock**. This makes every page, chart, lookup, test, workflow, and report usable before a learner has access to vendor accounts. Connector modules only check for server-side configuration; their mock data remains the safe default for this student project.

| Variable | Purpose |
| --- | --- |
| `WAZUH_URL`, `WAZUH_USERNAME`, `WAZUH_PASSWORD` | Wazuh connection placeholders. |
| `VIRUSTOTAL_API_KEY` | VirusTotal connection placeholder. |
| `ZEEK_URL` | Zeek connection placeholder. |
| `VELOCIRAPTOR_URL` | Velociraptor connection placeholder. |
| `MITRE_API_URL` | MITRE data source placeholder. |
| `AI_API_KEY` | Optional future AI-provider placeholder. The present assistant is deterministic and mock-only. |

Do not put integration keys in frontend code. When expanding this project, configure all values as server-side secrets and implement a reviewed vendor client inside the relevant connector module. Keep the mock fallback so the workspace remains demonstrable in a lab or classroom environment.

## Testing

```bash
pnpm test      # Unit tests for mock evidence, reputation, response approval, report generation, and role rules
pnpm check     # TypeScript check
pnpm build     # Production build check
```

The test suite validates the high-risk safety rule: the investigation assistant only recommends an action, while response simulation is possible only through the explicit approval path.
