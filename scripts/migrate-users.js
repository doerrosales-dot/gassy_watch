const { DatabaseSync } = require("node:sqlite");
const path = require("node:path");

const dbPath = path.join(__dirname, "..", "data", "gassy.db");
const db = new DatabaseSync(dbPath);

function ensureColumn(column, definition) {
  const cols = db.prepare("PRAGMA table_info(users)").all();
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE users ADD COLUMN ${column} ${definition}`);
    console.log("added", column);
  } else {
    console.log("exists", column);
  }
}

ensureColumn("email_verified", "INTEGER NOT NULL DEFAULT 0");
ensureColumn("verification_token", "TEXT");
ensureColumn("verification_expires", "TEXT");

db.prepare(
  "UPDATE users SET email_verified = 1 WHERE email IN (?, ?)",
).run("admin@gassy.local", "user@gassy.local");

console.log(
  "columns:",
  db.prepare("PRAGMA table_info(users)").all().map((c) => c.name),
);
