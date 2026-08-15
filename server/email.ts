import nodemailer from "nodemailer";

export type SubmissionEmailPayload = {
  to: string;
  name: string;
  applicationId: string;
  mobile: string;
  answers: Record<string, unknown>;
  referralCode?: string | null;
  referralPerson?: string | null;
};

export function getSmtpConfig() {
  return {
    host: process.env.SMTP_HOST ?? "",
    port: Number(process.env.SMTP_PORT ?? "465"),
    user: process.env.SMTP_USER ?? "",
    from: process.env.SMTP_FROM ?? process.env.SMTP_USER ?? "",
    appPassword: process.env.SMTP_APP_PASSWORD ?? "",
  };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] ?? character);
}

function formatAnswers(answers: Record<string, unknown>) {
  return Object.entries(answers).map(([question, answer]) => {
    const rendered = typeof answer === "string" ? answer : JSON.stringify(answer, null, 2);
    return `<tr><td style="padding:10px;border:1px solid #dbe7f5;font-weight:700;color:#123f85;vertical-align:top">${escapeHtml(question)}</td><td style="padding:10px;border:1px solid #dbe7f5;white-space:pre-wrap">${escapeHtml(rendered ?? "")}</td></tr>`;
  }).join("");
}

export function createSubmissionEmail(payload: SubmissionEmailPayload) {
  const config = getSmtpConfig();
  const subject = `NextGen Coders application received · ${payload.applicationId}`;
  const answerRows = formatAnswers(payload.answers);
  const text = [`Hello ${payload.name},`, "", "Your NextGen Coders application has been submitted successfully.", "", `Name: ${payload.name}`, `Email: ${payload.to}`, `Mobile number: ${payload.mobile}`, `Application ID: ${payload.applicationId}`, `Results username: ${payload.applicationId}`, `Results password: ${payload.mobile}`, `Referral code: ${payload.referralCode || "None"}`, `Referral person: ${payload.referralPerson || "None"}`, "", "Submitted form details:", JSON.stringify(payload.answers, null, 2), "", "Use the application ID as your username and the mobile number you entered as your password at the Results page.", "", "For queries, contact official.ngcoders@gmail.com or WhatsApp 7993973091.", "", "© 2026 NextGen Coders", "Designed and developed by Team NextGen Coders"].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;max-width:720px;margin:auto;color:#1f2937"><div style="background:#123f85;padding:28px;color:#fff"><div style="font-size:12px;letter-spacing:3px;font-weight:700;color:#ff9a62">NEXTGEN CODERS</div><h1 style="margin:12px 0 0;font-size:28px">Application received</h1></div><div style="padding:28px;background:#f7fbff"><p>Hello ${escapeHtml(payload.name)},</p><p>Your application has been submitted successfully. Keep the following details for checking your result later.</p><div style="padding:18px;background:#fff4ed;border-left:4px solid #f26b21;margin:20px 0"><p><strong>Results username:</strong> ${escapeHtml(payload.applicationId)}</p><p><strong>Results password:</strong> ${escapeHtml(payload.mobile)}</p></div><p><strong>Name:</strong> ${escapeHtml(payload.name)}</p><p><strong>Email:</strong> ${escapeHtml(payload.to)}</p><p><strong>Mobile number:</strong> ${escapeHtml(payload.mobile)}</p><p><strong>Application ID:</strong> ${escapeHtml(payload.applicationId)}</p><p><strong>Referral code:</strong> ${escapeHtml(payload.referralCode || "None")}</p><p><strong>Referral person:</strong> ${escapeHtml(payload.referralPerson || "None")}</p><h2 style="color:#123f85;font-size:20px">Submitted form details</h2><table style="border-collapse:collapse;width:100%;background:#fff"><tbody>${answerRows || "<tr><td style=\"padding:10px\">No answer details recorded.</td></tr>"}</tbody></table><p style="margin-top:24px">Use the application ID as your username and the mobile number you entered as your password on the Results page.</p><p>For queries, email <a href="mailto:official.ngcoders@gmail.com">official.ngcoders@gmail.com</a> or message <a href="https://wa.me/917993973091">WhatsApp 7993973091</a>.</p></div><div style="padding:20px;text-align:center;color:#64748b;font-size:12px">© 2026 NextGen Coders · Designed and developed by Team NextGen Coders</div></div>`;
  return { from: config.from, to: payload.to, subject, text, html };
}

export async function verifySmtpCredentials() {
  const config = getSmtpConfig();
  if (!config.host || !config.user || !config.appPassword || !config.from) throw new Error("SMTP email configuration is incomplete.");
  const transporter = nodemailer.createTransport({ host: config.host, port: config.port, secure: config.port === 465, auth: { user: config.user, pass: config.appPassword } });
  await transporter.verify();
  return true;
}

export async function sendSubmissionConfirmation(payload: SubmissionEmailPayload) {
  const config = getSmtpConfig();
  if (!config.host || !config.user || !config.appPassword || !config.from) throw new Error("SMTP email configuration is incomplete.");
  const transporter = nodemailer.createTransport({ host: config.host, port: config.port, secure: config.port === 465, auth: { user: config.user, pass: config.appPassword } });
  await transporter.sendMail(createSubmissionEmail(payload));
}
