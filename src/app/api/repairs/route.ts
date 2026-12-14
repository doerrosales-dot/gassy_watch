import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { ensureWalkInUser, getDb } from "@/lib/db";
import type { RepairRequest } from "@/lib/types";

export const dynamic = "force-dynamic";

const REPAIR_SELECT = `SELECT r.id, r.user_id, u.email AS user_email, r.watch_brand, r.watch_model,
        r.issue_description, r.status, r.staff_notes, r.amount,
        r.walk_in, r.customer_name, r.customer_phone, r.closed,
        r.created_at, r.updated_at
 FROM repair_requests r
 JOIN users u ON u.id = r.user_id`;

function noStoreJson(data: unknown, init?: ResponseInit) {
  const response = NextResponse.json(data, init);
  response.headers.set("Cache-Control", "no-store, max-age=0");
  return response;
}

export async function GET(request: Request) {
  let user;
  try {
    user = await requireUser();
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }

  const db = getDb();
  const { searchParams } = new URL(request.url);
  const includeClosed = searchParams.get("includeClosed") === "1";

  // Staff queue: open requests by default; includeClosed=1 for history.
  if (user.role === "admin") {
    const repairs = db
      .prepare(
        includeClosed
          ? `${REPAIR_SELECT} ORDER BY r.updated_at DESC, r.id DESC`
          : `${REPAIR_SELECT} WHERE IFNULL(r.closed, 0) = 0 ORDER BY r.updated_at DESC, r.id DESC`,
      )
      .all() as RepairRequest[];
    return noStoreJson({ repairs });
  }

  if (user.role !== "user") {
    return noStoreJson({ error: "Forbidden" }, { status: 403 });
  }

  const ownerId = Number(user.id);
  const repairs = db
    .prepare(
      `SELECT id, user_id, watch_brand, watch_model, issue_description,
              status, staff_notes, amount, walk_in, customer_name, customer_phone,
              closed, created_at, updated_at
       FROM repair_requests
       WHERE user_id = ? AND IFNULL(walk_in, 0) = 0
       ORDER BY updated_at DESC, id DESC`,
    )
    .all(ownerId) as RepairRequest[];

  const owned = repairs.filter((repair) => Number(repair.user_id) === ownerId);
  return noStoreJson({ repairs: owned });
}

export async function POST(request: Request) {
  let user;
  try {
    user = await requireUser();
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }

  let body: {
    watch_brand?: string;
    watch_model?: string;
    issue_description?: string;
    walk_in?: boolean;
    customer_name?: string;
    customer_phone?: string;
    amount?: number;
    staff_notes?: string;
  };
  try {
    body = await request.json();
  } catch {
    return noStoreJson({ error: "Invalid request body" }, { status: 400 });
  }

  const watchBrand = body.watch_brand?.trim() ?? "";
  const watchModel = body.watch_model?.trim() ?? "";
  const issue = body.issue_description?.trim() ?? "";

  if (!watchBrand || !issue) {
    return noStoreJson(
      { error: "Watch brand and issue description are required" },
      { status: 400 },
    );
  }

  const now = new Date().toISOString();
  const db = getDb();

  if (user.role === "admin") {
    if (!body.walk_in) {
      return noStoreJson(
        { error: "Admins can add walk-in repairs from the queue" },
        { status: 400 },
      );
    }

    const customerName = body.customer_name?.trim() ?? "";
    const customerPhone = body.customer_phone?.trim() ?? "";
    if (!customerName) {
      return noStoreJson(
        { error: "Walk-in customer name is required" },
        { status: 400 },
      );
    }

    const amount = body.amount === undefined ? 0 : Number(body.amount);
    if (!Number.isFinite(amount) || amount < 0) {
      return noStoreJson({ error: "Invalid amount" }, { status: 400 });
    }

    const staffNotes =
      typeof body.staff_notes === "string" ? body.staff_notes.trim() : "";
    const walkInUserId = ensureWalkInUser(db);

    const result = db
      .prepare(
        `INSERT INTO repair_requests
          (user_id, watch_brand, watch_model, issue_description, status, staff_notes,
           amount, walk_in, customer_name, customer_phone, closed, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'pending', ?, ?, 1, ?, ?, 0, ?, ?)`,
      )
      .run(
        walkInUserId,
        watchBrand,
        watchModel,
        issue,
        staffNotes,
        amount,
        customerName,
        customerPhone,
        now,
        now,
      );

    const repair = db
      .prepare(`${REPAIR_SELECT} WHERE r.id = ?`)
      .get(Number(result.lastInsertRowid)) as RepairRequest;

    return noStoreJson({ repair }, { status: 201 });
  }

  if (user.role !== "user") {
    return noStoreJson({ error: "Forbidden" }, { status: 403 });
  }

  const result = db
    .prepare(
      `INSERT INTO repair_requests
        (user_id, watch_brand, watch_model, issue_description, status, staff_notes,
         amount, walk_in, customer_name, customer_phone, closed, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'pending', '', 0, 0, '', '', 0, ?, ?)`,
    )
    .run(Number(user.id), watchBrand, watchModel, issue, now, now);

  const repair = db
    .prepare(
      `SELECT id, user_id, watch_brand, watch_model, issue_description,
              status, staff_notes, amount, walk_in, customer_name, customer_phone,
              closed, created_at, updated_at
       FROM repair_requests WHERE id = ?`,
    )
    .get(Number(result.lastInsertRowid)) as RepairRequest;

  return noStoreJson({ repair }, { status: 201 });
}
