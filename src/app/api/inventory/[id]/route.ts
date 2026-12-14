import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { InventoryItem } from "@/lib/types";

export async function PUT(
  request: Request,
  ctx: RouteContext<"/api/inventory/[id]">,
) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }

  const { id: idParam } = await ctx.params;
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  let body: {
    sku?: string;
    name?: string;
    quantity?: number;
    unit_cost?: number;
    reorder_at?: number;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const sku = body.sku?.trim() ?? "";
  const name = body.name?.trim() ?? "";
  const quantity = Number(body.quantity ?? 0);
  const unitCost = Number(body.unit_cost ?? 0);
  const reorderAt = Number(body.reorder_at ?? 0);

  if (!sku || !name) {
    return NextResponse.json(
      { error: "SKU and name are required" },
      { status: 400 },
    );
  }

  if (
    !Number.isFinite(quantity) ||
    quantity < 0 ||
    !Number.isFinite(unitCost) ||
    unitCost < 0 ||
    !Number.isFinite(reorderAt) ||
    reorderAt < 0
  ) {
    return NextResponse.json({ error: "Invalid numeric values" }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM inventory_items WHERE id = ?")
    .get(id);
  if (!existing) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  try {
    db.prepare(
      `UPDATE inventory_items
       SET sku = ?, name = ?, quantity = ?, unit_cost = ?, reorder_at = ?
       WHERE id = ?`,
    ).run(sku, name, Math.floor(quantity), unitCost, Math.floor(reorderAt), id);

    const item = db
      .prepare(
        `SELECT id, sku, name, quantity, unit_cost, reorder_at
         FROM inventory_items WHERE id = ?`,
      )
      .get(id) as InventoryItem;

    return NextResponse.json({ item });
  } catch {
    return NextResponse.json(
      { error: "SKU already exists or update failed" },
      { status: 409 },
    );
  }
}

export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/inventory/[id]">,
) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }

  const { id: idParam } = await ctx.params;
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const db = getDb();
  const result = db
    .prepare("DELETE FROM inventory_items WHERE id = ?")
    .run(id);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
