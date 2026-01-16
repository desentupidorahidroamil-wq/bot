import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, urlMonitors, checkHistory } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserUrls(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(urlMonitors).where(eq(urlMonitors.userId, userId)).orderBy(urlMonitors.createdAt);
}

export async function getUrlById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(urlMonitors).where(eq(urlMonitors.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createUrl(userId: number, url: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(urlMonitors).values({
    userId,
    url,
    status: "pending",
  });
  return result[0];
}

export async function updateUrlStatus(id: number, status: "online" | "offline" | "pending", statusCode?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(urlMonitors).set({
    status,
    statusCode,
    lastCheckedAt: new Date(),
  }).where(eq(urlMonitors.id, id));
}

export async function deleteUrl(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(urlMonitors).where(eq(urlMonitors.id, id));
}

export async function addCheckHistory(urlMonitorId: number, status: "online" | "offline" | "error", statusCode?: number, responseTime?: number, errorMessage?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(checkHistory).values({
    urlMonitorId,
    status,
    statusCode,
    responseTime,
    errorMessage,
  });
}

export async function getUrlCheckHistory(urlMonitorId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(checkHistory).where(eq(checkHistory.urlMonitorId, urlMonitorId)).orderBy(checkHistory.checkedAt).limit(limit);
}

// TODO: add feature queries here as your schema grows.
