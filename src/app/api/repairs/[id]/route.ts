import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  CLOSEABLE_REPAIR_STATUSES,
  REPAIR_STATUSES,
  type RepairRequest,
  type RepairStatus,
} from "@/lib/types";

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

export async function PUT(
  request: Request,
  ctx: RouteContext<"/api/repairs/[id]">,
) {
  let user;
  try {
    user = await requireUser();
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }

  const { id: idParam } = await ctx.params;
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    return noStoreJson({ error: "Invalid id" }, { status: 400 });
  }

  let body: {
    status?: string;
    staff_notes?: string;
    amount?: number;
    closed?: boolean | number;
    watch_brand?: string;
    watch_model?: string;
    issue_description?: string;
  };
  try {
    body = await request.json();
  } catch {
    return noStoreJson({ error: "Invalid request body" }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare(
      `SELECT id, user_id, watch_brand, watch_model, issue_description,
              status, staff_notes, amount, walk_in, customer_name, customer_phone,
              closed, created_at, updated_at
       FROM repair_requests WHERE id = ?`,
    )
    .get(id) as RepairRequest | undefined;

  if (!existing) {
    return noStoreJson({ error: "Repair request not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const ownerId = Number(existing.user_id);
  const sessionId = Number(user.id);

  if (user.role === "admin") {
    const status = body.status as RepairStatus | undefined;
    if (status && !REPAIR_STATUSES.includes(status)) {
      return noStoreJson({ error: "Invalid status" }, { status: 400 });
    }

    const nextStatus = status ?? existing.status;
    const nextNotes =
      typeof body.staff_notes === "string"
        ? body.staff_notes.trim()
        : existing.staff_notes;
    const nextAmount =
      body.amount === undefined ? existing.amount : Number(body.amount);
    const closing = body.closed === true || body.closed === 1;

    if (!Number.isFinite(nextAmount) || nextAmount < 0) {
      return noStoreJson({ error: "Invalid amount" }, { status: 400 });
    }

    if (closing) {
      if (!CLOSEABLE_REPAIR_STATUSES.includes(nextStatus)) {
        return noStoreJson(
          {
            error:
              "Status must be Cancelled or Done before closing this repair.",
            code: "STATUS_REQUIRED_TO_CLOSE",
          },
          { status: 400 },
        );
      }
      if (nextStatus === "done" && nextAmount <= 0) {
        return noStoreJson(
          { error: "Set an amount before closing a done repair." },
          { status: 400 },
        );
      }
    }

    const nextClosed = closing ? 1 : Number(existing.closed) === 1 ? 1 : 0;

    db.prepare(
      `UPDATE repair_requests
       SET status = ?, staff_notes = ?, amount = ?, closed = ?, updated_at = ?
       WHERE id = ?`,
    ).run(nextStatus, nextNotes, nextAmount, nextClosed, now, id);
  } else if (user.role === "user") {
    if (ownerId !== sessionId || Number(existing.walk_in) === 1) {
      return noStoreJson({ error: "Forbidden" }, { status: 403 });
    }

    if (body.status === "cancelled") {
      if (existing.status !== "pending" || Number(existing.closed) === 1) {
        return noStoreJson(
          { error: "Only open pending requests can be cancelled" },
          { status: 400 },
        );
      }
      db.prepare(
        `UPDATE repair_requests
         SET status = 'cancelled', closed = 1, updated_at = ?
         WHERE id = ?`,
      ).run(now, id);
    } else {
      if (existing.status !== "pending" || Number(existing.closed) === 1) {
        return noStoreJson(
          { error: "Only pending requests can be edited" },
          { status: 400 },
        );
      }
      const watchBrand = body.watch_brand?.trim() ?? existing.watch_brand;
      const watchModel =
        typeof body.watch_model === "string"
          ? body.watch_model.trim()
          : existing.watch_model;
      const issue =
        body.issue_description?.trim() ?? existing.issue_description;

      if (!watchBrand || !issue) {
        return noStoreJson(
          { error: "Watch brand and issue description are required" },
          { status: 400 },
        );
      }

      db.prepare(
        `UPDATE repair_requests
         SET watch_brand = ?, watch_model = ?, issue_description = ?, updated_at = ?
         WHERE id = ?`,
      ).run(watchBrand, watchModel, issue, now, id);
    }
  } else {
    return noStoreJson({ error: "Forbidden" }, { status: 403 });
  }

  const repair = db
    .prepare(`${REPAIR_SELECT} WHERE r.id = ?`)
    .get(id) as RepairRequest;

  return noStoreJson({ repair });
}
