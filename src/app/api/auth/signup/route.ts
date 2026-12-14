import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { issueVerificationEmail } from "@/lib/verification";

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(request: Request) {
  getDb();

  let body: { email?: string; password?: string; confirmPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  const confirmPassword = body.confirmPassword ?? "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required" },
      { status: 400 },
    );
  }

  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }

  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters" },
      { status: 400 },
    );
  }

  if (password !== confirmPassword) {
    return NextResponse.json(
      { error: "Passwords do not match" },
      { status: 400 },
    );
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id, email_verified FROM users WHERE email = ?")
    .get(email) as { id: number; email_verified: number } | undefined;

  if (existing?.email_verified) {
    return NextResponse.json(
      { error: "An account with this email already exists" },
      { status: 409 },
    );
  }

  try {
    let userId: number;

    if (existing && !existing.email_verified) {
      db.prepare("UPDATE users SET password_hash = ?, role = 'user' WHERE id = ?").run(
        bcrypt.hashSync(password, 10),
        existing.id,
      );
      userId = existing.id;
    } else {
      const result = db
        .prepare(
          `INSERT INTO users
            (email, password_hash, role, email_verified, verification_token, verification_expires)
           VALUES (?, ?, 'user', 0, NULL, NULL)`,
        )
        .run(email, bcrypt.hashSync(password, 10));
      userId = Number(result.lastInsertRowid);
    }

    const mail = await issueVerificationEmail(userId, email);

    return NextResponse.json(
      {
        ok: true,
        email,
        message: "Account created. Check your email to verify before signing in.",
        emailDelivery: mail.mode,
        // Exposed only when SMTP is not configured, so local testing can complete.
        devVerificationUrl:
          mail.mode === "outbox" ? mail.verifyUrl : undefined,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to create account" },
      { status: 500 },
    );
  }
}
