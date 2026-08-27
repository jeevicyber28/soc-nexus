export type ThreatLookup = {
  indicator: string;
  kind: "IP" | "Domain" | "Hash";
  verdict: "Malicious" | "Suspicious" | "Clean";
  detections: number;
  confidence: number;
  source: "VirusTotal mock fallback";
  related: string[];
};

const knownMalicious = new Set(["185.220.101.17", "cdn-sync-updates.example", "4a7d1ed414474e4033ac29ccb8653d9b"]);

export const virusTotalConnector = {
  isConfigured: () => Boolean(process.env.VIRUSTOTAL_API_KEY),
  checkIndicator: (value: string, kind: ThreatLookup["kind"]): ThreatLookup => {
    const normalized = value.trim().toLowerCase();
    const malicious = knownMalicious.has(normalized);
    const suspicious = normalized.includes("203.0.113") || normalized.includes("update");
    const verdict = malicious ? "Malicious" : suspicious ? "Suspicious" : "Clean";
    const detections = malicious ? 42 : suspicious ? 6 : 0;
    return {
      indicator: value,
      kind,
      verdict,
      detections,
      confidence: malicious ? 96 : suspicious ? 67 : 88,
      source: "VirusTotal mock fallback",
      related: malicious
        ? ["Known phishing infrastructure association", "Observed in endpoint and network telemetry", "Matches alert 1024 attack path"]
        : suspicious
          ? ["Low-volume reputation signals", "Monitor for correlated endpoint activity"]
          : ["No malicious detections in the mock intelligence dataset", "Continue to correlate with internal evidence"],
    };
  },
};
