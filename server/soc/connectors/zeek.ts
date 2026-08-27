import { mockConnections } from "@shared/soc";

export const zeekConnector = {
  isConfigured: () => Boolean(process.env.ZEEK_URL),
  searchNetworkEvents: (hostname: string) => mockConnections.filter((connection) => connection.host === hostname),
};
