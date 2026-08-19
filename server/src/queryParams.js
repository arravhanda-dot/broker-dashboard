// Shared parsing for the filter/search/sort querystring shape used by
// every analytics + listing endpoint: ?sel=<json>&q=&day=&sort=&dir=&page=&pageSize=
export function parseFilterParams(req) {
  let sel = {};
  if (req.query.sel) {
    try { sel = JSON.parse(req.query.sel); } catch { sel = {}; }
  }
  const q = req.query.q || "";
  const day = req.query.day || null;
  const split = req.query.split || null;
  const view = req.query.view || "overview";
  const sort = { key: req.query.sortKey || "added", dir: req.query.sortDir === "1" ? 1 : -1 };
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(200, Math.max(1, parseInt(req.query.pageSize, 10) || 12));
  return { sel, q, day, split, view, sort, page, pageSize };
}
