import { and, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  applicationQuestions,
  applicationSections,
  applications,
  auditLogs,
  candidates,
    evaluations,
  aiSignals,
  generatedReports,
  recruitmentCycles,
  type InsertUser,
  users,
  workflowEvents,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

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
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  for (const field of ["name", "email", "loginMethod"] as const) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "Super Admin";
    updateSet.role = "Super Admin";
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getActiveCycle() {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(recruitmentCycles).orderBy(desc(recruitmentCycles.year), desc(recruitmentCycles.id)).limit(1);
  return result[0] ?? null;
}

export async function getCycleForm(cycleId: number) {
  const db = await getDb();
  if (!db) return { sections: [], questions: [] };
  const [sections, questions] = await Promise.all([
    db.select().from(applicationSections).where(and(eq(applicationSections.cycleId, cycleId), eq(applicationSections.isEnabled, true))).orderBy(applicationSections.displayOrder),
    db.select().from(applicationQuestions).where(and(eq(applicationQuestions.cycleId, cycleId), eq(applicationQuestions.status, "PUBLISHED"))).orderBy(applicationQuestions.displayOrder),
  ]);
  return { sections, questions };
}

export async function listApplications() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(applications).orderBy(desc(applications.updatedAt));
}

export async function getApplicationById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(applications).where(eq(applications.id, id)).limit(1);
  return result[0] ?? null;
}

export async function getReviewBundle(applicationId: number) {
  const db = await getDb();
  if (!db) return null;
  const application = await getApplicationById(applicationId);
  if (!application) return null;
  const [candidateResult, cycleResult, form, applicationEvaluations] = await Promise.all([
    db.select().from(candidates).where(eq(candidates.id, application.candidateId)).limit(1),
    db.select().from(recruitmentCycles).where(eq(recruitmentCycles.id, application.cycleId)).limit(1),
    getCycleForm(application.cycleId),
    getEvaluationsForApplication(applicationId),
  ]);
  return {
    application,
    candidate: candidateResult[0] ?? null,
    cycle: cycleResult[0] ?? null,
    sections: form.sections,
    questions: form.questions,
    evaluations: applicationEvaluations,
  };
}

export async function getEvaluationsForApplication(applicationId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(evaluations).where(eq(evaluations.applicationId, applicationId));
}

export async function writeAudit(actorId: number, action: string, entityType: string, entityId?: string, metadata?: unknown) {
  const db = await getDb();
  if (!db) return;
  await db.insert(auditLogs).values({ actorId, action, entityType, entityId, metadata });
}

export { aiSignals, applicationQuestions, applicationSections, applications, auditLogs, candidates, evaluations, generatedReports, recruitmentCycles, users, workflowEvents };
