import { mockAlerts, mockConnections, mockEndpoints, mockTechniques, type Alert, type Endpoint, type IntegrationMode, type MitreTechnique } from "@shared/soc";
import { mitreConnector } from "./connectors/mitre";
import { velociraptorConnector } from "./connectors/velociraptor";
import { virusTotalConnector, type ThreatLookup } from "./connectors/virustotal";
import { wazuhConnector } from "./connectors/wazuh";
import { zeekConnector } from "./connectors/zeek";

export type { ThreatLookup } from "./connectors/virustotal";

export type InvestigationResult = {
  alert: Alert;
  endpoint: Endpoint | undefined;
  ipReputation: ThreatLookup;
  hashReputation: ThreatLookup | null;
  connections: typeof mockConnections;
  technique: MitreTechnique | undefined;
  steps: { tool: string; status: "completed"; finding: string }[];
  summary: string;
  recommendation: string;
};

function connectorLabel(mode: IntegrationMode, configured: boolean) {
  return mode === "real" && configured ? "Connected" : "Mock fallback";
}

export function getConnectorStatus(mode: IntegrationMode) {
  return [
    { name: "Wazuh", status: connectorLabel(mode, wazuhConnector.isConfigured()), detail: "SIEM alerts and security events" },
    { name: "VirusTotal", status: connectorLabel(mode, virusTotalConnector.isConfigured()), detail: "IP, domain, and hash reputation" },
    { name: "Velociraptor", status: connectorLabel(mode, velociraptorConnector.isConfigured()), detail: "Endpoint process and user evidence" },
    { name: "Zeek", status: connectorLabel(mode, zeekConnector.isConfigured()), detail: "Network connection telemetry" },
    { name: "MITRE ATT&CK", status: connectorLabel(mode, mitreConnector.isConfigured()), detail: "Technique mapping and tactic context" },
  ];
}

export function checkIndicator(value: string, kind: ThreatLookup["kind"]): ThreatLookup {
  return virusTotalConnector.checkIndicator(value, kind);
}

export function getAlertDetails(alertId: number) {
  return wazuhConnector.getAlertDetails(alertId);
}

export function getEndpointInformation(hostname: string) {
  return velociraptorConnector.getEndpoint(hostname);
}

export function getNetworkConnections(hostname: string) {
  return zeekConnector.searchNetworkEvents(hostname);
}

export function mapMitreTechnique(alertId: number) {
  const alert = getAlertDetails(alertId);
  return mitreConnector.searchTechnique(alert.techniqueId);
}

export function runInvestigation(alertId: number): InvestigationResult {
  const alert = getAlertDetails(alertId);
  const endpoint = getEndpointInformation(alert.host);
  const ipReputation = checkIndicator(alert.sourceIp === endpoint.ip ? alert.destinationIp : alert.sourceIp, "IP");
  const hashReputation = alert.hash ? checkIndicator(alert.hash, "Hash") : null;
  const connections = getNetworkConnections(alert.host);
  const technique = mapMitreTechnique(alertId);
  const suspiciousProcess = endpoint.processes.find((process) => process.risk === "Suspicious");

  const steps = [
    { tool: "Wazuh · get_alert_details", status: "completed" as const, finding: alert.description },
    { tool: "Velociraptor · get_endpoint", status: "completed" as const, finding: `${endpoint.hostname} is ${endpoint.status.toLowerCase()} with ${endpoint.risk.toLowerCase()} risk.` },
    { tool: "VirusTotal · check_ip", status: "completed" as const, finding: `${ipReputation.verdict} reputation with ${ipReputation.detections} detections.` },
    { tool: "VirusTotal · check_hash", status: "completed" as const, finding: hashReputation ? `${hashReputation.verdict} file reputation with ${hashReputation.detections} detections.` : "No hash available for this alert." },
    { tool: "Zeek · search_network_events", status: "completed" as const, finding: `${connections.length} related network connection${connections.length === 1 ? "" : "s"} located.` },
    { tool: "MITRE · map_alert_to_technique", status: "completed" as const, finding: technique ? `${technique.id} · ${technique.name}` : "No technique mapping found." },
  ];

  const highConfidence = alert.host === "WIN-CLIENT-01" && ipReputation.verdict === "Malicious";
  const summary = highConfidence
    ? `High-confidence suspicious activity on ${alert.host}. Wazuh observed encoded PowerShell execution, Velociraptor found ${suspiciousProcess?.name ?? "a suspicious process"} in a temporary directory, and Zeek recorded outbound TLS traffic to an IP with malicious mock intelligence. The evidence aligns with ${technique?.id ?? "the mapped technique"}.`
    : `The evidence for alert ${alert.id} was correlated across mock Wazuh, endpoint, network, intelligence, and MITRE sources. ${ipReputation.verdict} reputation and the mapped technique should guide analyst review before any response is approved.`;

  return {
    alert,
    endpoint,
    ipReputation,
    hashReputation,
    connections,
    technique,
    steps,
    summary,
    recommendation: highConfidence ? `Recommend isolating ${alert.host}. This is a recommendation only; analyst approval is required before simulation.` : "Recommend continuing investigation and confirming the scope before proposing containment.",
  };
}

export function testMcpTool(toolId: string, input?: string) {
  if (toolId.includes("wazuh")) return { ok: true, toolId, result: mockAlerts.slice(0, 3), mode: "Mock fallback" };
  if (toolId.includes("endpoint") || toolId.includes("process") || toolId.includes("connections")) return { ok: true, toolId, result: mockEndpoints[0], mode: "Mock fallback" };
  if (toolId.includes("zeek")) return { ok: true, toolId, result: mockConnections.slice(0, 2), mode: "Mock fallback" };
  if (toolId.includes("mitre")) return { ok: true, toolId, result: mockTechniques[0], mode: "Local reference" };
  if (toolId.includes("response")) return { ok: true, toolId, result: "Approval gate confirmed. No action was executed.", mode: "Mock fallback" };
  return { ok: true, toolId, result: checkIndicator(input ?? "185.220.101.17", "IP"), mode: "Mock fallback" };
}
