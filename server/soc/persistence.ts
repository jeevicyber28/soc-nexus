import { integrationSettings, investigations, reports, responseActions } from "../../drizzle/schema";
import { getDb } from "../db";
import type { InvestigationResult } from "./connectors";

/** Records a compact snapshot when the managed database is available.
 * The SOC demo still works in mock mode if the database is temporarily unavailable.
 */
export async function recordInvestigation(result: InvestigationResult) {
  const db = await getDb();
  if (!db) return;
  await db.insert(investigations).values({
    alertExternalId: result.alert.id,
    summary: result.summary,
    recommendation: result.recommendation,
    evidence: JSON.stringify(result.steps),
  });
}

export async function recordResponse(incidentId: string, action: string, simulatedResult: string) {
  const db = await getDb();
  if (!db) return;
  await db.insert(responseActions).values({
    incidentExternalId: incidentId,
    action,
    approved: true,
    simulatedResult,
  });
}

export async function recordReport(report: { id: string; incidentId: string; content: unknown }) {
  const db = await getDb();
  if (!db) return;
  await db.insert(reports).values({
    externalId: report.id,
    incidentExternalId: report.incidentId,
    content: JSON.stringify(report.content),
  });
}

export async function recordIntegrationMode(mode: "mock" | "real") {
  const db = await getDb();
  if (!db) return;
  await db.insert(integrationSettings).values({ connector: "workspace", mode, enabled: true });
}
