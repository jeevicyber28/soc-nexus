import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as soc from "./soc/engine";
import { recordIntegrationMode, recordInvestigation, recordReport, recordResponse } from "./soc/persistence";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),
  soc: router({
    dashboard: publicProcedure.query(() => soc.getDashboard()),
    alerts: publicProcedure.input(z.object({
      severity: z.enum(["All", "Critical", "High", "Medium", "Low"]).optional(),
      source: z.enum(["All", "Wazuh", "Zeek", "Velociraptor"]).optional(),
      status: z.enum(["All", "Open", "Investigating", "Closed"]).optional(),
      search: z.string().optional(),
    }).optional()).query(({ input }) => soc.listAlerts(input)),
    alert: publicProcedure.input(z.object({ alertId: z.number() })).query(({ input }) => soc.getAlert(input.alertId)),
    investigate: publicProcedure.input(z.object({ alertId: z.number() })).mutation(async ({ input }) => {
      const result = soc.investigate(input.alertId);
      await recordInvestigation(result);
      return result;
    }),
    threatLookup: publicProcedure.input(z.object({ value: z.string().trim().min(1), kind: z.enum(["IP", "Domain", "Hash"]) })).mutation(({ input }) => soc.lookUpThreat(input.value, input.kind)),
    endpoints: publicProcedure.input(z.object({ hostname: z.string().optional() }).optional()).query(({ input }) => soc.getEndpoints(input?.hostname)),
    network: publicProcedure.input(z.object({ host: z.string().optional(), risk: z.enum(["All", "Critical", "High", "Medium", "Low"]).optional() }).optional()).query(({ input }) => soc.getNetwork(input)),
    techniques: publicProcedure.query(() => soc.getTechniques()),
    incidents: publicProcedure.query(() => soc.getIncidents()),
    createIncident: publicProcedure.input(z.object({ alertId: z.number(), assignedAnalyst: z.string().trim().min(1) })).mutation(({ input }) => soc.createIncident(input.alertId, input.assignedAnalyst)),
    updateIncidentStatus: publicProcedure.input(z.object({ incidentId: z.string().trim().min(1), status: z.enum(["New", "Investigating", "Contained", "Resolved"]) })).mutation(({ input }) => soc.updateIncidentStatus(input.incidentId, input.status)),
    approveResponse: publicProcedure.input(z.object({ incidentId: z.string().trim().min(1), action: z.string().trim().min(1) })).mutation(async ({ input }) => {
      const result = soc.approveResponse(input.incidentId, input.action);
      await recordResponse(input.incidentId, input.action, result.result);
      return result;
    }),
    generateReport: publicProcedure.input(z.object({ incidentId: z.string() })).mutation(async ({ input }) => {
      const report = soc.createReport(input.incidentId);
      await recordReport(report);
      return report;
    }),
    assistant: publicProcedure.input(z.object({ message: z.string().trim().min(1) })).mutation(({ input }) => soc.askAssistant(input.message)),
    tools: publicProcedure.query(() => soc.getTools()),
    testTool: publicProcedure.input(z.object({ toolId: z.string(), input: z.string().optional() })).mutation(({ input }) => soc.testTool(input.toolId, input.input)),
    settings: publicProcedure.query(() => soc.getSettings()),
    setIntegrationMode: adminProcedure.input(z.object({ mode: z.enum(["mock", "real"]) })).mutation(async ({ input }) => {
      const settings = soc.setIntegrationMode(input.mode, "Admin");
      await recordIntegrationMode(input.mode);
      return settings;
    }),
  }),
});

export type AppRouter = typeof appRouter;
