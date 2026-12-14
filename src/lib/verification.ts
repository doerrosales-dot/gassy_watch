import crypto from "node:crypto";
import { getDb } from "./db";
import { sendVerificationEmail } from "./mail";

const TOKEN_HOURS = 24;

export function createVerificationToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function verificationExpiryIso(hours = TOKEN_HOURS) {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

export async function issueVerificationEmail(userId: number, email: string) {
  const db = getDb();
  const token = createVerificationToken();
  const expires = verificationExpiryIso();

  db.prepare(
    `UPDATE users
     SET verification_token = ?, verification_expires = ?, email_verified = 0
     WHERE id = ?`,
  ).run(token, expires, userId);

  return sendVerificationEmail(email, token);
}

export function isEmailVerified(userId: number) {
  const db = getDb();
  const row = db
    .prepare("SELECT email_verified FROM users WHERE id = ?")
    .get(userId) as { email_verified: number } | undefined;
  return Boolean(row?.email_verified);
}
