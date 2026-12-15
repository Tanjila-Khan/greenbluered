import fs from "fs";
import path from "path";
import crypto from "crypto";
import { DatabaseSync } from "node:sqlite";

const dataDir = path.join(process.cwd(), "data");
const dbFile = path.join(dataDir, "orbit.db");
const legacyFile = path.join(dataDir, "inquiries.json");

fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(dbFile);
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS inquiries (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    type TEXT NOT NULL,
    timeline TEXT NOT NULL,
    message TEXT NOT NULL,
    brief TEXT NOT NULL,
    email_status TEXT NOT NULL,
    email_error TEXT NOT NULL DEFAULT '',
    emailed_at TEXT
  );
`);

importLegacy();

export function listInquiries() {
  return db.prepare("SELECT * FROM inquiries ORDER BY created_at DESC").all().map(toInquiry);
}

export function getInquiry(id) {
  const row = db.prepare("SELECT * FROM inquiries WHERE id = ?").get(id);
  return row ? toInquiry(row) : null;
}

export function listQueued() {
  return db
    .prepare("SELECT * FROM inquiries WHERE email_status IN ('pending', 'failed') ORDER BY created_at ASC")
    .all()
    .map(toInquiry);
}

export function addInquiry(entry) {
  const item = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    emailStatus: "pending",
    emailError: "",
    emailedAt: null,
    ...entry,
  };
  db.prepare(`
    INSERT INTO inquiries (
      id, created_at, name, email, type, timeline, message, brief, email_status, email_error, emailed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    item.id,
    item.createdAt,
    item.name,
    item.email,
    item.type,
    item.timeline,
    item.message,
    item.brief,
    item.emailStatus,
    item.emailError,
    item.emailedAt,
  );
  return item;
}

export function markDelivery(id, status, error = "", emailedAt = null) {
  db.prepare(`
    UPDATE inquiries
    SET email_status = ?, email_error = ?, emailed_at = ?
    WHERE id = ?
  `).run(status, error, emailedAt, id);
  return getInquiry(id);
}

function toInquiry(row) {
  return {
    id: row.id,
    createdAt: row.created_at,
    name: row.name,
    email: row.email,
    type: row.type,
    timeline: row.timeline,
    message: row.message,
    brief: row.brief,
    emailStatus: row.email_status,
    emailError: row.email_error || "",
    emailedAt: row.emailed_at || null,
  };
}

function importLegacy() {
  const count = db.prepare("SELECT COUNT(*) AS n FROM inquiries").get().n;
  if (count) return;
  let parsed = [];
  try {
    parsed = JSON.parse(fs.readFileSync(legacyFile, "utf8"));
  } catch {
    return;
  }
  if (!Array.isArray(parsed) || !parsed.length) return;
  const insert = db.prepare(`
    INSERT INTO inquiries (
      id, created_at, name, email, type, timeline, message, brief, email_status, email_error, emailed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', '', NULL)
  `);
  for (const item of parsed) {
    if (!item || !item.id || !item.email) continue;
    insert.run(
      String(item.id),
      item.createdAt || new Date().toISOString(),
      String(item.name || ""),
      String(item.email || ""),
      String(item.type || ""),
      String(item.timeline || ""),
      String(item.message || ""),
      String(item.brief || item.message || ""),
    );
  }
}
