export type Severity = "Critical" | "High" | "Medium" | "Low";
export type AlertStatus = "Open" | "Investigating" | "Closed";
export type IncidentStatus = "New" | "Investigating" | "Contained" | "Resolved";
export type IntegrationMode = "mock" | "real";

export type Alert = {
  id: number;
  timestamp: string;
  severity: Severity;
  source: "Wazuh" | "Zeek" | "Velociraptor";
  host: string;
  sourceIp: string;
  destinationIp: string;
  description: string;
  status: AlertStatus;
  techniqueId: string;
  domain?: string;
  hash?: string;
  process?: string;
};

export type Endpoint = {
  hostname: string;
  ip: string;
  operatingSystem: string;
  status: "Online" | "Isolated" | "Offline";
  risk: Severity;
  lastSeen: string;
  users: string[];
  processes: { name: string; pid: number; path: string; risk: "Normal" | "Suspicious" }[];
  events: { time: string; title: string; detail: string }[];
};

export type NetworkConnection = {
  id: string;
  timestamp: string;
  sourceIp: string;
  destinationIp: string;
  port: number;
  protocol: string;
  status: "Established" | "Blocked" | "Closed";
  risk: Severity;
  host: string;
  domain?: string;
};

export type MitreTechnique = {
  id: string;
  name: string;
  tactic: string;
  severity: Severity;
  description: string;
  relatedAlerts: number[];
};

export type Incident = {
  id: string;
  title: string;
  severity: Severity;
  status: IncidentStatus;
  createdAt: string;
  affectedHosts: string[];
  relatedAlertIds: number[];
  assignedAnalyst: string;
  responseApproved: boolean;
  responseAction?: string;
};

export type ToolDefinition = {
  id: string;
  connector: "Wazuh" | "VirusTotal" | "Velociraptor" | "Zeek" | "MITRE" | "Response";
  name: string;
  description: string;
  mode: "Connected" | "Mock fallback";
};

export const mockAlerts: Alert[] = [
  {
    id: 1024,
    timestamp: "2026-08-27T08:42:00.000Z",
    severity: "High",
    source: "Wazuh",
    host: "WIN-CLIENT-01",
    sourceIp: "185.220.101.17",
    destinationIp: "10.24.8.31",
    description: "Suspicious PowerShell activity detected with an encoded command.",
    status: "Open",
    techniqueId: "T1059.001",
    domain: "cdn-sync-updates.example",
    hash: "4a7d1ed414474e4033ac29ccb8653d9b",
    process: "powershell.exe",
  },
  {
    id: 1023,
    timestamp: "2026-08-27T08:35:00.000Z",
    severity: "Critical",
    source: "Zeek",
    host: "WIN-CLIENT-01",
    sourceIp: "10.24.8.31",
    destinationIp: "185.220.101.17",
    description: "Encrypted outbound session matched a suspicious indicator.",
    status: "Open",
    techniqueId: "T1071.001",
    domain: "cdn-sync-updates.example",
  },
  {
    id: 1022,
    timestamp: "2026-08-27T08:31:00.000Z",
    severity: "High",
    source: "Velociraptor",
    host: "WIN-CLIENT-01",
    sourceIp: "10.24.8.31",
    destinationIp: "185.220.101.17",
    description: "Unsigned process executed from a user profile temporary path.",
    status: "Investigating",
    techniqueId: "T1204.002",
    hash: "4a7d1ed414474e4033ac29ccb8653d9b",
    process: "update-check.exe",
  },
  {
    id: 1021,
    timestamp: "2026-08-27T08:17:00.000Z",
    severity: "Medium",
    source: "Wazuh",
    host: "ENG-LT-07",
    sourceIp: "172.18.5.54",
    destinationIp: "10.24.0.12",
    description: "Multiple failed authentication attempts from a local service account.",
    status: "Investigating",
    techniqueId: "T1110",
    process: "lsass.exe",
  },
  {
    id: 1020,
    timestamp: "2026-08-27T07:58:00.000Z",
    severity: "Low",
    source: "Zeek",
    host: "WEB-EDGE-02",
    sourceIp: "203.0.113.77",
    destinationIp: "10.24.16.20",
    description: "Unusual but permitted DNS lookup volume observed.",
    status: "Closed",
    techniqueId: "T1071.004",
    domain: "api-assets.example",
  },
  {
    id: 1019,
    timestamp: "2026-08-27T07:41:00.000Z",
    severity: "Medium",
    source: "Wazuh",
    host: "FINANCE-WS-04",
    sourceIp: "10.24.11.22",
    destinationIp: "10.24.0.15",
    description: "New local administrator group membership recorded.",
    status: "Open",
    techniqueId: "T1098",
    process: "net.exe",
  },
  {
    id: 1018,
    timestamp: "2026-08-27T07:15:00.000Z",
    severity: "Low",
    source: "Velociraptor",
    host: "SALES-MAC-03",
    sourceIp: "10.24.14.8",
    destinationIp: "198.51.100.44",
    description: "Uncommon browser extension installation observed.",
    status: "Closed",
    techniqueId: "T1176",
    process: "Google Chrome",
  },
];

export const mockEndpoints: Endpoint[] = [
  {
    hostname: "WIN-CLIENT-01",
    ip: "10.24.8.31",
    operatingSystem: "Windows 11 Enterprise 23H2",
    status: "Online",
    risk: "High",
    lastSeen: "2026-08-27T08:44:00.000Z",
    users: ["NEXUS\\maria.chen"],
    processes: [
      { name: "powershell.exe", pid: 4860, path: "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe", risk: "Suspicious" },
      { name: "update-check.exe", pid: 4932, path: "C:\\Users\\maria.chen\\AppData\\Local\\Temp\\update-check.exe", risk: "Suspicious" },
      { name: "explorer.exe", pid: 2216, path: "C:\\Windows\\explorer.exe", risk: "Normal" },
    ],
    events: [
      { time: "08:42", title: "PowerShell execution", detail: "Encoded command launched under maria.chen." },
      { time: "08:35", title: "External TLS connection", detail: "Connection to 185.220.101.17 over TCP/443." },
      { time: "08:31", title: "Unsigned process", detail: "update-check.exe started from the temporary directory." },
    ],
  },
  {
    hostname: "ENG-LT-07",
    ip: "172.18.5.54",
    operatingSystem: "Ubuntu 24.04 LTS",
    status: "Online",
    risk: "Medium",
    lastSeen: "2026-08-27T08:32:00.000Z",
    users: ["nexus\\samir.patel"],
    processes: [{ name: "sshd", pid: 812, path: "/usr/sbin/sshd", risk: "Normal" }],
    events: [{ time: "08:17", title: "Authentication anomalies", detail: "Five failed attempts followed by a successful login." }],
  },
  {
    hostname: "WEB-EDGE-02",
    ip: "10.24.16.20",
    operatingSystem: "Debian 12",
    status: "Online",
    risk: "Low",
    lastSeen: "2026-08-27T08:41:00.000Z",
    users: ["www-data"],
    processes: [{ name: "nginx", pid: 525, path: "/usr/sbin/nginx", risk: "Normal" }],
    events: [{ time: "07:58", title: "DNS review", detail: "Lookup volume returned to its expected baseline." }],
  },
  {
    hostname: "FINANCE-WS-04",
    ip: "10.24.11.22",
    operatingSystem: "Windows 10 Enterprise",
    status: "Online",
    risk: "Medium",
    lastSeen: "2026-08-27T08:34:00.000Z",
    users: ["NEXUS\\diego.ramos"],
    processes: [{ name: "net.exe", pid: 7144, path: "C:\\Windows\\System32\\net.exe", risk: "Suspicious" }],
    events: [{ time: "07:41", title: "Privilege group changed", detail: "Account was added to Local Administrators." }],
  },
];

export const mockConnections: NetworkConnection[] = [
  { id: "ZK-9011", timestamp: "2026-08-27T08:35:00.000Z", sourceIp: "10.24.8.31", destinationIp: "185.220.101.17", port: 443, protocol: "TLS", status: "Established", risk: "Critical", host: "WIN-CLIENT-01", domain: "cdn-sync-updates.example" },
  { id: "ZK-9010", timestamp: "2026-08-27T08:33:00.000Z", sourceIp: "10.24.8.31", destinationIp: "185.220.101.17", port: 443, protocol: "TLS", status: "Closed", risk: "High", host: "WIN-CLIENT-01", domain: "cdn-sync-updates.example" },
  { id: "ZK-9009", timestamp: "2026-08-27T08:29:00.000Z", sourceIp: "172.18.5.54", destinationIp: "10.24.0.12", port: 22, protocol: "SSH", status: "Established", risk: "Medium", host: "ENG-LT-07" },
  { id: "ZK-9008", timestamp: "2026-08-27T07:58:00.000Z", sourceIp: "203.0.113.77", destinationIp: "10.24.16.20", port: 53, protocol: "DNS", status: "Blocked", risk: "Low", host: "WEB-EDGE-02", domain: "api-assets.example" },
  { id: "ZK-9007", timestamp: "2026-08-27T07:43:00.000Z", sourceIp: "10.24.11.22", destinationIp: "10.24.0.15", port: 445, protocol: "SMB", status: "Established", risk: "Medium", host: "FINANCE-WS-04" },
];

export const mockTechniques: MitreTechnique[] = [
  { id: "T1059.001", name: "PowerShell", tactic: "Execution", severity: "High", description: "Adversaries may abuse PowerShell for execution and command discovery.", relatedAlerts: [1024] },
  { id: "T1071.001", name: "Web Protocols", tactic: "Command and Control", severity: "Critical", description: "Adversaries may communicate using web protocols to blend into normal traffic.", relatedAlerts: [1023] },
  { id: "T1204.002", name: "Malicious File", tactic: "Execution", severity: "High", description: "A user may execute a malicious file that appears legitimate.", relatedAlerts: [1022] },
  { id: "T1110", name: "Brute Force", tactic: "Credential Access", severity: "Medium", description: "Adversaries may use repeated login attempts to guess account credentials.", relatedAlerts: [1021] },
  { id: "T1098", name: "Account Manipulation", tactic: "Persistence", severity: "Medium", description: "Adversaries may manipulate accounts to maintain access.", relatedAlerts: [1019] },
  { id: "T1071.004", name: "DNS", tactic: "Command and Control", severity: "Low", description: "Adversaries may use DNS for application-layer communications.", relatedAlerts: [1020] },
];

export const mockIncidents: Incident[] = [
  { id: "INC-2026-014", title: "Suspected endpoint compromise on WIN-CLIENT-01", severity: "High", status: "Investigating", createdAt: "2026-08-27T08:46:00.000Z", affectedHosts: ["WIN-CLIENT-01"], relatedAlertIds: [1024, 1023, 1022], assignedAnalyst: "A. Rivera", responseApproved: false, responseAction: "Isolate endpoint" },
  { id: "INC-2026-013", title: "Authentication anomaly on engineering laptop", severity: "Medium", status: "New", createdAt: "2026-08-27T08:18:00.000Z", affectedHosts: ["ENG-LT-07"], relatedAlertIds: [1021], assignedAnalyst: "Unassigned", responseApproved: false },
  { id: "INC-2026-012", title: "Privileged group membership review", severity: "Medium", status: "Contained", createdAt: "2026-08-27T07:45:00.000Z", affectedHosts: ["FINANCE-WS-04"], relatedAlertIds: [1019], assignedAnalyst: "S. Patel", responseApproved: true, responseAction: "Disable user" },
];

export const mockTools: ToolDefinition[] = [
  { id: "wazuh-alerts", connector: "Wazuh", name: "get_alerts", description: "List SIEM alerts with their security context.", mode: "Mock fallback" },
  { id: "wazuh-detail", connector: "Wazuh", name: "get_alert_details", description: "Retrieve full evidence for one alert.", mode: "Mock fallback" },
  { id: "wazuh-logs", connector: "Wazuh", name: "search_logs", description: "Search related Wazuh events.", mode: "Mock fallback" },
  { id: "vt-ip", connector: "VirusTotal", name: "check_ip", description: "Check an IP reputation and detections.", mode: "Mock fallback" },
  { id: "vt-domain", connector: "VirusTotal", name: "check_domain", description: "Check a domain reputation and detections.", mode: "Mock fallback" },
  { id: "vt-hash", connector: "VirusTotal", name: "check_hash", description: "Check a file hash reputation and detections.", mode: "Mock fallback" },
  { id: "velo-endpoint", connector: "Velociraptor", name: "get_endpoint", description: "Retrieve endpoint facts and logged-in users.", mode: "Mock fallback" },
  { id: "velo-processes", connector: "Velociraptor", name: "get_processes", description: "List running processes and suspicious execution paths.", mode: "Mock fallback" },
  { id: "velo-connections", connector: "Velociraptor", name: "get_connections", description: "Retrieve active endpoint network connections.", mode: "Mock fallback" },
  { id: "zeek-events", connector: "Zeek", name: "search_network_events", description: "Search network telemetry and connection records.", mode: "Mock fallback" },
  { id: "mitre-search", connector: "MITRE", name: "search_technique", description: "Find a technique and supporting details.", mode: "Mock fallback" },
  { id: "mitre-map", connector: "MITRE", name: "map_alert_to_technique", description: "Map an alert to a relevant ATT&CK technique.", mode: "Mock fallback" },
  { id: "response-isolate", connector: "Response", name: "isolate_endpoint", description: "Simulate endpoint isolation only after analyst approval.", mode: "Mock fallback" },
  { id: "response-block", connector: "Response", name: "block_ip", description: "Simulate IP blocking only after analyst approval.", mode: "Mock fallback" },
  { id: "response-kill", connector: "Response", name: "terminate_process", description: "Simulate process termination only after analyst approval.", mode: "Mock fallback" },
];

export function findAlert(alertId: number) {
  return mockAlerts.find((alert) => alert.id === alertId);
}

export function findEndpoint(hostname: string) {
  return mockEndpoints.find((endpoint) => endpoint.hostname === hostname);
}

export function findTechnique(id: string) {
  return mockTechniques.find((technique) => technique.id === id);
}
