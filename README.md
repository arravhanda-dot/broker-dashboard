# Broker Intelligence — PropEquity

A full-stack rebuild of the Broker Intelligence dashboard prototype
(`Broker Intelligence.dc.html`): a real Express + SQLite backend behind a
React frontend that reproduces the original design and every interaction
— filters, search, sort, the six analysis views, zone drill-down, CSV/XLSX
ingestion, and CSV export — driven by persisted, server-computed data
instead of an in-browser array.

## Stack

- **`server/`** — Node.js (Express) + SQLite (`better-sqlite3`). Owns
  parsing, dedup, persistence, and every analytics computation (hero
  stats, daily intake, statewise/mix breakdowns, per-view panels, data-gap
  cards, source cards, zone/micro-market rollups, live filter-option
  counts).
- **`client/`** — React + Vite. A structural port of the original
  prototype's markup/styles (same design tokens, layout, colors,
  typography, animations) wired to the backend over a small REST API
  instead of computing everything client-side.

In production the Express server also serves the built client, so the
whole app runs as one process on one port.

## Data model

- `brokers` — one row per broker (all ten classification dimensions +
  `source_upload_id` + `added_on`). `market`/`txn`/`asset` are stored as
  JSON arrays (a broker can be Primary *and* Secondary, etc.) and queried
  with SQLite's `json_each`.
- `uploads` — one row per ingested file: display name (renameable),
  rows added/updated/duplicate, status, timestamps. Deleting an upload
  cascade-deletes the broker rows it contributed.

A deterministic 3,200-row sample (same generator/seed as the prototype's
`buildSample()`) seeds the database on first boot so the dashboard is
never empty. **The moment you upload real data, the sample is replaced
entirely** — the app doesn't mix synthetic demo brokers into real
analytics. "Clear uploaded data" removes all real uploads and reveals the
sample again.

## Ingestion

- CSV is parsed with a true streaming parser (`csv-parse`) — arbitrarily
  large files never load fully into memory.
- XLSX is parsed with `exceljs`'s streaming `WorkbookReader` (first sheet
  only, matching the prototype), so large workbooks stream row-by-row
  instead of buffering the whole file.
- Legacy `.xls` isn't supported server-side (see *Known limitations*
  below) — the upload is accepted and logged with a clear per-file error
  instead of crashing the batch.
- Multiple files upload in one request; each gets its own log entry.
- Dedup key is `name|firm|city` (case-insensitive), matching the
  prototype. A re-upload that changes `developer`/`project`/`micro`/
  `projects` updates the existing row and counts as "updated"; an
  unchanged repeat counts as a duplicate and is skipped.

## Running it

```bash
npm run install:all   # installs server/ and client/ deps

# Option A — two dev servers (Vite hot reload + API on :4000, proxied)
npm run dev:server
npm run dev:client     # http://localhost:5173

# Option B — single process, production-style
npm start               # builds the client, then serves everything on :4000
```

The SQLite file lives at `server/data/broker-intelligence.sqlite3`
(gitignored) and is created automatically on first run.

## Known limitations / next steps

- **Legacy `.xls`**: the sandboxed build environment this was built in
  blocks the network host SheetJS ships its patched `xlsx` package from,
  and the npm-registry `xlsx` release has open CVEs — so `.xls` parsing
  was deliberately left unsupported rather than shipping a vulnerable
  dependency. Re-adding it (via the SheetJS CDN tarball, or another
  audited `.xls` reader) is a small, isolated change in
  `server/src/ingest.js`.
- **Auth**: none, matching the prototype's scope — every upload is
  visible to every user of the deployment. Add auth/multi-tenancy before
  exposing this outside a trusted internal network.
- **Analytics at very large scale**: most panel computations run one SQL
  query per breakdown (indexed, `GROUP BY`-based) rather than pulling
  every row into Node, so they stay fast well past the seeded 3,200 rows.
  The couple of spots that still materialize the full filtered set in
  JS (statewise mix, zone breakdown) are fine up to at least the low
  hundreds of thousands of rows; beyond that they're the first place to
  push further into SQL.
