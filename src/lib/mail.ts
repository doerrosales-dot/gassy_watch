import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import { ensureDir, getMailOutboxDir } from "./paths";

type SendMailInput = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export type SendMailResult = {
  delivered: boolean;
  mode: "smtp" | "outbox";
  previewPath?: string;
};

function getAppUrl() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function buildVerificationUrl(token: string) {
  return `${getAppUrl()}/verify-email?token=${encodeURIComponent(token)}`;
}

export async function sendMail(input: SendMailInput): Promise<SendMailResult> {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT ?? "587");
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from =
    process.env.SMTP_FROM?.trim() ||
    process.env.SMTP_USER?.trim() ||
    "Gassy Watch Repair <noreply@gassy.local>";

  if (host) {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user && pass ? { user, pass } : undefined,
    });

    await transporter.sendMail({
      from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });

    return { delivered: true, mode: "smtp" };
  }

  const outboxDir = getMailOutboxDir();
  ensureDir(outboxDir);
  const filename = `${Date.now()}-${input.to.replace(/[^a-z0-9@._-]/gi, "_")}.txt`;
  const previewPath = path.join(outboxDir, filename);
  const contents = [
    `To: ${input.to}`,
    `From: ${from}`,
    `Subject: ${input.subject}`,
    "",
    input.text,
  ].join("\n");
  fs.writeFileSync(previewPath, contents, "utf8");
  console.info(`[mail:outbox] Verification email written to ${previewPath}`);

  return { delivered: false, mode: "outbox", previewPath };
}

export async function sendVerificationEmail(email: string, token: string) {
  const verifyUrl = buildVerificationUrl(token);
  const subject = "Verify your Gassy Watch Repair account";
  const text = [
    "Welcome to Gassy Watch Repair.",
    "",
    "Please verify your email address by opening this link:",
    verifyUrl,
    "",
    "This link expires in 24 hours.",
    "If you did not create an account, you can ignore this email.",
  ].join("\n");
  const html = `
    <p>Welcome to <strong>Gassy Watch Repair</strong>.</p>
    <p>Please verify your email address to activate your customer account:</p>
    <p><a href="${verifyUrl}">Verify email address</a></p>
    <p>Or copy this link:<br/><code>${verifyUrl}</code></p>
    <p>This link expires in 24 hours. If you did not create an account, ignore this email.</p>
  `;

  const result = await sendMail({ to: email, subject, text, html });
  return { ...result, verifyUrl };
}
