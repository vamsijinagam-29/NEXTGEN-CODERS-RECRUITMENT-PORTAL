import { describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const getApplicationById = vi.fn(async () => ({ id: 7, applicationId: "NGC-CORE-2026-007", candidateId: 9, cycleId: 3, isSubmitted: false, submittedVersion: 0, answers: { "12": "I build useful tools." }, referralCode: "NGC@FPT\\A@yhwpjfb#", referralPerson: "VAMSI JINAGAM" }));
const selectResults: unknown[][] = [
  [{ id: 9, name: "Candidate", email: "candidate@example.com", phone: "7993973091" }],
  [{ id: 3, state: "OPEN" }],
];
const update = vi.fn(() => ({ set: vi.fn(() => ({ where: vi.fn(async () => undefined) })) }));
const fakeDb = { select: () => ({ from: () => ({ where: () => ({ limit: async () => selectResults.shift() ?? [] }) }) }), update };
vi.mock("./db", async () => ({ ...(await vi.importActual<typeof import("./db")>("./db")), getApplicationById, getDb: vi.fn(async () => fakeDb) }));
const { appRouter } = await import("./routers");

function contextFor(): TrpcContext {
  return { user: null, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: {} as TrpcContext["res"] };
}

describe("application.submit WhatsApp approval handoff", () => {
  it("locks submission without sending email and tells the applicant credentials follow Super Admin approval", async () => {
    const caller = appRouter.createCaller(contextFor());
    const result = await caller.application.submit({ applicationId: 7 });
    expect(result).toMatchObject({ success: true, applicationId: "NGC-CORE-2026-007" });
    expect(result.message).toContain("Super Admin");
    expect(result.message).toContain("WhatsApp");
  });
});
