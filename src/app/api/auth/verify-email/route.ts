import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(request: Request) {
  getDb();

  let body: { token?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const token = body.token?.trim() ?? "";
  if (!token) {
    return NextResponse.json({ error: "Verification token is required" }, { status: 400 });
  }

  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, email, verification_expires
       FROM users
       WHERE verification_token = ?`,
    )
    .get(token) as
    | { id: number; email: string; verification_expires: string | null }
    | undefined;

  if (!row) {
    return NextResponse.json(
      { error: "Invalid or already used verification link" },
      { status: 400 },
    );
  }

  if (
    !row.verification_expires ||
    new Date(row.verification_expires).getTime() < Date.now()
  ) {
    return NextResponse.json(
      { error: "Verification link has expired. Please request a new one." },
      { status: 400 },
    );
  }

  db.prepare(
    `UPDATE users
     SET email_verified = 1,
         verification_token = NULL,
         verification_expires = NULL
     WHERE id = ?`,
  ).run(row.id);

  return NextResponse.json({
    ok: true,
    email: row.email,
    message: "Email verified. You can now sign in.",
  });
}
