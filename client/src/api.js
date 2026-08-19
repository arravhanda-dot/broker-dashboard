const BASE = "/api";

function qs(params) {
  const parts = [];
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(typeof v === "object" ? JSON.stringify(v) : v)}`);
  }
  return parts.length ? "?" + parts.join("&") : "";
}

async function req(path, opts) {
  const res = await fetch(BASE + path, opts);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

/** Builds the shared filter querystring (sel/q/day/view/split/sort/page) every analytics call needs. */
export function filterParams({ sel, q, day, view, split, sort, page, pageSize }) {
  const p = {};
  if (sel && Object.keys(sel).length) p.sel = sel;
  if (q) p.q = q;
  if (day) p.day = day;
  if (view) p.view = view;
  if (split) p.split = split;
  if (sort) { p.sortKey = sort.key; p.sortDir = sort.dir; }
  if (page) p.page = page;
  if (pageSize) p.pageSize = pageSize;
  return p;
}

export const api = {
  meta: () => req("/analytics/meta"),
  hero: (params) => req("/analytics/hero" + qs(filterParams(params))),
  intake: (params) => req("/analytics/intake" + qs(filterParams(params))),
  statewise: (params) => req("/analytics/statewise" + qs(filterParams(params))),
  panels: (params) => req("/analytics/panels" + qs(filterParams(params))),
  gapCards: (params) => req("/analytics/gap-cards" + qs(filterParams(params))),
  sourceCards: (params) => req("/analytics/source-cards" + qs(filterParams(params))),
  zone: (city, params) => req(`/analytics/zone/${encodeURIComponent(city)}` + qs(filterParams(params))),
  groupOptions: (key, params) => req(`/analytics/filters/${encodeURIComponent(key)}` + qs(filterParams(params))),
  brokers: (params) => req("/brokers" + qs(filterParams(params))),
  exportUrl: (params) => BASE + "/brokers/export" + qs(filterParams(params)),

  uploads: {
    list: () => req("/uploads"),
    create: (files) => {
      const fd = new FormData();
      for (const f of files) fd.append("files", f);
      return req("/uploads", { method: "POST", body: fd });
    },
    rename: (id, name) => req(`/uploads/${encodeURIComponent(id)}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }),
    }),
    remove: (id) => req(`/uploads/${encodeURIComponent(id)}`, { method: "DELETE" }),
    reset: () => req("/uploads/reset", { method: "POST" }),
  },
};
