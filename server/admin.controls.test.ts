import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";
import { evaluatorDisplayNames, isEvaluationLocked, isSubmittedApplication, normalizeMobile, visibleEvaluationRecords } from "../shared/recruitment";

const operations: Array<{ action: string; values?: unknown }> = [];
const selectResults: unknown[][] = [];

const fakeDb = {
  insert: (table: unknown) => ({
    values: (values: unknown) => {
      operations.push({ action: "insert", values });
      return { $returningId: async () => [{ id: 1 }] };
    },
  }),
  update: (table: unknown) => ({
    set: (values: unknown) => ({
      where: async () => {
        operations.push({ action: "update", values });
        return [];
      },
    }),
  }),
  delete: (table: unknown) => ({
    where: async () => {
      operations.push({ action: "delete" });
      return [];
    },
  }),
  select: () => {
    const result = selectResults.shift() ?? [];
    const query = Object.assign([...result], { limit: async () => result, orderBy: async () => result });
    return {
      from: () => ({
        where: () => query,
        orderBy: async () => result,
      }),
    };
  },
};

vi.mock("./db", async () => {
  const actual = await vi.importActual<typeof import("./db")>("./db");
  return {
    ...actual,
    getDb: vi.fn(async () => fakeDb),
    writeAudit: vi.fn(async () => undefined),
  };
});

const { appRouter } = await import("./routers");

function contextFor(role: "Super Admin" | "Founder" | "FPTM" | "FPTM-RamyaSree" | "FPTM-Akash" | "user"): TrpcContext {
  return {
    user: {
      id: 7,
      openId: "admin-test",
      name: "Admin Test",
      email: "admin@example.com",
      loginMethod: "test",
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

const questionInput = {
  cycleId: 1,
  sectionId: 1,
  text: "What would you contribute to the Core Team?",
  type: "long_answer" as const,
  marks: 10,
  weightage: 20,
  isRequired: true,
  aiEligible: false,
  rubric: "Specific and thoughtful contribution plan.",
  options: [],
};

describe("Super Admin controls", () => {
  beforeEach(() => { operations.splice(0, operations.length); selectResults.splice(0, selectResults.length); });

  it("creates, updates, publishes, and removes an application question", async () => {
    const caller = appRouter.createCaller(contextFor("Super Admin"));

    await expect(caller.admin.createQuestion(questionInput)).resolves.toEqual({ id: 1 });
    await expect(caller.admin.updateQuestion({ id: 1, ...questionInput, text: "Updated contribution question?" })).resolves.toEqual({ success: true });
    await expect(caller.admin.setQuestionStatus({ id: 1, status: "PUBLISHED" })).resolves.toEqual({ success: true });
    await expect(caller.admin.deleteQuestion({ id: 1 })).resolves.toEqual({ success: true });

    expect(operations.map(operation => operation.action)).toEqual(["insert", "update", "update", "delete"]);
  });

  it("supports every application availability state through the protected cycle control", async () => {
    const caller = appRouter.createCaller(contextFor("Super Admin"));
    await expect(caller.admin.createCycle({ name: "Core Team Recruitment", year: 2026 })).resolves.toEqual({ id: 1 });

    for (const state of ["OPEN", "PAUSED", "CLOSED", "PREVIEW", "ARCHIVED"] as const) {
      await expect(caller.admin.setCycleState({ cycleId: 1, state })).resolves.toEqual({ success: true });
    }

    expect(operations.filter(operation => operation.action === "update")).toHaveLength(5);
  });

  it("accepts all four evaluator roles and requires an explicit role for Super Admin", async () => {
    for (const role of ["Founder", "FPTM", "FPTM-RamyaSree", "FPTM-Akash"] as const) {
      selectResults.length = 0;
      selectResults.push([{ id: 21, isSubmitted: false, submittedVersion: 0 }]);
      const caller = appRouter.createCaller(contextFor(role));
      await expect(caller.evaluator.saveEvaluation({ applicationId: 21, scores: { "4": 8 }, totalScore: 80, submit: false })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    }
    const superAdmin = appRouter.createCaller(contextFor("Super Admin"));
    await expect(superAdmin.evaluator.saveEvaluation({ applicationId: 21, scores: { "4": 8 }, totalScore: 80, submit: false })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("accepts each explicit evaluator role for Super Admin before application-state validation", async () => {
    const superAdmin = appRouter.createCaller(contextFor("Super Admin"));
    for (const evaluatorRole of ["Founder", "FPTM", "FPTM-RamyaSree", "FPTM-Akash"] as const) {
      selectResults.length = 0;
      selectResults.push([{ id: 21, isSubmitted: false, submittedVersion: 0 }]);
      await expect(superAdmin.evaluator.saveEvaluation({ applicationId: 21, scores: { "4": 8 }, totalScore: 80, submit: false, evaluatorRole })).rejects.not.toMatchObject({ code: "FORBIDDEN" });
    }
  });

  it("keeps Super Admin read-only when no evaluator role is selected", async () => {
    const superAdmin = appRouter.createCaller(contextFor("Super Admin"));
    await expect(superAdmin.evaluator.saveEvaluation({ applicationId: 21, scores: { "4": 8 }, totalScore: 80, submit: false })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("rejects an invalid evaluator role payload", async () => {
    const superAdmin = appRouter.createCaller(contextFor("Super Admin"));
    await expect(superAdmin.evaluator.saveEvaluation({ applicationId: 21, scores: { "4": 8 }, totalScore: 80, submit: false, evaluatorRole: "Unknown" as never })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("rejects scoring an unsubmitted application", async () => {
    selectResults.push([{ id: 21, isSubmitted: false, submittedVersion: 0 }]);
    const caller = appRouter.createCaller(contextFor("FPTM"));
    await expect(caller.evaluator.saveEvaluation({ applicationId: 21, scores: { "4": 8 }, totalScore: 80, submit: false })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("rejects edits after an evaluator has submitted and locked a review", async () => {
    selectResults.push(
      [{ id: 21, isSubmitted: true, submittedVersion: 1 }],
      [{ id: 14, applicationId: 21, evaluatorId: 7, isSubmitted: true }],
    );
    const caller = appRouter.createCaller(contextFor("FPTM"));
    await expect(caller.evaluator.saveEvaluation({ applicationId: 21, scores: { "4": 9 }, totalScore: 90, submit: false })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("validates and persists referral code and person together", async () => {
    const caller = appRouter.createCaller(contextFor("user"));
    selectResults.push([]);
    await expect(caller.application.saveDraft({ cycleId: 1, name: "Candidate One", email: "candidate@example.com", phone: "9876543210", answers: {}, referralCode: "NGC@FPT\\A@yhwpjfb#", referralPerson: "VAMSI JINAGAM" })).resolves.toMatchObject({ applicationId: "NGC-CORE-2026-001" });
    expect(operations.filter(operation => operation.action === "insert").find(operation => typeof operation.values === "object" && operation.values !== null && "referralCode" in operation.values)?.values).toMatchObject({ referralCode: "NGC@FPT\\A@yhwpjfb#", referralPerson: "VAMSI JINAGAM" });
    await expect(caller.application.saveDraft({ cycleId: 1, name: "Candidate One", email: "candidate@example.com", phone: "9876543210", answers: {}, referralCode: "NGC@FPT\\A@yhwpjfb#" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("approves the automatic score-band decision for candidate results", async () => {
    selectResults.push([
      { evaluatorRole: "Founder", totalScore: 95, isSubmitted: true },
      { evaluatorRole: "FPTM", totalScore: 92, isSubmitted: true },
      { evaluatorRole: "FPTM-RamyaSree", totalScore: 90, isSubmitted: true },
      { evaluatorRole: "FPTM-Akash", totalScore: 95, isSubmitted: true },
    ], [{ id: 21, referralPerson: "VAMSI JINAGAM", referralCode: "NGC@FPT\\A@yhwpjfb#" }]);
    const caller = appRouter.createCaller(contextFor("Super Admin"));
    await expect(caller.admin.approveResult({ applicationId: 21, approved: true })).resolves.toMatchObject({ approved: true, decision: "Selected", finalScore: 98 });
    expect(operations.find(operation => operation.action === "update")?.values).toMatchObject({ resultsApproved: true, status: "Selected" });
  });

  it("removes a candidate and renumbers the remaining applications contiguously", async () => {
    selectResults.push(
      [{ id: 2, applicationId: "NGC-CORE-2026-002", cycleId: 1, candidateId: 20, isSubmitted: true, status: "Submitted" }],
      [{ id: 1, year: 2026 }],
      [{ id: 3, applicationId: "NGC-CORE-2026-003", cycleId: 1, candidateId: 30, isSubmitted: true, status: "Submitted" }, { id: 4, applicationId: "NGC-CORE-2026-004", cycleId: 1, candidateId: 40, isSubmitted: true, status: "Submitted" }],
      [{ id: 3 }, { id: 4 }],
    );
    const caller = appRouter.createCaller(contextFor("Super Admin"));
    await expect(caller.admin.deleteApplication({ applicationId: 2 })).resolves.toMatchObject({ success: true, removedApplicationId: "NGC-CORE-2026-002", remainingCount: 2 });
    const renumbered = operations.filter(operation => operation.action === "update").map(operation => (operation.values as { applicationId?: string }).applicationId).filter(Boolean);
    expect(renumbered[0]).toMatch(/^NGC-TEMP-3-/);
    expect(renumbered[1]).toMatch(/^NGC-TEMP-4-/);
    expect(renumbered.slice(2)).toEqual(["NGC-CORE-2026-001", "NGC-CORE-2026-002"]);
  });

  it("rejects candidate removal for non-Super Admin users", async () => {
    const caller = appRouter.createCaller(contextFor("Founder"));
    await expect(caller.admin.deleteApplication({ applicationId: 2 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("lists submitted result records and changes candidate decisions", async () => {
    selectResults.push(
      [{ id: 21, applicationId: "NGC-CORE-2026-021", candidateId: 9, isSubmitted: true, status: "Submitted" }],
      [{ applicationId: 21, evaluatorRole: "Founder", totalScore: 80, isSubmitted: true }],
      [{ id: 9, name: "Candidate One", phone: "9876543210", email: "candidate@example.com" }],
    );
    const caller = appRouter.createCaller(contextFor("Super Admin"));
    const listed = await caller.admin.results();
    expect(listed[0]?.application.applicationId).toBe("NGC-CORE-2026-021");
    expect(listed[0]?.evaluations[0]?.displayName).toBe("Vamsi Jinagam");
    expect(listed[0]?.candidatePhone).toBe("9876543210");
    await expect(caller.admin.updateCandidateStatus({ applicationId: 21, status: "Selected" })).resolves.toEqual({ success: true });
    await expect(caller.admin.updateCandidateStatus({ applicationId: 21, status: "Waitlisted" })).resolves.toEqual({ success: true });
  });

  it("lets Super Admin open and lock candidate results", async () => {
    const caller = appRouter.createCaller(contextFor("Super Admin"));
    await expect(caller.admin.setResultsState({ cycleId: 1, open: true })).resolves.toMatchObject({ success: true, open: true });
    await expect(caller.admin.setResultsState({ cycleId: 1, open: false })).resolves.toMatchObject({ success: true, open: false });
  });

  it("allows candidate results login only when results are open", async () => {
    const caller = appRouter.createCaller(contextFor("user"));
    selectResults.push(
      [{ id: 21, applicationId: "NGC-CORE-2026-021", cycleId: 1, candidateId: 9, isSubmitted: true, status: "Selected", resultsApproved: true }],
      [{ id: 9, name: "Candidate One", phone: "+91 98765-43210" }],
      [{ id: 1, resultsOpen: true }],
      [{ evaluatorRole: "Founder", totalScore: 80, isSubmitted: true }],
    );
    const result = await caller.public.resultsLogin({ applicationId: "NGC-CORE-2026-021", mobile: "9876543210" });
    expect(result).toMatchObject({ applicationId: "NGC-CORE-2026-021", name: "Candidate One", status: "Selected" });

    selectResults.length = 0;
    selectResults.push(
      [{ id: 21, applicationId: "NGC-CORE-2026-021", cycleId: 1, candidateId: 9, isSubmitted: true, status: "Selected", resultsApproved: true }],
      [{ id: 9, name: "Candidate One", phone: "9876543210" }],
      [{ id: 1, resultsOpen: false }],
    );
    await expect(caller.public.resultsLogin({ applicationId: "NGC-CORE-2026-021", mobile: "9876543210" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("keeps the requested evaluator names and candidate login normalization aligned", () => {
    expect(evaluatorDisplayNames.Founder).toBe("Vamsi Jinagam");
    expect(evaluatorDisplayNames["FPTM-RamyaSree"]).toBe("Ramya Sree");
    expect(evaluatorDisplayNames["FPTM-Akash"]).toBe("Akash");
    expect(evaluatorDisplayNames["Super Admin"]).toBe("Vamsi Jinagam");
    expect(normalizeMobile("+91 98765-43210")).toBe("9876543210");
  });

  it("keeps the shared draft and lock predicates aligned", () => {
    expect(isSubmittedApplication({ isSubmitted: false })).toBe(false);
    expect(isSubmittedApplication({ isSubmitted: true })).toBe(true);
    expect(isEvaluationLocked({ isSubmitted: false })).toBe(false);
    expect(isEvaluationLocked({ isSubmitted: true })).toBe(true);
  });

  it("hides another evaluator's unfinished draft while preserving submitted scores", () => {
    const visible = visibleEvaluationRecords([
      { evaluatorId: 7, isSubmitted: false, scores: { "4": 8 } },
      { evaluatorId: 8, isSubmitted: false, scores: { "4": 6 } },
      { evaluatorId: 9, isSubmitted: true, scores: { "4": 9 } },
    ], 7);
    expect(visible).toHaveLength(2);
    expect(visible.find(record => record.evaluatorId === 7)?.scores).toEqual({ "4": 8 });
    expect(visible.find(record => record.evaluatorId === 8)).toBeUndefined();
    expect(visible.find(record => record.evaluatorId === 9)?.scores).toEqual({ "4": 9 });
  });

  it("rejects question, cycle, and review controls for non-Super Admin users", async () => {
    const caller = appRouter.createCaller(contextFor("user"));
    await expect(caller.admin.createQuestion(questionInput)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.admin.setCycleState({ cycleId: 1, state: "OPEN" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.evaluator.getApplication({ id: 21 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
