import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import bcrypt from "bcryptjs";
import { getDataDir, getDbPath } from "./paths";

type GlobalDb = typeof globalThis & {
  __gassyDb?: DatabaseSync;
};

type ColumnInfo = { name: string };

function ensureColumn(
  db: DatabaseSync,
  table: string,
  column: string,
  definition: string,
) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as ColumnInfo[];
  if (!columns.some((col) => col.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function migrateUsersTable(db: DatabaseSync) {
  ensureColumn(db, "users", "email_verified", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "users", "verification_token", "TEXT");
  ensureColumn(db, "users", "verification_expires", "TEXT");

  try {
    db.prepare(
      `UPDATE users
       SET email_verified = 1
       WHERE email IN ('admin@gassy.local', 'user@gassy.local')
         AND IFNULL(email_verified, 0) = 0`,
    ).run();
  } catch (error) {
    console.error("[db] users verification migration skipped:", error);
  }
}

export const WALK_IN_USER_EMAIL = "walkin@gassy.local";

function migrateRepairRequests(db: DatabaseSync) {
  ensureColumn(db, "repair_requests", "amount", "REAL NOT NULL DEFAULT 0");
  ensureColumn(db, "repair_requests", "walk_in", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(
    db,
    "repair_requests",
    "customer_name",
    "TEXT NOT NULL DEFAULT ''",
  );
  ensureColumn(
    db,
    "repair_requests",
    "customer_phone",
    "TEXT NOT NULL DEFAULT ''",
  );
  ensureColumn(db, "repair_requests", "closed", "INTEGER NOT NULL DEFAULT 0");

  const tableSql = (
    db
      .prepare(
        `SELECT sql FROM sqlite_master WHERE type='table' AND name='repair_requests'`,
      )
      .get() as { sql?: string } | undefined
  )?.sql;

  // Rebuild when legacy status CHECK values are still present.
  if (tableSql?.includes("'submitted'") || tableSql?.includes("'completed'")) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      BEGIN;
      CREATE TABLE repair_requests_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id),
        watch_brand TEXT NOT NULL,
        watch_model TEXT NOT NULL DEFAULT '',
        issue_description TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'in_progress', 'for_pickup', 'cancelled', 'done')),
        staff_notes TEXT NOT NULL DEFAULT '',
        amount REAL NOT NULL DEFAULT 0 CHECK (amount >= 0),
        walk_in INTEGER NOT NULL DEFAULT 0,
        customer_name TEXT NOT NULL DEFAULT '',
        customer_phone TEXT NOT NULL DEFAULT '',
        closed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      INSERT INTO repair_requests_new (
        id, user_id, watch_brand, watch_model, issue_description, status,
        staff_notes, amount, walk_in, customer_name, customer_phone, closed,
        created_at, updated_at
      )
      SELECT
        id, user_id, watch_brand, watch_model, issue_description,
        CASE
          WHEN status IN ('submitted', 'received') THEN 'pending'
          WHEN status = 'ready' THEN 'for_pickup'
          WHEN status = 'completed' THEN 'done'
          WHEN status IN ('pending', 'in_progress', 'for_pickup', 'cancelled', 'done') THEN status
          ELSE 'pending'
        END,
        staff_notes, amount,
        IFNULL(walk_in, 0), IFNULL(customer_name, ''), IFNULL(customer_phone, ''),
        CASE
          WHEN IFNULL(closed, 0) = 1 THEN 1
          WHEN status IN ('completed', 'cancelled', 'done') THEN 1
          ELSE 0
        END,
        created_at, updated_at
      FROM repair_requests;
      DROP TABLE repair_requests;
      ALTER TABLE repair_requests_new RENAME TO repair_requests;
      COMMIT;
      PRAGMA foreign_keys = ON;
    `);
  }
}

export function ensureWalkInUser(db: DatabaseSync) {
  const existing = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(WALK_IN_USER_EMAIL) as { id: number } | undefined;
  if (existing) return existing.id;

  const result = db
    .prepare(
      `INSERT INTO users (email, password_hash, role, email_verified, verification_token, verification_expires)
       VALUES (?, ?, 'user', 1, NULL, NULL)`,
    )
    .run(
      WALK_IN_USER_EMAIL,
      bcrypt.hashSync(`walkin-${Date.now()}-${Math.random()}`, 10),
    );
  return Number(result.lastInsertRowid);
}

function createSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
      email_verified INTEGER NOT NULL DEFAULT 0,
      verification_token TEXT,
      verification_expires TEXT
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
      category TEXT NOT NULL,
      amount REAL NOT NULL CHECK (amount >= 0),
      date TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      created_by INTEGER NOT NULL REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS inventory_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
      unit_cost REAL NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
      reorder_at INTEGER NOT NULL DEFAULT 0 CHECK (reorder_at >= 0)
    );

    CREATE TABLE IF NOT EXISTS repair_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      watch_brand TEXT NOT NULL,
      watch_model TEXT NOT NULL DEFAULT '',
      issue_description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'in_progress', 'for_pickup', 'cancelled', 'done')),
      staff_notes TEXT NOT NULL DEFAULT '',
      amount REAL NOT NULL DEFAULT 0 CHECK (amount >= 0),
      walk_in INTEGER NOT NULL DEFAULT 0,
      customer_name TEXT NOT NULL DEFAULT '',
      customer_phone TEXT NOT NULL DEFAULT '',
      closed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS carousel_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL UNIQUE,
      original_name TEXT NOT NULL,
      alt_text TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);

  migrateUsersTable(db);
  migrateRepairRequests(db);
}

function seed(db: DatabaseSync) {
  const userCount = db.prepare("SELECT COUNT(*) AS count FROM users").get() as {
    count: number;
  };

  if (userCount.count === 0) {
    const insertUser = db.prepare(
      `INSERT INTO users (email, password_hash, role, email_verified, verification_token, verification_expires)
       VALUES (?, ?, ?, 1, NULL, NULL)`,
    );
    insertUser.run(
      "admin@gassy.local",
      bcrypt.hashSync("admin123", 10),
      "admin",
    );
    insertUser.run(
      "user@gassy.local",
      bcrypt.hashSync("user123", 10),
      "user",
    );
  }

  const itemCount = db
    .prepare("SELECT COUNT(*) AS count FROM inventory_items")
    .get() as { count: number };

  if (itemCount.count === 0) {
    const insertItem = db.prepare(
      `INSERT INTO inventory_items (sku, name, quantity, unit_cost, reorder_at)
       VALUES (?, ?, ?, ?, ?)`,
    );
    insertItem.run("GS-SPR-01", "Mainspring (generic)", 12, 18.5, 5);
    insertItem.run("GS-CRW-02", "Crown & stem set", 8, 24.0, 4);
    insertItem.run("GS-GLS-03", "Crystal gasket pack", 3, 6.75, 6);
    insertItem.run("GS-OIL-04", "Watch oil kit", 2, 42.0, 2);
    insertItem.run("GS-BAT-05", "Battery assortment", 40, 1.25, 15);
  }

  const txCount = db
    .prepare("SELECT COUNT(*) AS count FROM transactions")
    .get() as { count: number };

  if (txCount.count === 0) {
    const admin = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get("admin@gassy.local") as { id: number };
    const insertTx = db.prepare(
      `INSERT INTO transactions (type, category, amount, date, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    insertTx.run(
      "income",
      "Service",
      185,
      "2026-10-01",
      "Full service — Seiko 5",
      admin.id,
    );
    insertTx.run(
      "income",
      "Parts",
      65,
      "2026-10-05",
      "Crystal replacement",
      admin.id,
    );
    insertTx.run(
      "expense",
      "Supplies",
      92.4,
      "2026-10-08",
      "Oil kit restock",
      admin.id,
    );
    insertTx.run(
      "expense",
      "Tools",
      140,
      "2026-10-12",
      "Movement holder",
      admin.id,
    );
  }

  const repairCount = db
    .prepare("SELECT COUNT(*) AS count FROM repair_requests")
    .get() as { count: number };

  if (repairCount.count === 0) {
    const customer = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get("user@gassy.local") as { id: number } | undefined;
    if (customer) {
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO repair_requests
          (user_id, watch_brand, watch_model, issue_description, status, staff_notes,
           amount, walk_in, customer_name, customer_phone, closed, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, '', '', 0, ?, ?)`,
      ).run(
        customer.id,
        "Seiko",
        "5 Sports",
        "Running fast and winding feels rough.",
        "in_progress",
        "Movement opened; cleaning in progress.",
        3500,
        now,
        now,
      );
    }
  }
}

export function getDb(): DatabaseSync {
  const globalDb = globalThis as GlobalDb;
  if (!globalDb.__gassyDb) {
    fs.mkdirSync(getDataDir(), { recursive: true });
    globalDb.__gassyDb = new DatabaseSync(getDbPath());
  }

  createSchema(globalDb.__gassyDb);
  seed(globalDb.__gassyDb);
  ensureWalkInUser(globalDb.__gassyDb);
  return globalDb.__gassyDb;
}
