import type { ApplicationState } from "../drizzle/schema";

export const evaluatorDisplayNames = {
  Founder: "Vamsi Jinagam",
  FPTM: "Team Members",
  "FPTM-RamyaSree": "Ramya Sree",
  "FPTM-Akash": "Akash",
  "Super Admin": "Vamsi Jinagam",
} as const;

export function normalizeMobile(value: string | null | undefined) {
  const digits = (value || "").replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export const scoreEvaluatorRoles = ["Founder", "FPTM", "FPTM-RamyaSree", "FPTM-Akash"] as const;

export const referralOptions = [
  { code: "NGC@FPT\\A@yhwpjfb#", person: "VAMSI JINAGAM" },
  { code: "NGC@FCT\\B@dfghjn#", person: "RAMYASREE" },
  { code: "NGC@FCT\\C@zxcvbn#", person: "AKASH" },
] as const;

export const referralPeople = ["VAMSI JINAGAM", "RAMYASREE", "AKASH", "TM1", "TM2", "TM3", "TM4"] as const;

export function resultsWhatsAppMessage(applicationId: string, mobile: string) {
  return `Hello,\n\nThese are the credentials of your Results login:\nUsername: ${applicationId}\nPassword: ${mobile}\n\nPlease use these details to log in to the NextGen Coders Results portal:\nhttps://nextgenport-mkxac9oq.manus.space\n\nRegards,\nNextGen Coders`;
}

export const ADMIN_WHATSAPP_SENDER_NOTICE = "This button opens WhatsApp in the account currently active on the admin device. It cannot force sender 7993973091 without a WhatsApp Business API integration.";

export function approvedResultsWhatsAppHref(approved: boolean, applicationId: string, mobile: string) {
  return approved && mobile.trim() ? resultsWhatsAppUrl(applicationId, mobile) : null;
}

export function resultsWhatsAppUrl(applicationId: string, mobile: string) {
  const digits = mobile.replace(/\\D/g, "");
  const internationalNumber = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${internationalNumber}?text=${encodeURIComponent(resultsWhatsAppMessage(applicationId, mobile))}`;
}

export function referralBonusPercent(referralPerson: string | null | undefined, decision: AutomaticDecision, referralCode?: string | null) {
  if (decision !== "Selected") return 0;
  if (referralPerson === "VAMSI JINAGAM" && referralCode === referralOptions[0].code) return 5;
  if ((referralPerson === "RAMYASREE" || referralPerson === "AKASH") && referralOptions.slice(1).some(option => option.code === referralCode)) return 3;
  if (["TM1", "TM2", "TM3", "TM4"].includes(referralPerson ?? "")) return 1;
  return 0;
}

export function applyReferralBonus(baseScore: number, referralPerson: string | null | undefined, referralCode?: string | null) {
  const base = Math.max(0, Math.min(100, Math.round(baseScore)));
  const baseDecision = automaticDecisionForScore(base);
  const bonusPercent = referralBonusPercent(referralPerson, baseDecision, referralCode);
  return { baseScore: base, bonusPercent, finalScore: Math.min(100, Math.round(base * (1 + bonusPercent / 100))), decision: baseDecision };
}

export type AutomaticDecision = "Not Selected" | "Under Review" | "Hold" | "Waitlisted" | "Shortlisted" | "Selected";

export function automaticDecisionForScore(score: number): AutomaticDecision {
  if (score <= 50) return "Not Selected";
  if (score <= 60) return "Under Review";
  if (score <= 70) return "Hold";
  if (score <= 80) return "Waitlisted";
  if (score <= 90) return "Shortlisted";
  return "Selected";
}

export function resolveEvaluatorWorkspaceRole(routeRole: string | null | undefined, persistedRole: string | null | undefined, userRole: string | null | undefined) {
  const valid = (value: string | null | undefined): typeof scoreEvaluatorRoles[number] | undefined => scoreEvaluatorRoles.includes(value as typeof scoreEvaluatorRoles[number]) ? value as typeof scoreEvaluatorRoles[number] : undefined;
  return valid(routeRole) || valid(persistedRole) || (userRole && userRole !== "Super Admin" ? valid(userRole) : undefined);
}

export function resolveEvaluationTargetRole(userRole: string | null | undefined, workspaceRole: string | null | undefined, selectedRole?: string | null): typeof scoreEvaluatorRoles[number] | undefined {
  const workspace = scoreEvaluatorRoles.includes(workspaceRole as typeof scoreEvaluatorRoles[number]) ? workspaceRole as typeof scoreEvaluatorRoles[number] : undefined;
  return workspace || (userRole === "Super Admin" && scoreEvaluatorRoles.includes(selectedRole as typeof scoreEvaluatorRoles[number]) ? selectedRole as typeof scoreEvaluatorRoles[number] : undefined);
}

export function canScoreReview(userRole: string | null | undefined, workspaceRole: string | null | undefined, selectedRole?: string | null) {
  if (userRole === "Super Admin" && !workspaceRole) return scoreEvaluatorRoles.includes(selectedRole as typeof scoreEvaluatorRoles[number]);
  return scoreEvaluatorRoles.includes(workspaceRole as typeof scoreEvaluatorRoles[number]);
}

export const evaluatorWeights = {
  Founder: 0.25,
  FPTM: 0.25,
  "FPTM-RamyaSree": 0.25,
  "FPTM-Akash": 0.25,
} as const;

export function canonicalEvaluatorRecords<T extends { evaluatorRole: string; isSubmitted?: boolean; updatedAt?: Date | string | null }>(records: T[]) {
  return records.reduce<Record<string, T>>((byRole, record) => {
    const current = byRole[record.evaluatorRole];
    if (!current || (record.isSubmitted && !current.isSubmitted) || (record.isSubmitted === current.isSubmitted && new Date(record.updatedAt || 0).getTime() >= new Date(current.updatedAt || 0).getTime())) byRole[record.evaluatorRole] = record;
    return byRole;
  }, {});
}

export function publicCycleMessage(state: ApplicationState) {
  switch (state) {
    case "OPEN": return "Applications are open. Tell us what you want to build next.";
    case "PREVIEW": return "The application is being prepared and is available only to authorized internal users.";
    case "PAUSED": return "Applications are temporarily paused while the current review cycle is completed.";
    case "ARCHIVED": return "This recruitment cycle has been archived. Follow NextGen Coders for the next opening.";
    case "CLOSED":
    default: return "Applications are currently closed. The next opening will be announced here.";
  }
}

export function combinedScore(scores: Partial<Record<keyof typeof evaluatorWeights, number>>) {
  return Object.entries(evaluatorWeights).reduce((total, [role, weight]) => total + (scores[role as keyof typeof evaluatorWeights] ?? 0) * weight, 0);
}

export function canAccessPreview(role: string | undefined) {
  return role === "Super Admin" || role === "Founder" || role === "FPTM" || role === "FPTM-RamyaSree" || role === "FPTM-Akash";
}

export function isSubmittedApplication(application: { isSubmitted?: boolean } | null | undefined) {
  return application?.isSubmitted === true;
}

export function isEvaluationLocked(evaluation: { isSubmitted?: boolean } | null | undefined) {
  return evaluation?.isSubmitted === true;
}

export type EvaluationVisibilityRecord = { evaluatorId: number; isSubmitted: boolean; scores: unknown };
export function visibleEvaluationRecords<T extends EvaluationVisibilityRecord>(records: T[], evaluatorId: number) {
  return records.filter(record => record.isSubmitted || record.evaluatorId === evaluatorId).map(record => ({ ...record, scores: record.isSubmitted || record.evaluatorId === evaluatorId ? record.scores : null }));
}
