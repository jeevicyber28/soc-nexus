import { beforeEach, describe, expect, it } from "vitest";
import { approveResponse, askAssistant, createIncident, createReport, getAlert, lookUpThreat, setIntegrationMode, updateIncidentStatus } from "./engine";

describe("SOC mock workflow", () => {
  beforeEach(() => {
    setIntegrationMode("mock", "Admin");
  });

  it("returns realistic alert context for the seeded investigation", () => {
    const detail = getAlert(1024);
    expect(detail.alert.host).toBe("WIN-CLIENT-01");
    expect(detail.technique?.id).toBe("T1059.001");
    expect(detail.connections.length).toBeGreaterThan(0);
  });

  it("marks the seeded suspicious indicator as malicious", () => {
    const result = lookUpThreat("185.220.101.17", "IP");
    expect(result.verdict).toBe("Malicious");
    expect(result.detections).toBeGreaterThan(0);
  });

  it("requires an approved response path and then creates a report", () => {
    const response = approveResponse("INC-2026-014", "Isolate endpoint");
    expect(response.incident.responseApproved).toBe(true);
    expect(response.incident.status).toBe("Contained");
    const report = createReport("INC-2026-014");
    expect(report.content.response).toContain("approved and simulated");
  });

  it("supports the full New to Resolved incident lifecycle", () => {
    const incident = createIncident(1018, "SOC Analyst");
    expect(incident.status).toBe("New");
    expect(updateIncidentStatus(incident.id, "Investigating").status).toBe("Investigating");
    expect(updateIncidentStatus(incident.id, "Contained").status).toBe("Contained");
    expect(updateIncidentStatus(incident.id, "Resolved").status).toBe("Resolved");
  });

  it("blocks SOC Analysts from changing integrations in the domain layer", () => {
    expect(() => setIntegrationMode("real", "SOC Analyst")).toThrow("Only an Admin");
  });

  it("assistant recommends rather than executing actions", () => {
    const answer = askAssistant("Investigate alert 1024");
    expect(answer.body).toContain("Recommendation");
    expect(answer.body).toContain("approval is required");
  });
});
