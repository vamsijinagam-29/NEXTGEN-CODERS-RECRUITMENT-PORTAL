import { describe, expect, it } from "vitest";
import { getSmtpConfig } from "./email";

describe("SMTP configuration", () => {
  it("has the configured official sender and app password", () => {
    const config = getSmtpConfig();
    expect(config.host).toBe("smtp.gmail.com");
    expect(config.user).toBe("official.ngcoders@gmail.com");
    expect(config.from).toBe("official.ngcoders@gmail.com");
    expect(config.appPassword.length).toBeGreaterThan(0);
  });

  it("formats complete submission details and results credentials", async () => {
    const { createSubmissionEmail } = await import("./email");
    const message = createSubmissionEmail({ to: "candidate@example.com", name: "Candidate", applicationId: "NGC-CORE-2026-001", mobile: "7993973091", referralCode: "NGC@FPT\\A@yhwpjfb#", referralPerson: "VAMSI JINAGAM", answers: { "Why NextGen?": "I build useful tools." } });
    expect(message.from).toBe("official.ngcoders@gmail.com");
    expect(message.to).toBe("candidate@example.com");
    expect(message.text).toContain("Results username: NGC-CORE-2026-001");
    expect(message.text).toContain("Results password: 7993973091");
    expect(message.text).toContain("Why NextGen?");
    expect(message.html).toContain("official.ngcoders@gmail.com");
    expect(message.html).toContain("wa.me/917993973091");
  });
});
