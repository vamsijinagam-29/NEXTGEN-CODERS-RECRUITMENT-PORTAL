import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import {
  aiSignals,
  applicationQuestions,
  applicationSections,
  applications,
  candidates,
  evaluations,
  recruitmentCycles,
  getActiveCycle,
  getApplicationById,
  getCycleForm,
  getDb,
  getEvaluationsForApplication,
  getReviewBundle,
  generatedReports,
  upsertUser,
  workflowEvents,
  listApplications,
  writeAudit,
} from "./db";
import { and, asc, desc, eq } from "drizzle-orm";
import { makeSimplePdf } from "./report";
import { applyReferralBonus, combinedScore, evaluatorDisplayNames, isEvaluationLocked, isSubmittedApplication, normalizeMobile, visibleEvaluationRecords } from "../shared/recruitment";
import { authenticateRoleLogin } from "./roleLogin";
import { sdk } from "./_core/sdk";
import { sendSubmissionConfirmation } from "./email";

const evaluatorProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  const role = ctx.user.role;
  if (!["Super Admin", "Founder", "FPTM", "FPTM-RamyaSree", "FPTM-Akash"].includes(role)) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Evaluator access required" });
  }
  return next({ ctx });
});

const adminProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.user.role !== "Super Admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Super Admin access required" });
  }
  return next({ ctx });
});

const scoreRoles = ["Founder", "FPTM", "FPTM-RamyaSree", "FPTM-Akash"] as const;

const sectionNames = [
  "Candidate Info",
  "Eligibility",
  "Academic",
  "Availability",
  "Role Preferences",
  "Skills",
  "Application Questions",
  "Assessment Questions",
  "Situational Questions",
  "Declaration",
] as const;

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
    roleLogin: publicProcedure.input(z.object({ role: z.enum(["Founder", "FPTM", "FPTM-RamyaSree", "FPTM-Akash", "Super Admin"]), username: z.string().min(1), password: z.string().min(1) })).mutation(async ({ ctx, input }) => {
      const profile = authenticateRoleLogin(input.username, input.password, input.role);
      if (!profile) throw new TRPCError({ code: "UNAUTHORIZED", message: "The username or password is incorrect." });
      await upsertUser({ openId: profile.openId, name: profile.name, email: profile.email, loginMethod: "role-login", role: profile.role, lastSignedIn: new Date() });
      const token = await sdk.createSessionToken(profile.openId, { name: profile.name });
      ctx.res.cookie(COOKIE_NAME, token, getSessionCookieOptions(ctx.req));
      return { success: true, role: profile.role, redirect: profile.role === "Super Admin" ? "/admin" : profile.role === "Founder" ? "/founder" : profile.role === "FPTM" ? "/FPTM" : profile.role === "FPTM-RamyaSree" ? "/FPTM-RamyaSree" : "/FPTM-Akash" };
    }),
  }),
  public: router({
    activeCycle: publicProcedure.query(async () => getActiveCycle()),
    form: publicProcedure.input(z.object({ cycleId: z.number().int().positive() })).query(async ({ input }) => getCycleForm(input.cycleId)),
    resultsLogin: publicProcedure.input(z.object({ applicationId: z.string().min(4), mobile: z.string().min(4) })).mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      const applicationResult = await db.select().from(applications).where(eq(applications.applicationId, input.applicationId.trim())).limit(1);
      const application = applicationResult[0];
      if (!application || !application.isSubmitted) throw new TRPCError({ code: "UNAUTHORIZED", message: "Application ID or mobile number is incorrect." });
      const candidateResult = await db.select().from(candidates).where(eq(candidates.id, application.candidateId)).limit(1);
      const candidate = candidateResult[0];
      if (!candidate || normalizeMobile(candidate.phone) !== normalizeMobile(input.mobile)) throw new TRPCError({ code: "UNAUTHORIZED", message: "Application ID or mobile number is incorrect." });
      const cycleResult = await db.select().from(recruitmentCycles).where(eq(recruitmentCycles.id, application.cycleId)).limit(1);
      const cycle = cycleResult[0];
      if (!cycle?.resultsOpen || !application.resultsApproved) throw new TRPCError({ code: "FORBIDDEN", message: "Results have not been approved and opened by the Super Admin yet." });
      const records = await getEvaluationsForApplication(application.id);
      const scoreByRole = Object.fromEntries(records.filter(record => record.isSubmitted).map(record => [record.evaluatorRole, record.totalScore]));
      const scoreDetails = applyReferralBonus(combinedScore(scoreByRole), application.referralPerson, application.referralCode);
      return { applicationId: application.applicationId, name: candidate.name, status: application.status, combinedScore: scoreDetails.finalScore, baseScore: scoreDetails.baseScore, referralBonusPercent: scoreDetails.bonusPercent, submittedEvaluators: records.filter(record => record.isSubmitted).length, message: application.status === "Selected" ? "Congratulations. You have been selected." : application.status === "Waitlisted" ? "You are currently on the waitlist." : application.status === "Not Selected" ? "Thank you for your application." : "Your application result is available." };
    }),
  }),
  application: router({
    saveDraft: publicProcedure.input(z.object({
      cycleId: z.number().int().positive(),
      name: z.string().min(2),
      email: z.string().email(),
      phone: z.string().min(4, "Mobile number is required for results login"),
      answers: z.record(z.string(), z.unknown()),
      referralCode: z.enum(["NGC@FPT\\A@yhwpjfb#", "NGC@FCT\\B@dfghjn#", "NGC@FCT\\C@zxcvbn#"]).optional(),
      referralPerson: z.enum(["VAMSI JINAGAM", "RAMYASREE", "AKASH", "TM1", "TM2", "TM3", "TM4"]).optional(),
      applicationId: z.number().int().positive().optional(),
    }).refine(input => (!input.referralCode && !input.referralPerson) || (!!input.referralCode && !!input.referralPerson), { message: "Choose both a referral code and referral person." })).mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      if (input.applicationId) {
        const existing = await getApplicationById(input.applicationId);
        if (!existing || existing.isSubmitted) throw new TRPCError({ code: "BAD_REQUEST", message: "This application is locked." });
        await db.update(candidates).set({ name: input.name, email: input.email, phone: input.phone }).where(eq(candidates.id, existing.candidateId));
        await db.update(applications).set({ answers: input.answers, referralCode: input.referralCode, referralPerson: input.referralPerson }).where(eq(applications.id, input.applicationId));
        return { id: input.applicationId, applicationId: existing.applicationId, status: existing.status };
      }
      const candidate = await db.insert(candidates).values({ name: input.name, email: input.email, phone: input.phone }).$returningId();
      const candidateId = candidate[0]?.id;
      if (!candidateId) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Candidate could not be created" });
      const year = new Date().getFullYear();
      const count = await db.select({ id: applications.id }).from(applications).where(eq(applications.cycleId, input.cycleId));
      const applicationCode = `NGC-CORE-${year}-${String(count.length + 1).padStart(3, "0")}`;
      const created = await db.insert(applications).values({ applicationId: applicationCode, cycleId: input.cycleId, candidateId, answers: input.answers, referralCode: input.referralCode, referralPerson: input.referralPerson }).$returningId();
      return { id: created[0]?.id, applicationId: applicationCode, status: "Draft" as const };
    }),
    submit: publicProcedure.input(z.object({ applicationId: z.number().int().positive() })).mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      const application = await getApplicationById(input.applicationId);
      if (!application || application.isSubmitted) throw new TRPCError({ code: "BAD_REQUEST", message: "Application is already locked or unavailable." });
      const candidateResult = await db.select().from(candidates).where(eq(candidates.id, application.candidateId)).limit(1);
      if (!candidateResult[0]?.phone || normalizeMobile(candidateResult[0].phone).length < 4) throw new TRPCError({ code: "BAD_REQUEST", message: "Add a mobile number before submitting so you can access results later." });
      const cycle = await db.select().from(recruitmentCycles).where(eq(recruitmentCycles.id, application.cycleId)).limit(1);
      if (cycle[0]?.state !== "OPEN") throw new TRPCError({ code: "FORBIDDEN", message: "Applications are not currently open." });
      await db.update(applications).set({ isSubmitted: true, submittedAt: new Date(), status: "Submitted", submittedVersion: application.submittedVersion + 1 }).where(eq(applications.id, input.applicationId));
      let emailSent = false;
      try {
        if (candidateResult[0].email) {
          const configuredForm = await getCycleForm(application.cycleId);
          const storedAnswers = ((application.answers as Record<string, unknown>) ?? {});
          const labeledAnswers = Object.fromEntries(Object.entries(storedAnswers).map(([questionId, answer]) => [configuredForm.questions.find(question => String(question.id) === questionId)?.text ?? questionId, answer]));
          await sendSubmissionConfirmation({ to: candidateResult[0].email, name: candidateResult[0].name, applicationId: application.applicationId, mobile: candidateResult[0].phone, answers: labeledAnswers, referralCode: application.referralCode, referralPerson: application.referralPerson });
          emailSent = true;
        }
      } catch (error) {
        console.error("[Email] Failed to send application confirmation", error);
      }
      return { success: true, applicationId: application.applicationId, emailSent };
    }),
  }),
  evaluator: router({
    listApplications: evaluatorProcedure.query(async () => listApplications()),
    getApplication: evaluatorProcedure.input(z.object({ id: z.number().int().positive(), evaluatorRole: z.enum(["Founder", "FPTM", "FPTM-RamyaSree", "FPTM-Akash"]).optional() })).query(async ({ ctx, input }) => {
      const bundle = await getReviewBundle(input.id);
      if (!bundle) throw new TRPCError({ code: "NOT_FOUND", message: "Application not found" });
      if (!isSubmittedApplication(bundle.application)) throw new TRPCError({ code: "BAD_REQUEST", message: "This application is still a draft and is not ready for review." });
      const requestedRole = input.evaluatorRole ?? (ctx.user.role === "Super Admin" ? undefined : ctx.user.role);
      const ownEvaluation = requestedRole ? bundle.evaluations.find(evaluation => evaluation.evaluatorRole === requestedRole && (ctx.user.role === "Super Admin" || evaluation.evaluatorId === ctx.user.id)) ?? null : bundle.evaluations.find(evaluation => evaluation.evaluatorId === ctx.user.id) ?? null;
      const visibleEvaluations = ctx.user.role === "Super Admin" ? bundle.evaluations : bundle.evaluations.filter(evaluation => evaluation.evaluatorRole === requestedRole && evaluation.evaluatorId === ctx.user.id);
      return { ...bundle, evaluations: visibleEvaluations, ownEvaluation };
    }),
    combinedScore: evaluatorProcedure.input(z.object({ applicationId: z.number().int().positive() })).query(async ({ input }) => {
      const records = await getEvaluationsForApplication(input.applicationId);
      const scores = Object.fromEntries(records.map(record => [record.evaluatorRole, record.totalScore]));
      return { score: combinedScore(scores), submittedEvaluators: records.filter(record => record.isSubmitted).length, weights: { Founder: 25, FPTM: 25, "FPTM-RamyaSree": 25, "FPTM-Akash": 25 } };
    }),
    saveEvaluation: evaluatorProcedure.input(z.object({
      applicationId: z.number().int().positive(),
      scores: z.record(z.string(), z.number().min(0)),
      totalScore: z.number().min(0).max(100),
      remarks: z.string().max(5000).optional(),
      submit: z.boolean().default(false),
      evaluatorRole: z.enum(["Founder", "FPTM", "FPTM-RamyaSree", "FPTM-Akash"]).optional(),
    })).mutation(async ({ ctx, input }) => {
      const evaluatorRole = (input.evaluatorRole ?? (ctx.user.role === "Super Admin" ? undefined : ctx.user.role)) as typeof scoreRoles[number] | undefined;
      if (!evaluatorRole || !scoreRoles.includes(evaluatorRole as typeof scoreRoles[number])) throw new TRPCError({ code: "FORBIDDEN", message: "Choose an evaluator role before scoring." });
      if (ctx.user.role !== "Super Admin" && evaluatorRole !== ctx.user.role) throw new TRPCError({ code: "FORBIDDEN", message: "You can only score under your assigned evaluator role." });
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      const application = await getApplicationById(input.applicationId);
      if (!isSubmittedApplication(application)) throw new TRPCError({ code: "BAD_REQUEST", message: "Only submitted applications can be evaluated." });
      const existing = await db.select().from(evaluations).where(and(eq(evaluations.applicationId, input.applicationId), eq(evaluations.evaluatorId, ctx.user.id), eq(evaluations.evaluatorRole, evaluatorRole))).limit(1);
      if (isEvaluationLocked(existing[0])) throw new TRPCError({ code: "BAD_REQUEST", message: "Your evaluation is already submitted and locked." });
      const payload = { scores: input.scores, totalScore: Math.round(input.totalScore), remarks: input.remarks, isSubmitted: input.submit, submittedAt: input.submit ? new Date() : undefined };
      if (existing[0]) await db.update(evaluations).set(payload).where(eq(evaluations.id, existing[0].id));
      else await db.insert(evaluations).values({ applicationId: input.applicationId, evaluatorId: ctx.user.id, evaluatorRole, ...payload });
      await writeAudit(ctx.user.id, input.submit ? "evaluation.submitted" : "evaluation.saved", "evaluation", String(input.applicationId));
      return { success: true };
    }),
  }),
  admin: router({
    overview: adminProcedure.query(async () => {
      const [cycle, allApplications] = await Promise.all([getActiveCycle(), listApplications()]);
      return { cycle, applications: allApplications, evaluatorWeights: { Founder: 25, "FPTM-RamyaSree": 25, "FPTM-Akash": 25, "Super Admin": 25 } };
    }),
    setCycleState: adminProcedure.input(z.object({ cycleId: z.number().int().positive(), state: z.enum(["CLOSED", "PREVIEW", "OPEN", "PAUSED", "ARCHIVED"]), publicMessage: z.string().optional() })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      await db.update(recruitmentCycles).set({ state: input.state, publicMessage: input.publicMessage, isPublished: input.state === "OPEN" }).where(eq(recruitmentCycles.id, input.cycleId));
      await writeAudit(ctx.user.id, "cycle.state_changed", "recruitment_cycle", String(input.cycleId), input);
      return { success: true };
    }),
    createCycle: adminProcedure.input(z.object({ name: z.string().min(2), year: z.number().int().min(2026) })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      const created = await db.insert(recruitmentCycles).values({ name: input.name, year: input.year, createdBy: ctx.user.id }).$returningId();
      const cycleId = created[0]?.id;
      if (cycleId) {
        await db.insert(applicationSections).values(sectionNames.map((name, index) => ({ cycleId, name, displayOrder: index })));
        await writeAudit(ctx.user.id, "cycle.created", "recruitment_cycle", String(cycleId));
      }
      return { id: cycleId };
    }),
    listSections: adminProcedure.input(z.object({ cycleId: z.number().int().positive() })).query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(applicationSections).where(eq(applicationSections.cycleId, input.cycleId)).orderBy(applicationSections.displayOrder);
    }),
    listQuestions: adminProcedure.input(z.object({ cycleId: z.number().int().positive() })).query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(applicationQuestions).where(eq(applicationQuestions.cycleId, input.cycleId)).orderBy(desc(applicationQuestions.updatedAt));
    }),
    createQuestion: adminProcedure.input(z.object({ cycleId: z.number().int().positive(), sectionId: z.number().int().positive(), text: z.string().min(5), type: z.enum(["short_answer", "long_answer", "paragraph", "multiple_choice", "multiple_select", "yes_no", "rating", "numeric", "date", "dropdown"]), marks: z.number().int().min(0), weightage: z.number().int().min(0), isRequired: z.boolean(), aiEligible: z.boolean(), rubric: z.string().optional(), options: z.array(z.string()).optional() })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      const created = await db.insert(applicationQuestions).values({ ...input, options: input.options, createdBy: ctx.user.id }).$returningId();
      await writeAudit(ctx.user.id, "question.created", "application_question", String(created[0]?.id));
      return { id: created[0]?.id };
    }),
    updateQuestion: adminProcedure.input(z.object({ id: z.number().int().positive(), sectionId: z.number().int().positive(), text: z.string().min(5), type: z.enum(["short_answer", "long_answer", "paragraph", "multiple_choice", "multiple_select", "yes_no", "rating", "numeric", "date", "dropdown"]), marks: z.number().int().min(0), weightage: z.number().int().min(0), isRequired: z.boolean(), aiEligible: z.boolean(), rubric: z.string().optional(), options: z.array(z.string()).optional() })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      const { id, ...values } = input;
      await db.update(applicationQuestions).set({ ...values, options: values.options }).where(eq(applicationQuestions.id, id));
      await writeAudit(ctx.user.id, "question.updated", "application_question", String(id));
      return { success: true };
    }),
    setQuestionStatus: adminProcedure.input(z.object({ id: z.number().int().positive(), status: z.enum(["DRAFT", "PUBLISHED", "UNPUBLISHED"]) })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      await db.update(applicationQuestions).set({ status: input.status }).where(eq(applicationQuestions.id, input.id));
      await writeAudit(ctx.user.id, "question.status_changed", "application_question", String(input.id), input);
      return { success: true };
    }),
    deleteQuestion: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      await db.delete(applicationQuestions).where(eq(applicationQuestions.id, input.id));
      await writeAudit(ctx.user.id, "question.deleted", "application_question", String(input.id));
      return { success: true };
    }),
    exportEvaluations: adminProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return { fileName: "nextgen-coders-evaluations.csv", content: "Application ID,Evaluator Role,Score,Submitted\\n", contentType: "text/csv" };
      const rows = await db.select().from(evaluations).orderBy(desc(evaluations.updatedAt));
      const csv = ["Application ID,Evaluator Role,Score,Submitted", ...rows.map(row => [row.applicationId, row.evaluatorRole, row.totalScore, row.isSubmitted ? "Yes" : "No"].map(value => `"${String(value).replace(/"/g, '""')}"`).join(","))].join("\\n");
      await writeAudit(ctx.user.id, "evaluations.exported", "evaluation");
      return { fileName: "nextgen-coders-evaluations.csv", content: csv, contentType: "text/csv" };
    }),
    exportApplications: adminProcedure.query(async ({ ctx }) => {
      const rows = await listApplications();
      const csv = ["Application ID,Status,Submitted,Updated", ...rows.map(row => [row.applicationId, row.status, row.isSubmitted ? "Yes" : "No", row.updatedAt.toISOString()].map(value => `"${String(value).replace(/"/g, '""')}"`).join(","))].join("\\n");
      await writeAudit(ctx.user.id, "applications.exported", "application");
      return { fileName: "nextgen-coders-applications.csv", content: csv, contentType: "text/csv" };
    }),
    listAuditLogs: adminProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      const { auditLogs } = await import("./db");
      return db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
    }),
    setResultsState: adminProcedure.input(z.object({ cycleId: z.number().int().positive(), open: z.boolean() })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      await db.update(recruitmentCycles).set({ resultsOpen: input.open }).where(eq(recruitmentCycles.id, input.cycleId));
      await writeAudit(ctx.user.id, input.open ? "results.opened" : "results.locked", "recruitment_cycle", String(input.cycleId));
      return { success: true, open: input.open };
    }),
    results: adminProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      const rows = await db.select().from(applications).orderBy(desc(applications.updatedAt));
      const evaluationRows = await db.select().from(evaluations).where(eq(evaluations.isSubmitted, true));
      return rows.filter(row => row.isSubmitted).map(application => {
        const evaluationsForApplication = evaluationRows.filter(evaluation => evaluation.applicationId === application.id);
        const scoreByRole = Object.fromEntries(evaluationsForApplication.map(evaluation => [evaluation.evaluatorRole, evaluation.totalScore]));
        const scoreDetails = applyReferralBonus(combinedScore(scoreByRole), application.referralPerson, application.referralCode);
        return { application, evaluations: evaluationsForApplication.map(evaluation => ({ ...evaluation, displayName: evaluatorDisplayNames[evaluation.evaluatorRole] })), finalScore: scoreDetails.finalScore, baseScore: scoreDetails.baseScore, referralBonusPercent: scoreDetails.bonusPercent, automaticDecision: scoreDetails.decision, resultsApproved: application.resultsApproved };
      });
    }),
    approveResult: adminProcedure.input(z.object({ applicationId: z.number().int().positive(), approved: z.boolean() })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      const evaluationsForApplication = await db.select().from(evaluations).where(eq(evaluations.applicationId, input.applicationId));
      const scoreByRole = Object.fromEntries(evaluationsForApplication.filter(evaluation => evaluation.isSubmitted).map(evaluation => [evaluation.evaluatorRole, evaluation.totalScore]));
      const applicationResult = await db.select().from(applications).where(eq(applications.id, input.applicationId)).limit(1);
      const application = applicationResult[0];
      if (!application) throw new TRPCError({ code: "NOT_FOUND", message: "Application not found" });
      const scoreDetails = applyReferralBonus(combinedScore(scoreByRole), application.referralPerson, application.referralCode);
      await db.update(applications).set({ resultsApproved: input.approved, status: input.approved ? scoreDetails.decision : "Under Review" }).where(eq(applications.id, input.applicationId));
      await writeAudit(ctx.user.id, input.approved ? "results.approved" : "results.unapproved", "application", String(input.applicationId), { finalScore: scoreDetails.finalScore, baseScore: scoreDetails.baseScore, bonusPercent: scoreDetails.bonusPercent, decision: scoreDetails.decision });
      return { success: true, approved: input.approved, finalScore: scoreDetails.finalScore, baseScore: scoreDetails.baseScore, bonusPercent: scoreDetails.bonusPercent, decision: scoreDetails.decision };
    }),
    updateCandidateStatus: adminProcedure.input(z.object({ applicationId: z.number().int().positive(), status: z.enum(["Draft", "Submitted", "Under Review", "Shortlisted", "Interview Scheduled", "Interview Completed", "Project Required", "Project Completed", "Selected", "Waitlisted", "Not Selected", "Hold", "Withdrawn", "Archived"]) })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      await db.update(applications).set({ status: input.status }).where(eq(applications.id, input.applicationId));
      await writeAudit(ctx.user.id, "application.status_changed", "application", String(input.applicationId), input);
      return { success: true };
    }),
    deleteApplication: adminProcedure.input(z.object({ applicationId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      const applicationResult = await db.select().from(applications).where(eq(applications.id, input.applicationId)).limit(1);
      const application = applicationResult[0];
      if (!application) throw new TRPCError({ code: "NOT_FOUND", message: "Application not found" });
      const cycleResult = await db.select().from(recruitmentCycles).where(eq(recruitmentCycles.id, application.cycleId)).limit(1);
      const cycle = cycleResult[0];
      await db.delete(evaluations).where(eq(evaluations.applicationId, application.id));
      await db.delete(aiSignals).where(eq(aiSignals.applicationId, application.id));
      await db.delete(generatedReports).where(eq(generatedReports.applicationId, application.id));
      await db.delete(workflowEvents).where(eq(workflowEvents.applicationId, application.id));
      await db.delete(applications).where(eq(applications.id, application.id));
      await db.delete(candidates).where(eq(candidates.id, application.candidateId));
      if (cycle) {
        const remaining = await db.select().from(applications).where(eq(applications.cycleId, cycle.id)).orderBy(asc(applications.id));
        for (const row of remaining) await db.update(applications).set({ applicationId: `NGC-TEMP-${row.id}-${Date.now()}` }).where(eq(applications.id, row.id));
        for (let index = 0; index < remaining.length; index += 1) { const row = remaining[index]; await db.update(applications).set({ applicationId: `NGC-CORE-${cycle.year}-${String(index + 1).padStart(3, "0")}` }).where(eq(applications.id, row.id)); }
      }
      await writeAudit(ctx.user.id, "application.deleted", "application", String(application.id), { previousApplicationId: application.applicationId, cycleId: application.cycleId });
      return { success: true, removedApplicationId: application.applicationId, remainingCount: cycle ? (await db.select().from(applications).where(eq(applications.cycleId, cycle.id))).length : 0 };
    }),
  }),
  reports: router({
    generate: adminProcedure.input(z.object({ applicationId: z.number().int().positive(), reportType: z.enum(["application_summary", "evaluation_report"]) })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      const application = await getApplicationById(input.applicationId);
      if (!application) throw new TRPCError({ code: "NOT_FOUND", message: "Application not found" });
      const evaluations = await getEvaluationsForApplication(input.applicationId);
      const fileName = `${application.applicationId}-${input.reportType}.pdf`;
      const lines = [
        `Application ID: ${application.applicationId}`,
        `Status: ${application.status}`,
        `Submitted: ${application.isSubmitted ? "Yes" : "No"}`,
        `Report type: ${input.reportType}`,
        `Evaluator records: ${evaluations.length}`,
        "AI analysis is assistive only and is not the sole basis for selection.",
      ];
      const content = makeSimplePdf(input.reportType === "application_summary" ? "NextGen Coders Application Summary" : "NextGen Coders Evaluation Report", lines);
      await db.insert(generatedReports).values({ applicationId: input.applicationId, reportType: input.reportType, fileName, generatedBy: ctx.user.id });
      await writeAudit(ctx.user.id, "report.generated", "generated_report", fileName, { applicationId: input.applicationId, reportType: input.reportType });
      return { fileName, content, contentType: "application/pdf" };
    }),
  }),
});

export type AppRouter = typeof appRouter;
