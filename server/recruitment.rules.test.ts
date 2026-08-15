import { describe, expect, it } from "vitest";
import { ADMIN_WHATSAPP_SENDER_NOTICE, applyReferralBonus, approvedResultsWhatsAppHref, automaticDecisionForScore, canAccessPreview, canScoreReview, canonicalEvaluatorRecords, combinedScore, publicCycleMessage, referralOptions, resolveEvaluationTargetRole, resolveEvaluatorWorkspaceRole, resultsWhatsAppMessage, resultsWhatsAppUrl } from "../shared/recruitment";

describe("recruitment rules", () => {
  it("returns distinct public copy for every recruitment state", () => {
    expect(publicCycleMessage("CLOSED")).toContain("closed");
    expect(publicCycleMessage("PREVIEW")).toContain("authorized internal");
    expect(publicCycleMessage("OPEN")).toContain("open");
    expect(publicCycleMessage("PAUSED")).toContain("paused");
    expect(publicCycleMessage("ARCHIVED")).toContain("archived");
  });

  it("allows preview access to all evaluator roles", () => {
    expect(canAccessPreview("Super Admin")).toBe(true);
    expect(canAccessPreview("Founder")).toBe(true);
    expect(canAccessPreview("FPTM")).toBe(true);
    expect(canAccessPreview("FPTM-RamyaSree")).toBe(true);
    expect(canAccessPreview("FPTM-Akash")).toBe(true);
    expect(canAccessPreview("user")).toBe(false);
    expect(canAccessPreview(undefined)).toBe(false);
  });

  it("combines four evaluator scores at equal 25 percent weights", () => {
    expect(combinedScore({ Founder: 80, FPTM: 60, "FPTM-RamyaSree": 60, "FPTM-Akash": 100 })).toBe(75);
  });

  it("treats an incomplete review as the submitted-score contribution only", () => {
    expect(combinedScore({ Founder: 80 })).toBe(20);
    expect(combinedScore({ "FPTM-RamyaSree": 75, "FPTM-Akash": 85 })).toBe(40);
  });

  it("enables scoring for all four evaluator roles and keeps Super Admin separate", () => {
    for (const role of ["Founder", "FPTM", "FPTM-RamyaSree", "FPTM-Akash"]) {
      expect(canScoreReview("Super Admin", role)).toBe(true);
    }
    expect(canScoreReview("Super Admin", undefined)).toBe(false);
    expect(canScoreReview("Super Admin", undefined, "FPTM-Akash")).toBe(true);
  });

  it("passes the explicit evaluator role into score submission", () => {
    expect(resolveEvaluationTargetRole("Super Admin", "Founder")).toBe("Founder");
    expect(resolveEvaluationTargetRole("Super Admin", "FPTM-RamyaSree")).toBe("FPTM-RamyaSree");
    expect(resolveEvaluationTargetRole("Super Admin", undefined, "FPTM-Akash")).toBe("FPTM-Akash");
    expect(resolveEvaluationTargetRole("Super Admin", undefined)).toBeUndefined();
  });

  it("resolves explicit route roles before persisted or authenticated roles", () => {
    expect(resolveEvaluatorWorkspaceRole("FPTM-Akash", "Founder", "Super Admin")).toBe("FPTM-Akash");
    expect(resolveEvaluatorWorkspaceRole(null, "FPTM-RamyaSree", "Super Admin")).toBe("FPTM-RamyaSree");
    expect(resolveEvaluatorWorkspaceRole(null, null, "FPTM")).toBe("FPTM");
    expect(resolveEvaluatorWorkspaceRole(null, null, "Super Admin")).toBeUndefined();
  });

  it("keeps one canonical independent record per evaluator role", () => {
    const records = canonicalEvaluatorRecords([
      { evaluatorRole: "Founder", isSubmitted: false, updatedAt: "2026-08-15T10:00:00Z", totalScore: 20 },
      { evaluatorRole: "Founder", isSubmitted: true, updatedAt: "2026-08-15T09:00:00Z", totalScore: 80 },
      { evaluatorRole: "FPTM", isSubmitted: false, updatedAt: "2026-08-15T12:00:00Z", totalScore: 55 },
      { evaluatorRole: "FPTM", isSubmitted: false, updatedAt: "2026-08-15T13:00:00Z", totalScore: 65 },
    ]);
    expect(records.Founder.totalScore).toBe(80);
    expect(records.FPTM.totalScore).toBe(65);
    expect(Object.keys(records)).toEqual(["Founder", "FPTM"]);
  });

  it("keeps the four evaluator weights equal", () => {
    expect(combinedScore({ Founder: 100, FPTM: 100, "FPTM-RamyaSree": 100, "FPTM-Akash": 100 })).toBe(100);
  });

  it("maps every score boundary to the automatic decision band", () => {
    expect(automaticDecisionForScore(0)).toBe("Not Selected");
    expect(automaticDecisionForScore(50)).toBe("Not Selected");
    expect(automaticDecisionForScore(51)).toBe("Under Review");
    expect(automaticDecisionForScore(60)).toBe("Under Review");
    expect(automaticDecisionForScore(61)).toBe("Hold");
    expect(automaticDecisionForScore(70)).toBe("Hold");
    expect(automaticDecisionForScore(71)).toBe("Waitlisted");
    expect(automaticDecisionForScore(80)).toBe("Waitlisted");
    expect(automaticDecisionForScore(81)).toBe("Shortlisted");
    expect(automaticDecisionForScore(90)).toBe("Shortlisted");
    expect(automaticDecisionForScore(91)).toBe("Selected");
    expect(automaticDecisionForScore(100)).toBe("Selected");
  });

  it("defines the three requested referral codes", () => {
    expect(referralOptions.map(option => option.code)).toEqual(["NGC@FPT\\A@yhwpjfb#", "NGC@FCT\\B@dfghjn#", "NGC@FCT\\C@zxcvbn#"]);
  });

  it("builds the shared Results credentials WhatsApp message and applicant destination", () => {
    const message = resultsWhatsAppMessage("NGC-CORE-2026-007", "7993973091");
    expect(message).toContain("These are the credentials of your Results login:");
    expect(message).toContain("Username: NGC-CORE-2026-007");
    expect(message).toContain("Password: 7993973091");
    expect(message).toContain("https://nextgenport-mkxac9oq.manus.space");
    expect(resultsWhatsAppUrl("NGC-CORE-2026-007", "7993973091")).toContain("https://wa.me/917993973091?text=");
    expect(approvedResultsWhatsAppHref(true, "NGC-CORE-2026-007", "7993973091")).toContain("https://wa.me/917993973091");
    expect(approvedResultsWhatsAppHref(false, "NGC-CORE-2026-007", "7993973091")).toBeNull();
    expect(ADMIN_WHATSAPP_SENDER_NOTICE).toContain("WhatsApp Business API integration");
  });

  it("applies selected-only referral bonuses and caps the final score", () => {
    expect(applyReferralBonus(93, "VAMSI JINAGAM", "NGC@FPT\\A@yhwpjfb#")).toMatchObject({ baseScore: 93, bonusPercent: 5, finalScore: 98, decision: "Selected" });
    expect(applyReferralBonus(95, "RAMYASREE", "NGC@FCT\\B@dfghjn#")).toMatchObject({ bonusPercent: 3, finalScore: 98 });
    expect(applyReferralBonus(95, "AKASH", "NGC@FCT\\C@zxcvbn#")).toMatchObject({ bonusPercent: 3, finalScore: 98 });
    expect(applyReferralBonus(95, "TM1")).toMatchObject({ bonusPercent: 1, finalScore: 96 });
    expect(applyReferralBonus(90, "VAMSI JINAGAM", "NGC@FPT\\A@yhwpjfb#")).toMatchObject({ bonusPercent: 0, finalScore: 90, decision: "Shortlisted" });
    expect(applyReferralBonus(100, "VAMSI JINAGAM", "NGC@FPT\\A@yhwpjfb#").finalScore).toBe(100);
  });
});
