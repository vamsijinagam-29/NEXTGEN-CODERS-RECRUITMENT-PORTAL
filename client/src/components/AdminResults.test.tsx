import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it, vi } from "vitest";

const resultRow = {
  application: { id: 21, applicationId: "NGC-CORE-2026-021", status: "Selected", referralCode: null, referralPerson: null },
  candidateName: "Candidate One",
  candidatePhone: "9876543210",
  evaluations: [],
  finalScore: 92,
  baseScore: 92,
  referralBonusPercent: 0,
  automaticDecision: "Selected",
  resultsApproved: true,
};

vi.mock("@/lib/trpc", () => ({
  trpc: {
    admin: {
      results: { useQuery: () => ({ isLoading: false, data: [resultRow], refetch: vi.fn() }) },
      setResultsState: { useMutation: () => ({ isPending: false, mutate: vi.fn() }) },
      approveResult: { useMutation: () => ({ isPending: false, mutate: vi.fn() }) },
    },
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

let AdminResults: typeof import("./AdminResults").default;
beforeAll(async () => { AdminResults = (await import("./AdminResults")).default; });

describe("AdminResults approved WhatsApp action", () => {
  it("renders a reachable wa.me action for an approved candidate", () => {
    const html = renderToStaticMarkup(<AdminResults cycle={{ id: 1, resultsOpen: true }} onChanged={vi.fn()} />);
    expect(html).toContain("Send credentials on WhatsApp");
    expect(html).toContain("https://wa.me/919876543210?text=");
    expect(html).toContain("WhatsApp Business API integration");
  });
});
