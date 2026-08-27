import { findEndpoint, mockEndpoints } from "@shared/soc";

export const velociraptorConnector = {
  isConfigured: () => Boolean(process.env.VELOCIRAPTOR_URL),
  getEndpoint: (hostname: string) => {
    const endpoint = findEndpoint(hostname);
    if (!endpoint) throw new Error(`Endpoint ${hostname} was not found.`);
    return endpoint;
  },
  getEndpoints: () => mockEndpoints,
};
