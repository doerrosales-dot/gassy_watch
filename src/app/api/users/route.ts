import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { ManagedUser, Role } from "@/lib/types";

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function GET() {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }

  const db = getDb();
  const users = db
    .prepare(
      `SELECT id, email, role
       FROM users
       ORDER BY role ASC, email COLLATE NOCASE`,
    )
    .all() as ManagedUser[];

  return NextResponse.json({
    users,
    summary: {
      total: users.length,
      admins: users.filter((u) => u.role === "admin").length,
      users: users.filter((u) => u.role === "user").length,
    },
  });
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }

  let body: { email?: string; password?: string; role?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  const role: Role | null =
    body.role === "admin" || body.role === "user" ? body.role : null;

  if (!email || !password || !role) {
    return NextResponse.json(
      { error: "Email, password, and role are required" },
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

  const db = getDb();
  try {
    const result = db
      .prepare(
        `INSERT INTO users
          (email, password_hash, role, email_verified, verification_token, verification_expires)
         VALUES (?, ?, ?, 1, NULL, NULL)`,
      )
      .run(email, bcrypt.hashSync(password, 10), role);

    const user = db
      .prepare("SELECT id, email, role FROM users WHERE id = ?")
      .get(Number(result.lastInsertRowid)) as ManagedUser;

    return NextResponse.json({ user }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Email already exists" },
      { status: 409 },
    );
  }
}
