import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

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

export const urlMonitors = mysqlTable("urlMonitors", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  url: varchar("url", { length: 2048 }).notNull(),
  status: mysqlEnum("status", ["online", "offline", "pending"]).default("pending").notNull(),
  statusCode: int("statusCode"),
  lastCheckedAt: timestamp("lastCheckedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UrlMonitor = typeof urlMonitors.$inferSelect;
export type InsertUrlMonitor = typeof urlMonitors.$inferInsert;

export const checkHistory = mysqlTable("checkHistory", {
  id: int("id").autoincrement().primaryKey(),
  urlMonitorId: int("urlMonitorId").notNull().references(() => urlMonitors.id, { onDelete: "cascade" }),
  status: mysqlEnum("status", ["online", "offline", "error"]).notNull(),
  statusCode: int("statusCode"),
  responseTime: int("responseTime"),
  errorMessage: text("errorMessage"),
  checkedAt: timestamp("checkedAt").defaultNow().notNull(),
});

export type CheckHistory = typeof checkHistory.$inferSelect;
export type InsertCheckHistory = typeof checkHistory.$inferInsert;