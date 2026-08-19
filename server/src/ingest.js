import fs from "node:fs";
import { parse as parseCsv } from "csv-parse";
import ExcelJS from "exceljs";
import { db } from "./db.js";

function dkey(d) { return d.toISOString().slice(0, 10); }
function todayKey() { return dkey(new Date()); }

const SOURCES = ["P Plus", "Listings", "RERA", "PropEdge"];
function normSource(v) {
  const s = (v || "").toLowerCase().replace(/[^a-z]/g, "");
  if (!s) return "Unspecified";
  if (s.indexOf("pplus") > -1 || s === "pe" || s.indexOf("peplus") > -1) return "P Plus";
  if (s.indexOf("list") > -1 || s.indexOf("portal") > -1) return "Listings";
  if (s.indexOf("rera") > -1) return "RERA";
  if (s.indexOf("edge") > -1) return "PropEdge";
  return "Unspecified";
}

/**
 * Turn a raw header+rows matrix into normalized broker records — a direct
 * port of parseRows() from the frontend prototype, so a CSV/XLSX that
 * worked in the browser prototype parses identically here.
 */
export function parseMatrix(matrix) {
  if (!matrix || matrix.length < 2) return [];
  const head = matrix[0].map((h) => String(h ?? "").toLowerCase().replace(/[^a-z]/g, ""));
  const at = (c, names) => {
    for (const n of names) {
      const i = head.indexOf(n);
      if (i > -1 && c[i] != null && String(c[i]).trim()) return String(c[i]).trim();
    }
    return "";
  };
  const today = todayKey();
  const out = [];
  for (let i = 1; i < matrix.length; i++) {
    const c = matrix[i];
    if (!c || !c.length) continue;
    const reg = at(c, ["registration", "registered", "rerastatus", "status", "registrationstatus"]);
    const rera = at(c, ["reranumber", "rerano", "registrationnumber", "reraid"]);
    const list = (v, all) => {
      const s = v.toLowerCase();
      const hit = all.filter((x) => s.indexOf(x.toLowerCase()) > -1);
      return hit.length ? hit : [all[0]];
    };
    const typeRaw = at(c, ["type", "brokertype", "category", "classification"]) || "Individual";
    const type = /agenc|firm|compan|channel/i.test(typeRaw) ? "Agency" : "Individual";
    const segRaw = at(c, ["segment", "dealsegment"]) || "Premium";
    const segment = /ultra/i.test(segRaw) ? "Ultra premium" : /lux/i.test(segRaw) ? "Luxury" : "Premium";
    const affRaw = at(c, ["affiliation", "professionalaffiliation", "association", "membership"]);
    const affiliation = /nar\b|narindia/i.test(affRaw) ? "NAR India" : /naredco|nardeco/i.test(affRaw) ? "NAREDCO" : /credai/i.test(affRaw) ? "CREDAI" : /fiabci/i.test(affRaw) ? "FIABCI" : "None";
    const dateRaw = at(c, ["addedon", "dateadded", "collectedon", "date", "createdon"]);
    const d = dateRaw ? new Date(dateRaw) : null;
    const name = at(c, ["name", "brokername", "fullname", "contactname"]) || ("Broker " + i);
    const firm = at(c, ["firm", "firmname", "company", "agencyname", "organisation"]) || "—";
    const city = at(c, ["city", "location"]) || "—";
    if (!name && !firm && !city) continue;
    out.push({
      name, firm, city,
      state: at(c, ["state", "region"]) || "—",
      micro: at(c, ["micromarket", "micromkt", "locality", "sector", "area"]),
      type, segment,
      registered: /^y|^t|^1|reg/i.test(reg) ? !/unreg|not/i.test(reg) : !!rera,
      rera, affiliation,
      market: list(at(c, ["market", "primarysecondary", "mandate", "marketsegment"]), ["Primary", "Secondary"]),
      txn: list(at(c, ["transaction", "salerental", "dealtype", "transactiontype"]), ["Sale", "Rental"]),
      asset: list(at(c, ["asset", "assetclass", "residentialcommercial", "propertytype"]), ["Residential", "Commercial"]),
      developer: at(c, ["developer", "developerlinked", "builder", "developername"]),
      project: at(c, ["project", "projectname", "linkedproject", "projectmapped"]),
      projects: parseInt(at(c, ["projects", "projectslinked", "projectcount", "linkedprojects"]) || "0", 10) || 0,
      addedOn: d && !isNaN(d.getTime()) ? dkey(d) : today,
      source: normSource(at(c, ["source", "datasource", "sourcedfrom", "collectedfrom", "channel"])),
    });
  }
  return out;
}

/** Streaming CSV parse — handles arbitrarily large files without buffering the whole thing in memory. */
export function parseCsvFileStreaming(filePath) {
  return new Promise((resolve, reject) => {
    const matrix = [];
    const parser = fs.createReadStream(filePath).pipe(
      parseCsv({ relax_column_count: true, skip_empty_lines: true, bom: true, trim: true })
    );
    parser.on("readable", () => {
      let record;
      while ((record = parser.read()) !== null) matrix.push(record);
    });
    parser.on("error", reject);
    parser.on("end", () => resolve(matrix));
  });
}

function cellToText(v) {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "object") {
    if ("result" in v) return cellToText(v.result); // formula cell
    if (Array.isArray(v.richText)) return v.richText.map((r) => r.text).join("");
    if ("text" in v) return String(v.text);
  }
  return String(v);
}

/** Streaming XLSX parse via exceljs — reads only the first worksheet, row by row, so multi-hundred-MB workbooks don't need to fit in memory at once. */
export async function parseXlsxFileStreaming(filePath) {
  const matrix = [];
  const reader = new ExcelJS.stream.xlsx.WorkbookReader(filePath, { entries: "emit", sharedStrings: "cache", styles: "ignore", worksheets: "emit" });
  let firstSheetId = null;
  for await (const worksheetReader of reader) {
    if (firstSheetId === null) firstSheetId = worksheetReader.id;
    if (worksheetReader.id !== firstSheetId) continue; // only the first sheet, matching the browser prototype
    for await (const row of worksheetReader) {
      const values = row.values; // 1-indexed; values[0] is undefined
      const line = [];
      for (let i = 1; i < values.length; i++) line.push(cellToText(values[i]));
      if (line.some((c) => c !== "")) matrix.push(line);
    }
  }
  return matrix;
}

export function dedupKey(rec) {
  return (rec.name + "|" + rec.firm + "|" + rec.city).toLowerCase();
}

const selectByKey = db.prepare("SELECT * FROM brokers WHERE dedup_key = ?");
const insertBroker = db.prepare(`
  INSERT INTO brokers (dedup_key, upload_id, name, firm, city, state, micro, type, segment, registered, rera, affiliation, market, txn, asset, developer, project, projects, added_on, source)
  VALUES (@dedup_key, @upload_id, @name, @firm, @city, @state, @micro, @type, @segment, @registered, @rera, @affiliation, @market, @txn, @asset, @developer, @project, @projects, @added_on, @source)
`);
const updateBroker = db.prepare(`
  UPDATE brokers SET developer=@developer, project=@project, projects=@projects, micro=@micro, rera=@rera, registered=@registered
  WHERE id=@id
`);

/**
 * Insert/update/skip one parsed record against the current broker table,
 * mirroring the dedup + "changed fields get updated" rule from onFile()
 * in the frontend prototype. Returns "added" | "updated" | "duplicate".
 */
export function upsertRecord(rec, uploadId) {
  const key = dedupKey(rec);
  const existing = selectByKey.get(key);
  if (!existing) {
    insertBroker.run({
      dedup_key: key,
      upload_id: uploadId,
      name: rec.name, firm: rec.firm, city: rec.city, state: rec.state, micro: rec.micro,
      type: rec.type, segment: rec.segment, registered: rec.registered ? 1 : 0, rera: rec.rera,
      affiliation: rec.affiliation, market: JSON.stringify(rec.market), txn: JSON.stringify(rec.txn),
      asset: JSON.stringify(rec.asset), developer: rec.developer, project: rec.project,
      projects: rec.projects, added_on: rec.addedOn, source: rec.source,
    });
    return "added";
  }
  const changed =
    (rec.developer && rec.developer !== existing.developer) ||
    (rec.project && rec.project !== existing.project) ||
    (rec.micro && rec.micro !== existing.micro) ||
    (rec.projects && rec.projects !== existing.projects);
  if (!changed) return "duplicate";
  updateBroker.run({
    id: existing.id,
    developer: rec.developer || existing.developer,
    project: rec.project || existing.project,
    projects: rec.projects || existing.projects,
    micro: rec.micro || existing.micro,
    rera: rec.rera || existing.rera,
    registered: rec.rera ? 1 : existing.registered,
  });
  return "updated";
}

export async function ingestFile(filePath, originalName, uploadId) {
  if (/\.xls$/i.test(originalName)) {
    throw new Error("Legacy .xls files aren't supported — please re-save as .xlsx or .csv and re-upload.");
  }
  const matrixPromise = /\.xlsx$/i.test(originalName)
    ? parseXlsxFileStreaming(filePath)
    : parseCsvFileStreaming(filePath);
  return matrixPromise.then((matrix) => {
    const records = parseMatrix(matrix);
    let added = 0, updated = 0, duplicate = 0;
    const tx = db.transaction((recs) => {
      for (const rec of recs) {
        const result = upsertRecord(rec, uploadId);
        if (result === "added") added++;
        else if (result === "updated") updated++;
        else duplicate++;
      }
    });
    tx(records);
    return { added, updated, duplicate, total: records.length };
  });
}

export { SOURCES };
