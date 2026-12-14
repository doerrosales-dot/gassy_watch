import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { ManagedUser, Role } from "@/lib/types";

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function PUT(
  request: Request,
  ctx: RouteContext<"/api/users/[id]">,
) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }

  const { id: idParam } = await ctx.params;
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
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

  if (!email || !role) {
    return NextResponse.json(
      { error: "Email and role are required" },
      { status: 400 },
    );
  }

  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }

  if (password && password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters" },
      { status: 400 },
    );
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id, email, role FROM users WHERE id = ?")
    .get(id) as ManagedUser | undefined;

  if (!existing) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (existing.role === "admin" && role === "user") {
    const adminCount = db
      .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'")
      .get() as { count: number };
    if (adminCount.count <= 1) {
      return NextResponse.json(
        { error: "Cannot demote the last admin account" },
        { status: 400 },
      );
    }
  }

  try {
    if (password) {
      db.prepare(
        "UPDATE users SET email = ?, password_hash = ?, role = ? WHERE id = ?",
      ).run(email, bcrypt.hashSync(password, 10), role, id);
    } else {
      db.prepare("UPDATE users SET email = ?, role = ? WHERE id = ?").run(
        email,
        role,
        id,
      );
    }

    const user = db
      .prepare("SELECT id, email, role FROM users WHERE id = ?")
      .get(id) as ManagedUser;

    return NextResponse.json({
      user,
      selfUpdated: admin.id === id,
    });
  } catch {
    return NextResponse.json(
      { error: "Email already exists" },
      { status: 409 },
    );
  }
}

export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/users/[id]">,
) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }

  const { id: idParam } = await ctx.params;
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  if (admin.id === id) {
    return NextResponse.json(
      { error: "You cannot delete your own account" },
      { status: 400 },
    );
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id, email, role FROM users WHERE id = ?")
    .get(id) as ManagedUser | undefined;

  if (!existing) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (existing.role === "admin") {
    const adminCount = db
      .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'")
      .get() as { count: number };
    if (adminCount.count <= 1) {
      return NextResponse.json(
        { error: "Cannot delete the last admin account" },
        { status: 400 },
      );
    }
  }

  try {
    db.prepare(
      "UPDATE transactions SET created_by = ? WHERE created_by = ?",
    ).run(admin.id, id);
    const result = db.prepare("DELETE FROM users WHERE id = ?").run(id);

    if (result.changes === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to delete user" },
      { status: 500 },
    );
  }
}
