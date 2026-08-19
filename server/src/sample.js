import {
  STATES, MICRO, PROJECTS, FIRST, LAST, FIRM_A, FIRM_B, CITY_POOL, DEV_BY_STATE,
} from "./geo.js";
import { db } from "./db.js";

// Deterministic PRNG + weighted pick — ported verbatim from the frontend
// (rng/pick/wpick) so the seeded sample dataset is reproducible.
function rng(seed) {
  let s = seed;
  return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
}
function pick(r, a) { return a[Math.floor(r() * a.length) % a.length]; }
function wpick(r, pairs) {
  const t = pairs.reduce((a, p) => a + p[1], 0);
  let x = r() * t;
  for (const p of pairs) { x -= p[1]; if (x <= 0) return p[0]; }
  return pairs[0][0];
}
function dkey(d) { return d.toISOString().slice(0, 10); }

export function buildSample(count = 3200, seed = 20260813) {
  const r = rng(seed);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const rows = [];
  for (let i = 0; i < count; i++) {
    const place = wpick(r, CITY_POOL);
    const city = place[0], stateName = place[1];
    const type = wpick(r, [["Individual", 0.64], ["Agency", 0.36]]);
    const segment = wpick(r, [["Premium", 0.56], ["Luxury", 0.32], ["Ultra premium", 0.12]]);
    const reach = DEV_BY_STATE[stateName] || [];
    const devLinked = reach.length && r() < (type === "Agency" ? 0.58 : 0.3);
    const dev = devLinked ? pick(r, reach) : "";
    const back = Math.floor(Math.pow(r(), 1.5) * 21);
    const d = new Date(today.getTime() - back * 86400000);
    const registered = r() < (type === "Individual" ? 0.44 : 0.79);
    rows.push({
      name: pick(r, FIRST) + " " + pick(r, LAST),
      firm: pick(r, FIRM_A) + " " + pick(r, FIRM_B),
      city, state: stateName, type, segment, registered,
      micro: r() < 0.07 ? "" : (MICRO[city] ? pick(r, MICRO[city]) : "City Centre"),
      rera: registered && r() > 0.06 ? stateName.slice(0, 2).toUpperCase() + "/AG/" + (10000 + Math.floor(r() * 89999)) : "",
      affiliation: wpick(r, [["None", 0.55], ["NAR India", 0.19], ["NAREDCO", 0.13], ["CREDAI", 0.09], ["FIABCI", 0.04]]),
      market: wpick(r, [[["Primary"], 0.42], [["Secondary"], 0.31], [["Primary", "Secondary"], 0.27]]),
      txn: wpick(r, [[["Sale"], 0.62], [["Rental"], 0.16], [["Sale", "Rental"], 0.22]]),
      asset: wpick(r, [[["Residential"], 0.68], [["Commercial"], 0.14], [["Residential", "Commercial"], 0.18]]),
      developer: dev,
      project: dev && r() > 0.16 ? pick(r, PROJECTS[dev]) : "",
      projects: devLinked ? 1 + Math.floor(r() * 14) : 0,
      addedOn: dkey(d),
      source: wpick(r, [["P Plus", 0.34], ["Listings", 0.3], ["RERA", 0.23], ["PropEdge", 0.13]]),
    });
  }
  return rows;
}

const SEED_UPLOAD_ID = "seed";

export function ensureSeeded() {
  const existing = db.prepare("SELECT COUNT(*) c FROM brokers").get().c;
  if (existing > 0) return;
  const rows = buildSample();
  const now = new Date();
  const insertUpload = db.prepare(`
    INSERT INTO uploads (id, filename, is_seed, rows_added, rows_updated, rows_duplicate, status, uploaded_at_iso, uploaded_on, uploaded_at, uploaded_by)
    VALUES (@id, @filename, 1, @rows_added, 0, 0, 'ok', @uploaded_at_iso, @uploaded_on, @uploaded_at, 'system')
  `);
  const insertBroker = db.prepare(`
    INSERT INTO brokers (dedup_key, upload_id, name, firm, city, state, micro, type, segment, registered, rera, affiliation, market, txn, asset, developer, project, projects, added_on, source)
    VALUES (@dedup_key, @upload_id, @name, @firm, @city, @state, @micro, @type, @segment, @registered, @rera, @affiliation, @market, @txn, @asset, @developer, @project, @projects, @added_on, @source)
  `);

  const tx = db.transaction((rows) => {
    insertUpload.run({
      id: SEED_UPLOAD_ID,
      filename: "Seeded sample dataset",
      rows_added: rows.length,
      uploaded_at_iso: now.toISOString(),
      uploaded_on: now.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
      uploaded_at: now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
    });
    rows.forEach((b, i) => {
      insertBroker.run({
        dedup_key: "seed:" + i + ":" + (b.name + "|" + b.firm + "|" + b.city).toLowerCase(),
        upload_id: SEED_UPLOAD_ID,
        name: b.name, firm: b.firm, city: b.city, state: b.state, micro: b.micro,
        type: b.type, segment: b.segment, registered: b.registered ? 1 : 0, rera: b.rera,
        affiliation: b.affiliation, market: JSON.stringify(b.market), txn: JSON.stringify(b.txn),
        asset: JSON.stringify(b.asset), developer: b.developer, project: b.project,
        projects: b.projects, added_on: b.addedOn, source: b.source,
      });
    });
  });
  tx(rows);
}

export { SEED_UPLOAD_ID };
