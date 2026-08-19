import { Router } from "express";
import { parseFilterParams } from "../queryParams.js";
import { getBrokersPage, getAllFilteredRows } from "../analytics.js";

const router = Router();

router.get("/", (req, res) => {
  const { sel, q, day, sort, page, pageSize } = parseFilterParams(req);
  res.json(getBrokersPage({ sel, q, day, sort, page, pageSize }));
});

function csvCell(v) {
  return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
}

router.get("/export", (req, res) => {
  const { sel, q, day, sort } = parseFilterParams(req);
  const rows = getAllFilteredRows({ sel, q, day });
  const cmp = {
    name: (a, b) => a.name.localeCompare(b.name),
    place: (a, b) => (a.state + a.city).localeCompare(b.state + b.city),
    type: (a, b) => a.type.localeCompare(b.type),
    segment: (a, b) => a.segment.localeCompare(b.segment),
    projects: (a, b) => a.projects - b.projects,
    added: (a, b) => a.addedOn.localeCompare(b.addedOn),
  }[sort.key];
  const sorted = cmp ? rows.slice().sort((a, b) => cmp(a, b) * sort.dir) : rows;

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="propequity-brokers.csv"`);
  const head = ["Name", "Firm", "City", "State", "Micro market", "Type", "Registration", "RERA number", "Segment", "Market", "Transaction", "Asset class", "Developer", "Project", "Projects", "Added on"];
  res.write(head.join(",") + "\n");
  for (const b of sorted) {
    const line = [b.name, b.firm, b.city, b.state, b.micro || "", b.type, b.registered ? "Registered" : "Unregistered", b.rera, b.segment, b.market.join("|"), b.txn.join("|"), b.asset.join("|"), b.developer, b.project || "", b.projects, b.addedOn]
      .map(csvCell)
      .join(",");
    res.write(line + "\n");
  }
  res.end();
});

export default router;
