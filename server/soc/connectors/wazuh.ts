import { findAlert, mockAlerts } from "@shared/soc";

export const wazuhConnector = {
  isConfigured: () => Boolean(process.env.WAZUH_URL && process.env.WAZUH_USERNAME && process.env.WAZUH_PASSWORD),
  getAlerts: () => mockAlerts,
  getAlertDetails: (alertId: number) => {
    const alert = findAlert(alertId);
    if (!alert) throw new Error(`Alert ${alertId} was not found.`);
    return alert;
  },
};
