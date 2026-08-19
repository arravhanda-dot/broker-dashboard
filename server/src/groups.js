// Filter-dimension definitions — ported from GROUPS in the frontend
// prototype. Each group knows how to turn a selected value into a SQL
// predicate (for server-side filtering) and how to test a single in-memory
// broker record (for the analytics/panel computations that run on an
// already-filtered row set).

export const QUAL = [
  ["Developer not mapped", (b) => !b.developer, "developer = ''"],
  ["Project not mapped", (b) => !!b.developer && !b.project, "developer != '' AND project = ''"],
  ["RERA no. missing", (b) => b.registered && !b.rera, "registered = 1 AND rera = ''"],
  ["Micro market missing", (b) => !b.micro, "micro = ''"],
  ["City / state missing", (b) => !b.city || b.city === "—" || !b.state || b.state === "—", "(city = '' OR city = '—' OR state = '' OR state = '—')"],
];

export function qualIssues(b) {
  return QUAL.filter((q) => q[1](b)).map((q) => q[0]);
}

// value -> { sql, params, test }
function eqPredicate(col) {
  return (v) => ({ sql: `${col} = ?`, params: [v], test: (b) => b[col] === v });
}

function jsonMemberPredicate(col) {
  return (v) => ({
    sql: `EXISTS (SELECT 1 FROM json_each(brokers.${col}) je WHERE je.value = ?)`,
    params: [v],
    test: (b) => Array.isArray(b[col]) && b[col].indexOf(v) > -1,
  });
}

const linkagePredicate = (v) => {
  if (v === "Developer linked") return { sql: "developer != ''", params: [], test: (b) => !!b.developer };
  if (v === "Project linked") return { sql: "projects > 0", params: [], test: (b) => b.projects > 0 };
  return { sql: "developer = ''", params: [], test: (b) => !b.developer }; // Independent
};

const qualityPredicate = (v) => {
  const q = QUAL.find((x) => x[0] === v);
  if (!q) return { sql: "0", params: [], test: () => false };
  return { sql: q[2], params: [], test: q[1] };
};

const intakePredicate = (v) => {
  const days = v === "Today" ? 1 : v === "Last 7 days" ? 7 : 30;
  return {
    sql: `julianday('now') - julianday(added_on) < ?`,
    params: [days],
    test: (b) => {
      const t = new Date();
      t.setHours(0, 0, 0, 0);
      return (t.getTime() - new Date(b.addedOn + "T00:00:00").getTime()) / 86400000 < days;
    },
  };
};

export const GROUPS = [
  { key: "registration", label: "Registration", options: ["Registered", "Unregistered"], predicate: (v) => ({ sql: "registered = ?", params: [v === "Registered" ? 1 : 0], test: (b) => (b.registered ? "Registered" : "Unregistered") === v }) },
  { key: "type", label: "Broker type", options: ["Individual", "Agency"], predicate: eqPredicate("type") },
  { key: "segment", label: "Deal segment", options: ["Premium", "Luxury", "Ultra premium"], predicate: eqPredicate("segment") },
  { key: "affiliation", label: "Affiliation", options: ["NAR India", "NAREDCO", "CREDAI", "FIABCI", "None"], predicate: eqPredicate("affiliation") },
  { key: "market", label: "Primary / secondary", options: ["Primary", "Secondary"], predicate: jsonMemberPredicate("market") },
  { key: "txn", label: "Sale / rental", options: ["Sale", "Rental"], predicate: jsonMemberPredicate("txn") },
  { key: "asset", label: "Residential / commercial", options: ["Residential", "Commercial"], predicate: jsonMemberPredicate("asset") },
  { key: "linkage", label: "Linkage", options: ["Developer linked", "Project linked", "Independent"], predicate: linkagePredicate },
  { key: "developer", label: "Developer", dynamic: "developer", cap: 20, predicate: eqPredicate("developer") },
  { key: "project", label: "Project", dynamic: "project", cap: 24, predicate: eqPredicate("project") },
  { key: "state", label: "State", dynamic: "state", cap: 200, predicate: eqPredicate("state") },
  { key: "city", label: "City", dynamic: "city", cap: 120, predicate: eqPredicate("city") },
  { key: "micro", label: "Micro market", dynamic: "micro", cap: 200, predicate: eqPredicate("micro") },
  { key: "quality", label: "Data gaps", options: QUAL.map((q) => q[0]), predicate: qualityPredicate },
  { key: "source", label: "Data source", options: ["P Plus", "Listings", "RERA", "PropEdge", "Unspecified"], predicate: eqPredicate("source") },
  { key: "intake", label: "Added", options: ["Today", "Last 7 days", "Last 30 days"], predicate: intakePredicate },
];

export const GROUP_MAP = Object.fromEntries(GROUPS.map((g) => [g.key, g]));

/**
 * Build a SQL WHERE clause (without the leading WHERE) + params for the
 * given active filter selection, mirroring Component.matches() in the
 * frontend. `skipKey` excludes one dimension (used to compute live counts
 * for that dimension's own dropdown). `skipDay` excludes the isolated-day
 * filter (used for the 21-day intake chart, which must see every day).
 */
export function buildWhere(sel, { q, day, skipKey, skipDay } = {}) {
  const clauses = [];
  const params = [];

  if (day && !skipDay) {
    clauses.push("added_on = ?");
    params.push(day);
  }

  for (const g of GROUPS) {
    if (g.key === skipKey) continue;
    const vals = sel && sel[g.key];
    if (!vals || !vals.length) continue;
    const preds = vals.map((v) => g.predicate(v));
    clauses.push("(" + preds.map((p) => p.sql).join(" OR ") + ")");
    preds.forEach((p) => params.push(...p.params));
  }

  const query = (q || "").trim();
  if (query) {
    clauses.push(
      "(name LIKE ? OR firm LIKE ? OR city LIKE ? OR state LIKE ? OR micro LIKE ? OR rera LIKE ? OR developer LIKE ? OR project LIKE ?)"
    );
    const like = `%${query.replace(/[%_]/g, (c) => "\\" + c)}%`;
    for (let i = 0; i < 8; i++) params.push(like);
  }

  return { sql: clauses.length ? clauses.join(" AND ") : "1=1", params };
}

export function rowToBroker(row) {
  return {
    id: row.id,
    uploadId: row.upload_id,
    name: row.name,
    firm: row.firm,
    city: row.city,
    state: row.state,
    micro: row.micro,
    type: row.type,
    segment: row.segment,
    registered: !!row.registered,
    rera: row.rera,
    affiliation: row.affiliation,
    market: JSON.parse(row.market || "[]"),
    txn: JSON.parse(row.txn || "[]"),
    asset: JSON.parse(row.asset || "[]"),
    developer: row.developer,
    project: row.project,
    projects: row.projects,
    addedOn: row.added_on,
    source: row.source,
  };
}
