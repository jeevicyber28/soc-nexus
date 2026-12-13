import {
  mockAlerts,
  mockConnections,
  mockEndpoints,
  mockIncidents,
  mockTechniques,
  mockTools,
  type Alert,
  type AlertStatus,
  type Incident,
  type IncidentStatus,
  type IntegrationMode,
  type Severity,
} from "@shared/soc";
import { checkIndicator, getConnectorStatus, runInvestigation, testMcpTool, type ThreatLookup } from "./connectors";

let alerts = structuredClone(mockAlerts);
let incidents = structuredClone(mockIncidents);
let integrationMode: IntegrationMode = "mock";

export type AlertFilters = {
  severity?: Severity | "All";
  source?: string | "All";
  status?: AlertStatus | "All";
  search?: string;
};

export function getDashboard() {
  const severityCounts = (['Critical', 'High', 'Medium', 'Low'] as Severity[]).map((severity) => ({
    severity,
    value: alerts.filter((alert) => alert.severity === severity).length,
  }));
  const sourceCounts = ["Wazuh", "Zeek", "Velociraptor"].map((source) => ({
    source,
    value: alerts.filter((alert) => alert.source === source).length,
  }));
  const techniqueCounts = mockTechniques.slice(0, 4).map((technique) => ({
    label: technique.id,
    name: technique.name,
    value: alerts.filter((alert) => alert.techniqueId === technique.id).length || 1,
  }));
  return {
    metrics: {
      totalAlerts: alerts.length,
      critical: alerts.filter((alert) => alert.severity === "Critical").length,
      high: alerts.filter((alert) => alert.severity === "High").length,
      activeIncidents: incidents.filter((incident) => incident.status !== "Resolved").length,
      investigations: alerts.filter((alert) => alert.status === "Investigating").length + 1,
      endpointsAtRisk: mockEndpoints.filter((endpoint) => endpoint.risk === "High" || endpoint.risk === "Critical").length,
    },
    severityCounts,
    sourceCounts,
    techniqueCounts,
    alertTrend: [
      { time: "03:00", alerts: 1 }, { time: "04:00", alerts: 2 }, { time: "05:00", alerts: 1 },
      { time: "06:00", alerts: 3 }, { time: "07:00", alerts: 2 }, { time: "08:00", alerts: 5 },
    ],
    recentAlerts: alerts.slice(0, 5),
    recentIncidents: incidents.slice(0, 3),
    connectorStatus: getConnectorStatus(integrationMode),
  };
}

export function listAlerts(filters: AlertFilters = {}) {
  return alerts.filter((alert) => {
    const matchingSeverity = !filters.severity || filters.severity === "All" || alert.severity === filters.severity;
    const matchingSource = !filters.source || filters.source === "All" || alert.source === filters.source;
    const matchingStatus = !filters.status || filters.status === "All" || alert.status === filters.status;
    const haystack = `${alert.id} ${alert.description} ${alert.host} ${alert.sourceIp} ${alert.destinationIp}`.toLowerCase();
    const matchingSearch = !filters.search || haystack.includes(filters.search.toLowerCase());
    return matchingSeverity && matchingSource && matchingStatus && matchingSearch;
  });
}

export function getAlert(alertId: number) {
  const alert = alerts.find((item) => item.id === alertId);
  if (!alert) throw new Error(`Alert ${alertId} was not found.`);
  const endpoint = mockEndpoints.find((item) => item.hostname === alert.host);
  return {
    alert,
    endpoint,
    relatedAlerts: alerts.filter((item) => item.host === alert.host && item.id !== alert.id),
    connections: mockConnections.filter((connection) => connection.host === alert.host),
    technique: mockTechniques.find((technique) => technique.id === alert.techniqueId),
    timeline: endpoint?.events ?? [],
  };
}

export function investigate(alertId: number) {
  const result = runInvestigation(alertId);
  alerts = alerts.map((alert) => alert.id === alertId ? { ...alert, status: "Investigating" } : alert);
  return result;
}

export function lookUpThreat(value: string, kind: "IP" | "Domain" | "Hash"): ThreatLookup {
  if (!value.trim()) throw new Error("Provide an indicator before checking reputation.");
  return checkIndicator(value, kind);
}

export function getEndpoints(hostname?: string) {
  return hostname ? mockEndpoints.filter((endpoint) => endpoint.hostname === hostname) : mockEndpoints;
}

export function getNetwork(filters?: { host?: string; risk?: Severity | "All" }) {
  return mockConnections.filter((connection) =>
    (!filters?.host || connection.host === filters.host) &&
    (!filters?.risk || filters.risk === "All" || connection.risk === filters.risk),
  );
}

export function getTechniques() {
  return mockTechniques.map((technique) => ({
    ...technique,
    relatedAlerts: alerts.filter((alert) => alert.techniqueId === technique.id).map((alert) => alert.id),
  }));
}

export function getIncidents() {
  return incidents;
}

export function createIncident(alertId: number, assignedAnalyst: string) {
  const analyst = assignedAnalyst.trim();
  if (!analyst) throw new Error("Assigned analyst is required.");
  const alert = alerts.find((item) => item.id === alertId);
  if (!alert) throw new Error(`Alert ${alertId} was not found.`);
  const existing = incidents.find((incident) => incident.relatedAlertIds.includes(alertId));
  if (existing) return existing;
  const sequence = 15 + incidents.length;
  const incident: Incident = {
    id: `INC-2026-${String(sequence).padStart(3, "0")}`,
    title: `Security investigation for alert ${alert.id} on ${alert.host}`,
    severity: alert.severity,
    status: "New",
    createdAt: new Date().toISOString(),
    affectedHosts: [alert.host],
    relatedAlertIds: [alert.id],
    assignedAnalyst: analyst,
    responseApproved: false,
  };
  incidents = [incident, ...incidents];
  return incident;
}

export function updateIncidentStatus(incidentId: string, status: IncidentStatus) {
  const incident = incidents.find((item) => item.id === incidentId);
  if (!incident) throw new Error(`Incident ${incidentId} was not found.`);
  incident.status = status;
  return incident;
}

export function approveResponse(incidentId: string, action: string) {
  const incident = incidents.find((item) => item.id === incidentId);
  if (!incident) throw new Error(`Incident ${incidentId} was not found.`);
  if (!action.trim()) throw new Error("Select a response action before requesting approval.");
  incident.responseApproved = true;
  incident.responseAction = action;
  incident.status = "Contained";
  return {
    incident,
    result: `${action} was approved by the analyst and simulated successfully. No external system was modified.`,
  };
}

export function createReport(incidentId: string) {
  const incident = incidents.find((item) => item.id === incidentId);
  if (!incident) throw new Error(`Incident ${incidentId} was not found.`);
  const alert = alerts.find((item) => incident.relatedAlertIds.includes(item.id)) ?? alerts[0];
  const evidence = investigate(alert.id);
  return {
    id: `RPT-${incident.id.replace("INC-", "")}`,
    incidentId: incident.id,
    title: `${incident.title} — Incident Report`,
    generatedAt: new Date().toISOString(),
    content: {
      overview: `Incident ${incident.id} is classified ${incident.severity}. It concerns ${incident.affectedHosts.join(", ")} and is currently ${incident.status}.`,
      indicators: [alert.sourceIp, alert.destinationIp, alert.domain, alert.hash].filter(Boolean),
      timeline: evidence.steps.map((step) => ({ action: step.tool, finding: step.finding })),
      mitre: evidence.technique ? `${evidence.technique.id} · ${evidence.technique.name} (${evidence.technique.tactic})` : "No mapping",
      intelligence: `${evidence.ipReputation.verdict} IP reputation with ${evidence.ipReputation.detections} detections; ${evidence.hashReputation?.verdict ?? "No hash"} file hash assessment.`,
      response: incident.responseApproved ? `${incident.responseAction} approved and simulated; endpoint is recorded as contained.` : "No response has been approved. Containment remains a recommendation only.",
      conclusion: evidence.summary,
      recommendation: evidence.recommendation,
    },
  };
}

export function askAssistant(message: string) {
  const lower = message.toLowerCase();
  const alertMatch = message.match(/alert\s*(\d+)/i);
  if (lower.includes("investigate") && alertMatch) {
    const result = investigate(Number(alertMatch[1]));
    return { title: `Investigation summary · alert ${result.alert.id}`, body: `${result.summary}\n\n**Recommendation:** ${result.recommendation}`, tools: result.steps.map((step) => step.tool) };
  }
  if (lower.includes("malicious") || lower.includes("reputation") || lower.includes("ip")) {
    const indicator = message.match(/(?:\d{1,3}\.){3}\d{1,3}/)?.[0] ?? "185.220.101.17";
    const result = lookUpThreat(indicator, "IP");
    return { title: "Threat intelligence result", body: `**${indicator}** is assessed as **${result.verdict}** in the mock intelligence data with ${result.detections} detections and ${result.confidence}% confidence.\n\n${result.related.join(". ")}.\n\nI can recommend containment, but I will not execute any action.`, tools: ["VirusTotal · check_ip"] };
  }
  if (lower.includes("host") || lower.includes("win-client")) {
    const endpoint = mockEndpoints.find((item) => lower.includes(item.hostname.toLowerCase())) ?? mockEndpoints[0];
    return { title: `Host context · ${endpoint.hostname}`, body: `**${endpoint.hostname}** (${endpoint.ip}) is ${endpoint.status.toLowerCase()} with **${endpoint.risk}** risk. Suspicious processes: ${endpoint.processes.filter((process) => process.risk === "Suspicious").map((process) => process.name).join(", ") || "none"}.\n\nI recommend reviewing the linked alert and approving a response only after validating scope.`, tools: ["Velociraptor · get_endpoint", "Velociraptor · get_processes"] };
  }
  if (lower.includes("mitre") || lower.includes("technique")) {
    const technique = mockTechniques[0];
    return { title: "MITRE technique context", body: `**${technique.id} · ${technique.name}** maps to the **${technique.tactic}** tactic. ${technique.description}`, tools: ["MITRE · search_technique"] };
  }
  if (lower.includes("summarize") || lower.includes("incident")) {
    const incident = incidents[0];
    const report = createReport(incident.id);
    return { title: `Incident summary · ${incident.id}`, body: `${report.content.overview}\n\n${report.content.conclusion}\n\n**Response:** ${report.content.response}`, tools: ["Wazuh · get_alert_details", "MITRE · map_alert_to_technique"] };
  }
  return { title: "SOC assistant", body: "Try **Investigate alert 1024**, **Is this IP malicious?**, **What happened on WIN-CLIENT-01?**, **What MITRE technique is involved?**, or **Summarize this incident**. I can recommend actions, but an analyst must approve every response.", tools: [] };
}

export function getSettings() {
  return { mode: integrationMode, connectors: getConnectorStatus(integrationMode) };
}

export function setIntegrationMode(mode: IntegrationMode, actorRole: "Admin" | "SOC Analyst") {
  if (actorRole !== "Admin") throw new Error("Only an Admin can change integration settings.");
  integrationMode = mode;
  return getSettings();
}

export function getTools() {
  return mockTools.map((tool) => ({
    ...tool,
    mode: tool.connector === "MITRE" ? ("Connected" as const) : ("Mock fallback" as const),
  }));
}

export function testTool(toolId: string, input?: string) {
  return testMcpTool(toolId, input);
}
