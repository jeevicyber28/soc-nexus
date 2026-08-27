import { boolean, int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const alerts = mysqlTable("alerts", {
  id: int("id").autoincrement().primaryKey(),
  externalId: int("externalId").notNull().unique(),
  occurredAt: timestamp("occurredAt").notNull(),
  severity: mysqlEnum("severity", ["Critical", "High", "Medium", "Low"]).notNull(),
  source: varchar("source", { length: 64 }).notNull(),
  host: varchar("host", { length: 128 }).notNull(),
  sourceIp: varchar("sourceIp", { length: 64 }).notNull(),
  destinationIp: varchar("destinationIp", { length: 64 }).notNull(),
  description: text("description").notNull(),
  status: mysqlEnum("status", ["Open", "Investigating", "Closed"]).notNull().default("Open"),
  techniqueId: varchar("techniqueId", { length: 32 }).notNull(),
  domain: varchar("domain", { length: 255 }),
  hash: varchar("hash", { length: 128 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const endpoints = mysqlTable("endpoints", {
  id: int("id").autoincrement().primaryKey(),
  hostname: varchar("hostname", { length: 128 }).notNull().unique(),
  ip: varchar("ip", { length: 64 }).notNull(),
  operatingSystem: varchar("operatingSystem", { length: 128 }).notNull(),
  status: mysqlEnum("endpointStatus", ["Online", "Isolated", "Offline"]).notNull().default("Online"),
  risk: mysqlEnum("endpointRisk", ["Critical", "High", "Medium", "Low"]).notNull().default("Low"),
  lastSeen: timestamp("lastSeen").notNull(),
});

export const incidents = mysqlTable("incidents", {
  id: int("id").autoincrement().primaryKey(),
  externalId: varchar("externalId", { length: 32 }).notNull().unique(),
  title: varchar("title", { length: 255 }).notNull(),
  severity: mysqlEnum("incidentSeverity", ["Critical", "High", "Medium", "Low"]).notNull(),
  status: mysqlEnum("incidentStatus", ["New", "Investigating", "Contained", "Resolved"]).notNull().default("New"),
  affectedHosts: text("affectedHosts").notNull(),
  relatedAlertIds: text("relatedAlertIds").notNull(),
  assignedAnalyst: varchar("assignedAnalyst", { length: 128 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const investigations = mysqlTable("investigations", {
  id: int("id").autoincrement().primaryKey(),
  alertExternalId: int("alertExternalId").notNull(),
  summary: text("summary").notNull(),
  recommendation: text("recommendation").notNull(),
  evidence: text("evidence").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const responseActions = mysqlTable("response_actions", {
  id: int("id").autoincrement().primaryKey(),
  incidentExternalId: varchar("incidentExternalId", { length: 32 }).notNull(),
  action: varchar("action", { length: 128 }).notNull(),
  approved: boolean("approved").notNull().default(false),
  simulatedResult: text("simulatedResult"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const reports = mysqlTable("reports", {
  id: int("id").autoincrement().primaryKey(),
  externalId: varchar("externalId", { length: 48 }).notNull().unique(),
  incidentExternalId: varchar("incidentExternalId", { length: 32 }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const integrationSettings = mysqlTable("integration_settings", {
  id: int("id").autoincrement().primaryKey(),
  mode: mysqlEnum("mode", ["mock", "real"]).notNull().default("mock"),
  connector: varchar("connector", { length: 64 }).notNull(),
  enabled: boolean("enabled").notNull().default(true),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
