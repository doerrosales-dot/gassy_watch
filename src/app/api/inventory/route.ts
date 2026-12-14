import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { InventoryItem } from "@/lib/types";

export async function GET() {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }

  const db = getDb();
  const items = db
    .prepare(
      `SELECT id, sku, name, quantity, unit_cost, reorder_at
       FROM inventory_items
       ORDER BY name COLLATE NOCASE`,
    )
    .all() as InventoryItem[];

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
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
  try {
    const result = db
      .prepare(
        `INSERT INTO inventory_items (sku, name, quantity, unit_cost, reorder_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(sku, name, Math.floor(quantity), unitCost, Math.floor(reorderAt));

    const item = db
      .prepare(
        `SELECT id, sku, name, quantity, unit_cost, reorder_at
         FROM inventory_items WHERE id = ?`,
      )
      .get(Number(result.lastInsertRowid)) as InventoryItem;

    return NextResponse.json({ item, createdBy: admin.id }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "SKU already exists or insert failed" },
      { status: 409 },
    );
  }
}
