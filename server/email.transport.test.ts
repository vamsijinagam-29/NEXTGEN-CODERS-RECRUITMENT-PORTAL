import { describe, expect, it, vi } from "vitest";

const sendMail = vi.hoisted(() => vi.fn(async () => ({ messageId: "test-message" })));
const createTransport = vi.hoisted(() => vi.fn(() => ({ sendMail })));
vi.mock("nodemailer", () => ({ default: { createTransport } }));

const { sendSubmissionConfirmation } = await import("./email");

describe("submission email transport", () => {
  it("uses the secret-backed SMTP transport and sends the confirmation payload", async () => {
    await sendSubmissionConfirmation({ to: "candidate@example.com", name: "Candidate", applicationId: "NGC-CORE-2026-001", mobile: "7993973091", answers: { "Why NextGen?": "I build useful tools." } });
    expect(createTransport).toHaveBeenCalledWith(expect.objectContaining({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: "official.ngcoders@gmail.com", pass: expect.any(String) } }));
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ from: "official.ngcoders@gmail.com", to: "candidate@example.com", subject: expect.stringContaining("NGC-CORE-2026-001"), text: expect.stringContaining("Results password: 7993973091") }));
  });
});
