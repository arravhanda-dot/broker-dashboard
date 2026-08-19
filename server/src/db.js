import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
fs.mkdirSync(DATA_DIR, { recursive: true });

const dbPath = path.join(DATA_DIR, "broker-intelligence.sqlite3");
export const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.pragma("synchronous = NORMAL");

db.exec(`
CREATE TABLE IF NOT EXISTS uploads (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  is_seed INTEGER NOT NULL DEFAULT 0,
  rows_added INTEGER NOT NULL DEFAULT 0,
  rows_updated INTEGER NOT NULL DEFAULT 0,
  rows_duplicate INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ok',
  status_detail TEXT,
  uploaded_at_iso TEXT NOT NULL,
  uploaded_on TEXT NOT NULL,
  uploaded_at TEXT NOT NULL,
  uploaded_by TEXT
);

CREATE TABLE IF NOT EXISTS brokers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dedup_key TEXT NOT NULL,
  upload_id TEXT REFERENCES uploads(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  firm TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  micro TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL,
  segment TEXT NOT NULL,
  registered INTEGER NOT NULL DEFAULT 0,
  rera TEXT NOT NULL DEFAULT '',
  affiliation TEXT NOT NULL DEFAULT 'None',
  market TEXT NOT NULL DEFAULT '[]',
  txn TEXT NOT NULL DEFAULT '[]',
  asset TEXT NOT NULL DEFAULT '[]',
  developer TEXT NOT NULL DEFAULT '',
  project TEXT NOT NULL DEFAULT '',
  projects INTEGER NOT NULL DEFAULT 0,
  added_on TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'Unspecified',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_brokers_dedup ON brokers(dedup_key);
CREATE INDEX IF NOT EXISTS idx_brokers_upload ON brokers(upload_id);
CREATE INDEX IF NOT EXISTS idx_brokers_state ON brokers(state);
CREATE INDEX IF NOT EXISTS idx_brokers_city ON brokers(city);
CREATE INDEX IF NOT EXISTS idx_brokers_added_on ON brokers(added_on);
CREATE INDEX IF NOT EXISTS idx_brokers_developer ON brokers(developer);
CREATE INDEX IF NOT EXISTS idx_brokers_source ON brokers(source);
`);

export function resetDatabase({ keepSeed = true } = {}) {
  const tx = db.transaction(() => {
    if (keepSeed) {
      db.prepare(`DELETE FROM brokers WHERE upload_id IN (SELECT id FROM uploads WHERE is_seed = 0)`).run();
      db.prepare(`DELETE FROM uploads WHERE is_seed = 0`).run();
    } else {
      db.prepare(`DELETE FROM brokers`).run();
      db.prepare(`DELETE FROM uploads`).run();
    }
  });
  tx();
}

/**
 * Real uploads always take over from the seeded demo dataset: once the
 * user has ingested at least one real file, every query should see only
 * their data, not a mix with the synthetic sample. The sample reappears
 * automatically once all real uploads are removed/reset.
 */
export function getDataScope() {
  const hasReal = db.prepare("SELECT COUNT(*) c FROM uploads WHERE is_seed = 0 AND (rows_added > 0 OR rows_updated > 0)").get().c > 0;
  if (!hasReal) return { sql: "1=1", params: [] };
  return { sql: "upload_id IN (SELECT id FROM uploads WHERE is_seed = 0)", params: [] };
}

export default db;
