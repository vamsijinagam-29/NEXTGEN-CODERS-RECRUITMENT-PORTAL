import {
  boolean,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

export const userRoles = ["user", "Super Admin", "Founder", "FPTM", "FPTM-RamyaSree", "FPTM-Akash"] as const;
export type UserRole = (typeof userRoles)[number];

export const applicationStates = ["CLOSED", "PREVIEW", "OPEN", "PAUSED", "ARCHIVED"] as const;
export type ApplicationState = (typeof applicationStates)[number];

export const candidateStatuses = [
  "Draft",
  "Submitted",
  "Under Review",
  "Shortlisted",
  "Interview Scheduled",
  "Interview Completed",
  "Project Required",
  "Project Completed",
  "Selected",
  "Waitlisted",
  "Not Selected",
  "Hold",
  "Withdrawn",
  "Archived",
] as const;
export type CandidateStatus = (typeof candidateStatuses)[number];

export const questionTypes = [
  "short_answer",
  "long_answer",
  "paragraph",
  "multiple_choice",
  "multiple_select",
  "yes_no",
  "rating",
  "numeric",
  "date",
  "dropdown",
] as const;
export type QuestionType = (typeof questionTypes)[number];

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", userRoles).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const recruitmentCycles = mysqlTable("recruitment_cycles", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  year: int("year").notNull(),
  state: mysqlEnum("state", applicationStates).default("CLOSED").notNull(),
  publicMessage: text("publicMessage"),
  isPublished: boolean("isPublished").default(false).notNull(),
  resultsOpen: boolean("resultsOpen").default(false).notNull(),
  createdBy: int("createdBy"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const applicationSections = mysqlTable("application_sections", {
  id: int("id").autoincrement().primaryKey(),
  cycleId: int("cycleId").notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description"),
  displayOrder: int("displayOrder").default(0).notNull(),
  isEnabled: boolean("isEnabled").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const applicationQuestions = mysqlTable("application_questions", {
  id: int("id").autoincrement().primaryKey(),
  cycleId: int("cycleId").notNull(),
  sectionId: int("sectionId").notNull(),
  text: text("text").notNull(),
  type: mysqlEnum("type", questionTypes).notNull(),
  options: json("options"),
  marks: int("marks").default(0).notNull(),
  weightage: int("weightage").default(0).notNull(),
  isRequired: boolean("isRequired").default(false).notNull(),
  evaluatorVisibility: json("evaluatorVisibility"),
  aiEligible: boolean("aiEligible").default(false).notNull(),
  rubric: text("rubric"),
  correctAnswer: text("correctAnswer"),
  status: mysqlEnum("status", ["DRAFT", "PUBLISHED", "UNPUBLISHED"]).default("DRAFT").notNull(),
  displayOrder: int("displayOrder").default(0).notNull(),
  createdBy: int("createdBy"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const candidates = mysqlTable("candidates", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  phone: varchar("phone", { length: 40 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const applications = mysqlTable("applications", {
  id: int("id").autoincrement().primaryKey(),
  applicationId: varchar("applicationId", { length: 32 }).notNull().unique(),
  cycleId: int("cycleId").notNull(),
  candidateId: int("candidateId").notNull(),
  status: mysqlEnum("status", candidateStatuses).default("Draft").notNull(),
  answers: json("answers"),
  isSubmitted: boolean("isSubmitted").default(false).notNull(),
  submittedAt: timestamp("submittedAt"),
  submittedVersion: int("submittedVersion").default(1).notNull(),
  referralCode: varchar("referralCode", { length: 80 }),
  referralPerson: varchar("referralPerson", { length: 80 }),
  resultsApproved: boolean("resultsApproved").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const evaluations = mysqlTable("evaluations", {
  id: int("id").autoincrement().primaryKey(),
  applicationId: int("applicationId").notNull(),
  evaluatorId: int("evaluatorId").notNull(),
  evaluatorRole: mysqlEnum("evaluatorRole", ["Super Admin", "Founder", "FPTM", "FPTM-RamyaSree", "FPTM-Akash"]).notNull(),
  scores: json("scores"),
  totalScore: int("totalScore").default(0).notNull(),
  remarks: text("remarks"),
  isSubmitted: boolean("isSubmitted").default(false).notNull(),
  submittedAt: timestamp("submittedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const aiSignals = mysqlTable("ai_signals", {
  id: int("id").autoincrement().primaryKey(),
  applicationId: int("applicationId").notNull(),
  questionId: int("questionId").notNull(),
  signals: json("signals").notNull(),
  model: varchar("model", { length: 120 }),
  generatedAt: timestamp("generatedAt").defaultNow().notNull(),
});

export const workflowEvents = mysqlTable("workflow_events", {
  id: int("id").autoincrement().primaryKey(),
  applicationId: int("applicationId"),
  actorId: int("actorId").notNull(),
  type: varchar("type", { length: 80 }).notNull(),
  fromStatus: varchar("fromStatus", { length: 80 }),
  toStatus: varchar("toStatus", { length: 80 }),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const generatedReports = mysqlTable("generated_reports", {
  id: int("id").autoincrement().primaryKey(),
  applicationId: int("applicationId").notNull(),
  reportType: mysqlEnum("reportType", ["application_summary", "evaluation_report"]).notNull(),
  fileName: varchar("fileName", { length: 200 }).notNull(),
  fileKey: varchar("fileKey", { length: 300 }),
  generatedBy: int("generatedBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const auditLogs = mysqlTable("audit_logs", {
  id: int("id").autoincrement().primaryKey(),
  actorId: int("actorId").notNull(),
  action: varchar("action", { length: 120 }).notNull(),
  entityType: varchar("entityType", { length: 80 }).notNull(),
  entityId: varchar("entityId", { length: 80 }),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type RecruitmentCycle = typeof recruitmentCycles.$inferSelect;
export type ApplicationSection = typeof applicationSections.$inferSelect;
export type ApplicationQuestion = typeof applicationQuestions.$inferSelect;
export type Candidate = typeof candidates.$inferSelect;
export type Application = typeof applications.$inferSelect;
export type Evaluation = typeof evaluations.$inferSelect;
export type GeneratedReport = typeof generatedReports.$inferSelect;
