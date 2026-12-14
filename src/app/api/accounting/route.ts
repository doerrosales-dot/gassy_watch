import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { Transaction } from "@/lib/types";

type RepairIncomeRow = {
  id: number;
  watch_brand: string;
  watch_model: string;
  amount: number;
  status: string;
  date: string;
  user_email: string;
};

export async function GET(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const db = getDb();
  let transactions: Transaction[];

  if (from && to) {
    transactions = db
      .prepare(
        `SELECT id, type, category, amount, date, notes, created_by
         FROM transactions
         WHERE date >= ? AND date <= ?
         ORDER BY date DESC, id DESC`,
      )
      .all(from, to) as Transaction[];
  } else {
    transactions = db
      .prepare(
        `SELECT id, type, category, amount, date, notes, created_by
         FROM transactions
         ORDER BY date DESC, id DESC`,
      )
      .all() as Transaction[];
  }

  // Only closed + done repairs with an amount count as sales income.
  let repairRows: RepairIncomeRow[];
  if (from && to) {
    repairRows = db
      .prepare(
        `SELECT r.id, r.watch_brand, r.watch_model, r.amount, r.status,
                substr(r.updated_at, 1, 10) AS date,
                CASE
                  WHEN r.walk_in = 1 THEN
                    CASE
                      WHEN r.customer_phone != '' THEN r.customer_name || ' · ' || r.customer_phone
                      ELSE r.customer_name
                    END
                  ELSE u.email
                END AS user_email
         FROM repair_requests r
         JOIN users u ON u.id = r.user_id
         WHERE r.status = 'done'
           AND IFNULL(r.closed, 0) = 1
           AND r.amount > 0
           AND substr(r.updated_at, 1, 10) >= ?
           AND substr(r.updated_at, 1, 10) <= ?
         ORDER BY r.updated_at DESC, r.id DESC`,
      )
      .all(from, to) as RepairIncomeRow[];
  } else {
    repairRows = db
      .prepare(
        `SELECT r.id, r.watch_brand, r.watch_model, r.amount, r.status,
                substr(r.updated_at, 1, 10) AS date,
                CASE
                  WHEN r.walk_in = 1 THEN
                    CASE
                      WHEN r.customer_phone != '' THEN r.customer_name || ' · ' || r.customer_phone
                      ELSE r.customer_name
                    END
                  ELSE u.email
                END AS user_email
         FROM repair_requests r
         JOIN users u ON u.id = r.user_id
         WHERE r.status = 'done'
           AND IFNULL(r.closed, 0) = 1
           AND r.amount > 0
         ORDER BY r.updated_at DESC, r.id DESC`,
      )
      .all() as RepairIncomeRow[];
  }

  const ledgerIncome = Number(
    transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0)
      .toFixed(2),
  );
  const repairIncome = Number(
    repairRows.reduce((sum, r) => sum + r.amount, 0).toFixed(2),
  );
  const income = Number((ledgerIncome + repairIncome).toFixed(2));
  const expense = Number(
    transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0)
      .toFixed(2),
  );

  return NextResponse.json({
    transactions,
    repairs: repairRows,
    summary: {
      income,
      ledgerIncome,
      repairIncome,
      expense,
      net: Number((income - expense).toFixed(2)),
      count: transactions.length + repairRows.length,
      repairCount: repairRows.length,
    },
  });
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
    type?: string;
    category?: string;
    amount?: number;
    date?: string;
    notes?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const type = body.type === "expense" ? "expense" : body.type === "income" ? "income" : null;
  const category = body.category?.trim() ?? "";
  const amount = Number(body.amount ?? 0);
  const date = body.date?.trim() ?? "";
  const notes = body.notes?.trim() ?? "";

  if (!type || !category || !date) {
    return NextResponse.json(
      { error: "Type, category, and date are required" },
      { status: 400 },
    );
  }

  if (!Number.isFinite(amount) || amount < 0) {
    return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "Date must be YYYY-MM-DD" },
      { status: 400 },
    );
  }

  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO transactions (type, category, amount, date, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(type, category, amount, date, notes, admin.id);

  const transaction = db
    .prepare(
      `SELECT id, type, category, amount, date, notes, created_by
       FROM transactions WHERE id = ?`,
    )
    .get(Number(result.lastInsertRowid)) as Transaction;

  return NextResponse.json({ transaction }, { status: 201 });
}
