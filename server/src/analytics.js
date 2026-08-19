import { db, getDataScope } from "./db.js";
import { GROUPS, GROUP_MAP, QUAL, buildWhere, rowToBroker } from "./groups.js";
import { ZONE_OF, ZONES, ZONE_ORDER } from "./geo.js";

function dkey(d) { return d.toISOString().slice(0, 10); }
function dlabel(k) { const d = new Date(k + "T00:00:00"); return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }); }
function today0() { const t = new Date(); t.setHours(0, 0, 0, 0); return t; }

function scopedWhere(sel, opts) {
  const scope = getDataScope();
  const w = buildWhere(sel, opts);
  return { sql: `${scope.sql} AND ${w.sql}`, params: [...scope.params, ...w.params] };
}

function countWhere(sql, params) {
  return db.prepare(`SELECT COUNT(*) c FROM brokers WHERE ${sql}`).get(...params).c;
}

// ---------------------------------------------------------------------
// Table: filtered / sorted / paginated broker rows
// ---------------------------------------------------------------------
const SORT_COLS = {
  name: "name COLLATE NOCASE",
  place: "state COLLATE NOCASE, city COLLATE NOCASE",
  type: "type COLLATE NOCASE",
  segment: "segment COLLATE NOCASE",
  projects: "projects",
  added: "added_on",
};

export function getBrokersPage({ sel, q, day, sort = { key: "added", dir: -1 }, page = 1, pageSize = 12 }) {
  const scope = getDataScope();
  const where = scopedWhere(sel, { q, day });
  const total = countWhere(where.sql, where.params);
  const allInScope = countWhere(scope.sql, scope.params);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const curPage = Math.min(Math.max(1, page), pages);
  const orderCol = SORT_COLS[sort.key] || SORT_COLS.added;
  const dir = sort.dir === 1 ? "ASC" : "DESC";
  const rows = db
    .prepare(`SELECT * FROM brokers WHERE ${where.sql} ORDER BY ${orderCol} ${dir} LIMIT ? OFFSET ?`)
    .all(...where.params, pageSize, (curPage - 1) * pageSize)
    .map(rowToBroker);
  return { rows, total, totalAll: allInScope, pages, page: curPage, pageSize };
}

export function getAllFilteredRows({ sel, q, day }, limit = null) {
  const where = scopedWhere(sel, { q, day });
  const sql = `SELECT * FROM brokers WHERE ${where.sql}` + (limit ? ` LIMIT ${limit}` : "");
  return db.prepare(sql).all(...where.params).map(rowToBroker);
}

// ---------------------------------------------------------------------
// Hero + daily intake (21 days)
// ---------------------------------------------------------------------
export function getIntake({ sel, q, day }) {
  const scope = getDataScope();
  // day filter is intentionally skipped so the 21-day chart always shows
  // every day even while one day is isolated (mirrors matches(b,null,true)).
  const baseNoDay = scopedWhere(sel, { q, skipDay: true });
  const t0 = today0();
  const days = [];
  for (let i = 20; i >= 0; i--) days.push(dkey(new Date(t0.getTime() - i * 86400000)));

  const rows = db
    .prepare(`SELECT added_on, COUNT(*) c FROM brokers WHERE ${baseNoDay.sql} AND added_on >= ? GROUP BY added_on`)
    .all(...baseNoDay.params, days[0]);
  const dayMap = new Map(rows.map((r) => [r.added_on, r.c]));
  const counts = days.map((k) => dayMap.get(k) || 0);
  const dayMax = Math.max(1, ...counts);
  const newToday = dayMap.get(days[20]) || 0;
  const newYest = dayMap.get(days[19]) || 0;
  const new7 = days.slice(14).reduce((a, k) => a + (dayMap.get(k) || 0), 0);
  const prev7 = days.slice(7, 14).reduce((a, k) => a + (dayMap.get(k) || 0), 0);
  const wowPct = prev7 ? Math.round(((new7 - prev7) / prev7) * 1000) / 10 : 0;

  return {
    days: days.map((k, i) => ({ key: k, label: dlabel(k), count: dayMap.get(k) || 0, isToday: i === 20, isThisWeek: i >= 14 })),
    dayMax, newToday, newYest, new7, prev7, wowPct,
  };
}

export function getHero({ sel, q, day }) {
  const where = scopedWhere(sel, { q, day });
  const total = countWhere(where.sql, where.params);
  const registered = countWhere(`${where.sql} AND registered = 1`, where.params);
  const devLinked = countWhere(`${where.sql} AND developer != ''`, where.params);
  const states = db.prepare(`SELECT COUNT(DISTINCT state) c FROM brokers WHERE ${where.sql}`).get(...where.params).c;
  const cities = db.prepare(`SELECT COUNT(DISTINCT city) c FROM brokers WHERE ${where.sql}`).get(...where.params).c;
  const intake = getIntake({ sel, q, day });
  return {
    total, registered, unregistered: total - registered, devLinked, states, cities,
    newToday: intake.newToday, newYest: intake.newYest, new7: intake.new7, prev7: intake.prev7, wowPct: intake.wowPct,
  };
}

// ---------------------------------------------------------------------
// Statewise + dealing-mix split
// ---------------------------------------------------------------------
const MIX = [
  { key: "Residential only", color: "#5B9DFF" },
  { key: "Commercial only", color: "#F5B458" },
  { key: "Rental mandates", color: "#A78BFA" },
  { key: "Mixed / multiple", color: "#3DD4A7" },
];
function splitOf(b) {
  const a = b.asset, t = b.txn;
  if (a.length === 1 && a[0] === "Residential" && t.indexOf("Rental") === -1) return "Residential only";
  if (a.length === 1 && a[0] === "Commercial" && t.indexOf("Rental") === -1) return "Commercial only";
  if (t.indexOf("Rental") > -1 && t.length === 1) return "Rental mandates";
  return "Mixed / multiple";
}

export function getStatewise({ sel, q, day, split, cap = 9 }) {
  const where = scopedWhere(sel, { q, day });
  const rows = getAllFilteredRows({ sel, q, day });
  const splitSet = rows;
  const mixSet = split ? rows.filter((b) => splitOf(b) === split) : rows;

  const stateMap = new Map();
  splitSet.forEach((b) => stateMap.set(b.state, (stateMap.get(b.state) || 0) + 1));
  const stateSorted = [...stateMap.entries()].sort((a, b) => b[1] - a[1]);
  const stateMax = stateSorted.length ? stateSorted[0][1] : 1;
  const splitN = splitSet.length || 1;

  const mixTotals = new Map();
  splitSet.forEach((b) => { const k = splitOf(b); mixTotals.set(k, (mixTotals.get(k) || 0) + 1); });

  const byStateMix = new Map();
  splitSet.forEach((b) => {
    let m = byStateMix.get(b.state);
    if (!m) { m = {}; byStateMix.set(b.state, m); }
    const k = splitOf(b);
    m[k] = (m[k] || 0) + 1;
  });

  const stateBars = stateSorted.slice(0, cap).map(([name, count]) => ({
    name, count, pct: Math.round((count / splitN) * 100), widthPct: Math.max(2, Math.round((count / stateMax) * 100)),
    segments: MIX.filter((m) => (byStateMix.get(name) || {})[m.key]).map((m) => ({
      key: m.key, color: m.color, count: (byStateMix.get(name) || {})[m.key] || 0,
    })),
  }));

  return {
    stateBars,
    stateCount: stateSorted.length,
    stateSorted: stateSorted.map(([name, count]) => ({ name, count })),
    mixLegend: MIX.map((m) => ({ key: m.key, color: m.color, count: mixTotals.get(m.key) || 0 })),
    mixSetCount: mixSet.length,
    splitN,
  };
}

// ---------------------------------------------------------------------
// Generic count-by-key panel builder (SQL group-by, top N)
// ---------------------------------------------------------------------
function panelFromSql(title, sub, accent, where, col, { cap = 6, gkey = null, isJsonArray = false } = {}) {
  const sql = isJsonArray
    ? `SELECT je.value AS k, COUNT(*) c FROM brokers, json_each(brokers.${col}) je WHERE ${where.sql} GROUP BY je.value ORDER BY c DESC`
    : `SELECT ${col} AS k, COUNT(*) c FROM brokers WHERE ${where.sql} AND ${col} != '' GROUP BY ${col} ORDER BY c DESC` + (cap ? ` LIMIT ${cap}` : "");
  const results = db.prepare(sql).all(...where.params);
  const base = countWhere(where.sql, where.params) || 1;
  const max = Math.max(1, ...results.map((r) => r.c));
  return {
    title, sub, accent, gkey,
    rows: results.map((r) => ({ name: r.k, count: r.c, pct: Math.round((r.c / base) * 100), widthPct: Math.max(2, Math.round((r.c / max) * 100)) })),
  };
}

function panelFromValues(title, sub, accent, where, values, gkey) {
  const base = countWhere(where.sql, where.params) || 1;
  const rows = values.map((v) => {
    const group = GROUP_MAP[gkey];
    const pred = group ? group.predicate(v) : null;
    const c = pred ? countWhere(`${where.sql} AND ${pred.sql}`, [...where.params, ...pred.params]) : 0;
    return { name: v, count: c };
  });
  const max = Math.max(1, ...rows.map((r) => r.count));
  return {
    title, sub, accent, gkey,
    rows: rows.map((r) => ({ ...r, pct: Math.round((r.count / base) * 100), widthPct: Math.max(2, Math.round((r.count / max) * 100)) })),
  };
}

function panelFromRows(title, sub, accent, rows, base, gkey) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return {
    title, sub, accent, gkey,
    rows: rows.map((r) => ({ ...r, pct: Math.round((r.count / (base || 1)) * 100), widthPct: Math.max(2, Math.round((r.count / max) * 100)) })),
  };
}

const S = { s1: "#3DD4A7", s2: "#5B9DFF", s3: "#F5B458", s4: "#A78BFA", s5: "#2DD4BF", s6: "#F472B6", bad: "#FF5C6C" };

export function getPanels({ view, sel, q, day, split }) {
  const where = scopedWhere(sel, { q, day });
  const todayKey = dkey(today0());
  const todayWhere = { sql: `${where.sql} AND added_on = ?`, params: [...where.params, todayKey] };

  const pReg = () => panelFromValues("Registered vs unregistered", "RERA registration status — click to filter", S.s1, where, ["Registered", "Unregistered"], "registration");
  const pDealing = () => {
    const asset = panelFromSql("x", "x", "x", where, "asset", { cap: 0, isJsonArray: true }).rows;
    const rental = countWhere(`${where.sql} AND EXISTS (SELECT 1 FROM json_each(brokers.txn) je WHERE je.value = 'Rental')`, where.params);
    const base = countWhere(where.sql, where.params) || 1;
    const rowMap = new Map(asset.map((r) => [r.name, r.count]));
    rowMap.set("Rental", rental);
    const rows = ["Residential", "Commercial", "Rental"].map((k) => ({ name: k, count: rowMap.get(k) || 0 }));
    return panelFromRows("Dealing in", "Residential · commercial · rental — click to filter", S.s5, rows, base, "asset");
  };
  const pSegment = () => panelFromValues("Segment based bifurcation", "Premium · luxury · ultra premium", S.s3, where, ["Premium", "Luxury", "Ultra premium"], "segment");
  const pMarket = () => panelFromValues("Primary / secondary", "Mandate market coverage", S.s2, where, ["Primary", "Secondary"], "market");
  const pTxn = () => panelFromValues("Sale / rental", "Transaction type coverage", S.s5, where, ["Sale", "Rental"], "txn");
  const pAsset = () => panelFromValues("Residential / commercial", "Asset class coverage", S.s4, where, ["Residential", "Commercial"], "asset");
  const pAff = () => panelFromValues("Professional affiliation", "Association membership", S.s6, where, ["NAR India", "NAREDCO", "CREDAI", "FIABCI", "None"], "affiliation");
  const pDev = () => panelFromSql("Brokers affiliated per builder", "Broker count on each developer's panel — click to filter", S.s1, where, "developer", { cap: 8, gkey: "developer" });
  const pProjTop = () => panelFromSql("Brokers per project", "Exact projects the brokers hold mandates on — click to filter", S.s2, where, "project", { cap: 8, gkey: "project" });
  const pProjDepth = () => {
    const buckets = [
      ["No project", `projects = 0`], ["1–2 projects", `projects BETWEEN 1 AND 2`], ["3–5 projects", `projects BETWEEN 3 AND 5`],
      ["6–9 projects", `projects BETWEEN 6 AND 9`], ["10+ projects", `projects >= 10`],
    ];
    const base = countWhere(where.sql, where.params) || 1;
    const rows = buckets.map(([name, cond]) => ({ name, count: countWhere(`${where.sql} AND ${cond}`, where.params) }));
    return panelFromRows("Project linked depth", "Brokers by number of linked projects", S.s4, rows.filter((r) => ["1–2 projects", "3–5 projects", "6–9 projects", "10+ projects", "No project"].includes(r.name)), base, null);
  };
  const pCityAll = () => panelFromSql("Citywise bifurcation", "Cities where projects are being built — click to filter", S.s5, where, "city", { cap: 20, gkey: "city" });

  if (view === "overview") return [pReg(), pDealing()];
  if (view === "states") {
    const stateAll = panelFromSql("All states — full bifurcation", `${split ? split + " only · " : ""}states in the current selection — click to filter`, S.s2, where, "state", { cap: 0, gkey: "state" });
    return [stateAll, pCityAll(), pDealing()];
  }
  if (view === "micromarkets") {
    const stateEntries = panelFromSql("States", "states with brokers on record — click to filter", S.s1, where, "state", { cap: 14, gkey: "state" });
    const cityEntries = panelFromSql("Cities", "Click a city to open its zone breakdown — north, south, east, west", S.s2, where, "city", { cap: 16, gkey: "city" });
    return [stateEntries, cityEntries, pDealing()];
  }
  if (view === "linkage") return [pDev(), pProjTop(), pProjDepth()];
  if (view === "classification") return [pSegment(), pMarket(), pTxn(), pAsset()];
  if (view === "affiliation") return [pAff(), pReg(), pSegment()];
  if (view === "intake") {
    const typeRows = ["Individual", "Agency"].map((v) => ({ name: v, count: countWhere(`${todayWhere.sql} AND type = ?`, [...todayWhere.params, v]) }));
    const todayBase = countWhere(todayWhere.sql, todayWhere.params) || 1;
    const stateRows = db.prepare(`SELECT state AS k, COUNT(*) c FROM brokers WHERE ${todayWhere.sql} AND state != '' GROUP BY state ORDER BY c DESC`).all(...todayWhere.params).map((r) => ({ name: r.k, count: r.c }));
    const mandateKeys = ["Primary", "Secondary", "Sale", "Rental", "Residential", "Commercial"];
    const mandateRows = mandateKeys.map((k) => {
      const isArrayCol = ["Primary", "Secondary"].includes(k) ? "market" : ["Sale", "Rental"].includes(k) ? "txn" : "asset";
      const c = countWhere(`${todayWhere.sql} AND EXISTS (SELECT 1 FROM json_each(brokers.${isArrayCol}) je WHERE je.value = ?)`, [...todayWhere.params, k]);
      return { name: k, count: c };
    });
    return [
      panelFromRows("New additions by type", "Today's batch", S.s1, typeRows, todayBase, null),
      panelFromRows("New additions by state", "Today's batch", S.s2, stateRows, todayBase, null),
      panelFromRows("New additions by mandate", "Today's batch", S.s5, mandateRows, todayBase, null),
    ];
  }
  return [];
}

export function getGapCards({ view, sel, q, day }) {
  const where = scopedWhere(sel, { q, day });
  const total = countWhere(where.sql, where.params) || 1;
  const spec =
    view === "linkage"
      ? [["Developer not mapped", "Brokers with no builder on record", S.bad], ["Project not mapped", "Builder known, project blank", "#F5B458"], ["RERA no. missing", "Marked registered, no number", "#A78BFA"]]
      : view === "micromarkets"
      ? [["Micro market missing", "No region recorded for the broker", S.bad], ["City / state missing", "Geography blank in the sheet", "#F5B458"]]
      : [];
  return spec.map(([label, sub, color]) => {
    const q2 = QUAL.find((x) => x[0] === label);
    const v = countWhere(`${where.sql} AND ${q2[2]}`, where.params);
    return { label, sub, value: v, pct: Math.round((v / total) * 100), color: v ? color : "#5E6A7E" };
  });
}

export function getSourceCards({ sel, q, day }) {
  const where = scopedWhere(sel, { q, day });
  const todayKey = dkey(today0());
  const todayWhere = { sql: `${where.sql} AND added_on = ?`, params: [...where.params, todayKey] };
  const srcAccent = { "P Plus": S.s1, "Listings": S.s2, "RERA": S.s3, "PropEdge": S.s4, "Unspecified": "#5E6A7E" };
  const srcNote = { "P Plus": "PE Plus project database", "Listings": "Portal and listing scrapes", "RERA": "State RERA agent registries", "PropEdge": "PropEdge banking channel", "Unspecified": "Source column missing on upload" };
  const allSources = ["P Plus", "Listings", "RERA", "PropEdge", "Unspecified"];
  const total = countWhere(where.sql, where.params) || 1;
  const todayTotal = countWhere(todayWhere.sql, todayWhere.params) || 1;
  const counts = allSources.map((k) => ({
    key: k,
    all: countWhere(`${where.sql} AND source = ?`, [...where.params, k]),
    today: countWhere(`${todayWhere.sql} AND source = ?`, [...todayWhere.params, k]),
  }));
  const present = counts.filter((c) => c.all > 0);
  const use = present.length ? present : counts;
  const maxAll = Math.max(1, ...use.map((c) => c.all));
  return use.map((c) => ({
    label: c.key, color: srcAccent[c.key], note: srcNote[c.key],
    today: c.today, total: c.all,
    pctOfPool: Math.round((c.all / total) * 100), pctOfToday: Math.round((c.today / todayTotal) * 100),
    widthPct: Math.max(2, Math.round((c.all / maxAll) * 100)),
  }));
}

export function getZone({ city, sel, q, day }) {
  const where = scopedWhere(sel, { q, day });
  const rows = getAllFilteredRows({ sel, q, day }).filter((b) => b.city === city);
  const mapped = rows.filter((b) => b.micro).length;
  const zmap = ZONE_OF[city];
  const colors = { North: "#5B9DFF", South: "#F5B458", East: "#3DD4A7", West: "#A78BFA", Central: "#2DD4BF", Citywide: "#9AA6B8" };
  const buckets = new Map();
  rows.forEach((b) => {
    const z = b.micro ? ((zmap && zmap[b.micro]) || "Citywide") : "Unmapped";
    let g = buckets.get(z);
    if (!g) { g = { n: 0, regions: new Map() }; buckets.set(z, g); }
    g.n++;
    if (b.micro) g.regions.set(b.micro, (g.regions.get(b.micro) || 0) + 1);
  });
  const order = ZONE_ORDER.concat(["Citywide", "Unmapped"]).filter((z) => buckets.has(z) || (zmap && ZONES[city] && ZONES[city][z]));
  return {
    city, total: rows.length, unmapped: rows.length - mapped,
    zones: order.map((z) => {
      const g = buckets.get(z) || { n: 0, regions: new Map() };
      const color = z === "Unmapped" ? S.bad : colors[z] || "#9AA6B8";
      return {
        zone: z, count: g.n, color,
        empty: g.regions.size === 0 && g.n === 0,
        gap: g.regions.size === 0 && g.n > 0 ? `${g.n} brokers with no region recorded — fix in the sheet` : "",
        regions: [...g.regions.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count })),
      };
    }),
  };
}

// ---------------------------------------------------------------------
// Filter dropdown: options + live counts for one group
// ---------------------------------------------------------------------
export function getGroupOptions({ key, sel, q, day }) {
  const group = GROUP_MAP[key];
  if (!group) return { key, options: [] };
  const scope = getDataScope();
  const base = scopedWhere(sel, { q, day, skipKey: key });

  if (group.dynamic) {
    const optRows = db
      .prepare(`SELECT ${group.dynamic} AS k, COUNT(*) c FROM brokers WHERE ${scope.sql} AND ${group.dynamic} != '' GROUP BY ${group.dynamic} ORDER BY c DESC LIMIT ${group.cap}`)
      .all(...scope.params);
    const options = optRows.map((r) => r.k);
    if (!options.length) return { key, options: [] };
    const placeholders = options.map(() => "?").join(",");
    const countRows = db
      .prepare(`SELECT ${group.dynamic} AS k, COUNT(*) c FROM brokers WHERE ${base.sql} AND ${group.dynamic} IN (${placeholders}) GROUP BY ${group.dynamic}`)
      .all(...base.params, ...options);
    const countMap = new Map(countRows.map((r) => [r.k, r.c]));
    return { key, options: options.map((o) => ({ value: o, count: countMap.get(o) || 0 })) };
  }

  const options = group.options.map((o) => {
    const pred = group.predicate(o);
    const c = countWhere(`${base.sql} AND ${pred.sql}`, [...base.params, ...pred.params]);
    return { value: o, count: c };
  });
  return { key, options };
}

export function getAllGroupBadges({ sel }) {
  return GROUPS.map((g) => ({ key: g.key, label: g.label, selected: (sel && sel[g.key]) || [] }));
}
