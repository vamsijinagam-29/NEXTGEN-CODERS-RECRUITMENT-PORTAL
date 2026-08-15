import { describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const sendSubmissionConfirmation = vi.fn(async () => undefined);
const getApplicationById = vi.fn(async () => ({ id: 7, applicationId: "NGC-CORE-2026-007", candidateId: 9, cycleId: 3, isSubmitted: false, submittedVersion: 0, answers: { "12": "I build useful tools." }, referralCode: "NGC@FPT\\A@yhwpjfb#", referralPerson: "VAMSI JINAGAM" }));
const getCycleForm = vi.fn(async () => ({ questions: [{ id: 12, text: "Why NextGen?" }], sections: [] }));
const selectResults: unknown[][] = [
  [{ id: 9, name: "Candidate", email: "candidate@example.com", phone: "7993973091" }],
  [{ id: 3, state: "OPEN" }],
];
const update = vi.fn(() => ({ set: vi.fn(() => ({ where: vi.fn(async () => undefined) })) }));
const fakeDb = { select: () => ({ from: () => ({ where: () => ({ limit: async () => selectResults.shift() ?? [] }) }) }), update };
vi.mock("./email", () => ({ sendSubmissionConfirmation }));
vi.mock("./db", async () => ({ ...(await vi.importActual<typeof import("./db")>("./db")), getApplicationById, getCycleForm, getDb: vi.fn(async () => fakeDb) }));
const { appRouter } = await import("./routers");

function contextFor(): TrpcContext {
  return { user: null, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: {} as TrpcContext["res"] };
}

describe("application.submit email", () => {
  it("sends the full labeled form and results credentials after locking submission", async () => {
    const caller = appRouter.createCaller(contextFor());
    const result = await caller.application.submit({ applicationId: 7 });
    expect(result).toMatchObject({ success: true, applicationId: "NGC-CORE-2026-007", emailSent: true });
    expect(sendSubmissionConfirmation).toHaveBeenCalledWith(expect.objectContaining({ to: "candidate@example.com", applicationId: "NGC-CORE-2026-007", mobile: "7993973091", referralPerson: "VAMSI JINAGAM", answers: { "Why NextGen?": "I build useful tools." } }));
  });
});
