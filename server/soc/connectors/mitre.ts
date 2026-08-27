import { findTechnique, mockTechniques } from "@shared/soc";

export const mitreConnector = {
  isConfigured: () => Boolean(process.env.MITRE_API_URL),
  searchTechnique: (techniqueId: string) => findTechnique(techniqueId),
  listTechniques: () => mockTechniques,
};
