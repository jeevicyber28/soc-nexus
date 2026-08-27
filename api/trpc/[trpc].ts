import { createHTTPHandler } from "@trpc/server/adapters/standalone";
import { appRouter } from "../../server/routers";
import { sdk } from "../../server/_core/sdk";

/**
 * Vercel serverless entry point for the existing tRPC surface.
 * The workspace remains safe in demonstration mode when external auth and
 * integration secrets have not been configured in Vercel.
 */
const handler = createHTTPHandler({
  router: appRouter,
  createContext: async ({ req, res }) => {
    let user = null;
    try {
      user = await sdk.authenticateRequest(req as never);
    } catch {
      // Public SOC mock procedures remain available without a session.
    }
    return { req: req as never, res: res as never, user };
  },
});

export default handler;
