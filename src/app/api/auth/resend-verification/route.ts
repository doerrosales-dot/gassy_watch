import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { issueVerificationEmail } from "@/lib/verification";

export async function POST(request: Request) {
  getDb();

  let body: { email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase() ?? "";
  if (!email) {
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  }

  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, email, role, email_verified
       FROM users WHERE email = ?`,
    )
    .get(email) as
    | {
        id: number;
        email: string;
        role: string;
        email_verified: number;
      }
    | undefined;

  // Always return a generic success to avoid account enumeration,
  // but only send when the account is an unverified customer.
  if (row && row.role === "user" && !row.email_verified) {
    const mail = await issueVerificationEmail(row.id, row.email);
    return NextResponse.json({
      ok: true,
      message: "If that email needs verification, a new link has been sent.",
      emailDelivery: mail.mode,
      devVerificationUrl:
        mail.mode === "outbox" ? mail.verifyUrl : undefined,
    });
  }

  return NextResponse.json({
    ok: true,
    message: "If that email needs verification, a new link has been sent.",
  });
}
