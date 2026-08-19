import { Router } from "express";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { db, resetDatabase } from "../db.js";
import { ingestFile } from "../ingest.js";

const router = Router();

const uploadDir = path.join(os.tmpdir(), "broker-intelligence-uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname)),
  }),
  limits: { fileSize: 1024 * 1024 * 1024, files: 50 }, // 1GB / file, up to 50 files per request
  fileFilter: (req, file, cb) => {
    if (/\.(csv|xlsx|xls)$/i.test(file.originalname)) cb(null, true);
    else cb(new Error("Only .csv, .xlsx and .xls files are accepted"));
  },
});

function uploadRowToLog(row) {
  return {
    id: row.id,
    name: row.filename,
    added: row.rows_added,
    updated: row.rows_updated,
    dupes: row.rows_duplicate,
    status: row.status,
    statusDetail: row.status_detail,
    on: row.uploaded_on,
    at: row.uploaded_at,
    isSeed: !!row.is_seed,
  };
}

router.get("/", (req, res) => {
  const rows = db.prepare("SELECT * FROM uploads WHERE is_seed = 0 ORDER BY uploaded_at_iso DESC").all();
  res.json({ uploads: rows.map(uploadRowToLog) });
});

router.post("/", upload.array("files", 50), async (req, res) => {
  const files = req.files || [];
  if (!files.length) return res.status(400).json({ error: "No files received" });

  const insertUpload = db.prepare(`
    INSERT INTO uploads (id, filename, is_seed, rows_added, rows_updated, rows_duplicate, status, status_detail, uploaded_at_iso, uploaded_on, uploaded_at, uploaded_by)
    VALUES (@id, @filename, 0, 0, 0, 0, 'pending', NULL, @uploaded_at_iso, @uploaded_on, @uploaded_at, @uploaded_by)
  `);
  const updateUpload = db.prepare(`
    UPDATE uploads SET rows_added=@rows_added, rows_updated=@rows_updated, rows_duplicate=@rows_duplicate, status=@status, status_detail=@status_detail
    WHERE id=@id
  `);

  const results = [];
  for (const file of files) {
    const id = "u" + Date.now() + "-" + crypto.randomBytes(4).toString("hex");
    const now = new Date();
    const row = {
      id, filename: file.originalname,
      uploaded_at_iso: now.toISOString(),
      uploaded_on: now.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
      uploaded_at: now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
      uploaded_by: req.body.uploadedBy || null,
    };
    insertUpload.run(row); // must exist before ingestFile() inserts brokers referencing it (FK)

    let summary = { added: 0, updated: 0, duplicate: 0, total: 0 };
    let status = "ok", statusDetail = null;
    try {
      summary = await ingestFile(file.path, file.originalname, id);
      if (summary.total === 0) { status = "empty"; statusDetail = "No usable rows found in file"; }
    } catch (err) {
      status = "error";
      statusDetail = err.message || "Could not parse file";
    } finally {
      fs.unlink(file.path, () => {});
    }
    Object.assign(row, {
      rows_added: summary.added, rows_updated: summary.updated, rows_duplicate: summary.duplicate,
      status, status_detail: statusDetail,
    });
    updateUpload.run(row);
    results.push(uploadRowToLog(row));
  }

  res.json({ results });
});

router.patch("/:id", (req, res) => {
  const name = (req.body?.name || "").trim();
  if (!name) return res.status(400).json({ error: "name is required" });
  const info = db.prepare("UPDATE uploads SET filename = ? WHERE id = ? AND is_seed = 0").run(name, req.params.id);
  if (!info.changes) return res.status(404).json({ error: "Upload not found" });
  res.json({ ok: true });
});

router.delete("/:id", (req, res) => {
  const tx = db.transaction((id) => {
    db.prepare("DELETE FROM brokers WHERE upload_id = ?").run(id);
    db.prepare("DELETE FROM uploads WHERE id = ? AND is_seed = 0").run(id);
  });
  tx(req.params.id);
  res.json({ ok: true });
});

router.post("/reset", (req, res) => {
  resetDatabase({ keepSeed: true });
  res.json({ ok: true });
});

export default router;
