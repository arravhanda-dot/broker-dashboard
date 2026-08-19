import { num } from "../fmt.js";

const COLS = [
  ["Broker", "name", false],
  ["City · state", "place", false],
  ["Type", null, false],
  ["RERA", null, false],
  ["Segment", null, false],
  ["Deals in", null, false],
  ["Affiliation", null, false],
  ["Developer · project", null, false],
  ["Projects", "projects", true],
  ["Added", "added", true],
];

function dlabel(key) {
  const d = new Date(key + "T00:00:00");
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

function pageWindow(page, pages) {
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const win = [];
  for (let i = start; i < start + 5 && i <= pages; i++) win.push(i);
  return win;
}

export default function RecordTable({ rows, total, page, pages, pageSize, sort, onSort, onPage, dense, onToggleDense }) {
  const td = { padding: dense ? "4px 10px" : "7px 10px", borderBottom: "1px solid #1F2634", whiteSpace: "nowrap" };
  const tdMuted = { ...td, color: "#9AA6B8", fontSize: 11.5 };
  const tdNum = { ...td, textAlign: "right", fontVariantNumeric: "tabular-nums", fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "#9AA6B8" };
  const win = pageWindow(page, pages);
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);

  const pgStyle = (on, dis) => ({
    minWidth: 30, height: 29, padding: "0 9px", borderRadius: 8, fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, fontWeight: 600,
    cursor: dis ? "default" : "pointer", border: `1px solid ${on ? "#1E6B57" : "#252C3A"}`,
    background: on ? "rgba(61,212,167,0.14)" : "#12171F", color: on ? "#3DD4A7" : "#9AA6B8", opacity: dis ? 0.4 : 1,
  });

  return (
    <div style={{
      background: "linear-gradient(180deg,rgba(26,32,44,0.66),rgba(18,23,31,0.72))",
      backdropFilter: "blur(20px) saturate(170%)", WebkitBackdropFilter: "blur(20px) saturate(170%)",
      border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14,
      boxShadow: "0 1px 2px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.07)", overflow: "hidden",
      animation: "peRise 0.62s cubic-bezier(0.16,1,0.3,1) both",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: "12px 16px", borderBottom: "1px solid #252C3A" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 3, height: 15, borderRadius: 2, background: "#2DD4BF", boxShadow: "0 0 10px rgba(45,212,191,0.6)" }} />
          <span style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 14, fontWeight: 650, letterSpacing: "-0.01em" }}>Broker records</span>
            <span style={{ fontSize: 11.5, color: "#9AA6B8" }}>
              {total ? `Showing ${num(from)}–${num(to)} of ${num(total)} · page ${page} of ${num(pages)}` : "Nothing to show"}
            </span>
          </span>
        </span>
        <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
          <button onClick={onToggleDense} style={{ ...pgStyle(dense, false), minWidth: 0 }}>{dense ? "Comfortable" : "Compact"}</button>
          <button onClick={() => onPage(Math.max(1, page - 1))} style={pgStyle(false, page === 1)}>‹</button>
          {win.map((i) => (
            <button key={i} onClick={() => onPage(i)} style={pgStyle(i === page, false)}>{i}</button>
          ))}
          <button onClick={() => onPage(Math.min(pages, page + 1))} style={pgStyle(false, page === pages)}>›</button>
        </div>
      </div>
      <div style={{ overflowX: "auto", maxHeight: 560, overflowY: "auto" }}>
        <table style={{ width: "100%", fontSize: 12.5 }}>
          <thead>
            <tr>
              {COLS.map(([label, key, right]) => (
                <th
                  key={label} onClick={key ? () => onSort(key) : undefined}
                  title={key ? "Sort by " + label : ""}
                  style={{
                    position: "sticky", top: 0, zIndex: 2, fontFamily: "'IBM Plex Mono', monospace", fontSize: 9.5, fontWeight: 600,
                    letterSpacing: "0.09em", textTransform: "uppercase", textAlign: right ? "right" : "left", background: "#1C2230",
                    padding: "8px 10px", borderBottom: "1px solid #252C3A", whiteSpace: "nowrap",
                    color: sort.key === key ? "#3DD4A7" : "#9AA6B8", cursor: key ? "pointer" : "default", userSelect: key ? "none" : "auto",
                  }}
                >{key && sort.key === key ? label + (sort.dir === -1 ? " ↓" : " ↑") : label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} style={{ animation: "peFade 0.2s linear both" }}>
                <td style={td}>
                  <div style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{b.name}</div>
                  <div style={{ fontSize: 11, color: "#9AA6B8", whiteSpace: "nowrap" }}>{b.firm}</div>
                </td>
                <td style={td}>
                  <div style={{ whiteSpace: "nowrap" }}>{b.city} · {b.state}</div>
                  <div style={{ fontSize: 11, color: "#9AA6B8", whiteSpace: "nowrap" }}>{b.micro || "micro market missing"}</div>
                </td>
                <td style={td}>{b.type}</td>
                <td style={td}>
                  <span style={{
                    display: "inline-flex", padding: "2px 9px", borderRadius: 20, fontFamily: "'IBM Plex Mono', monospace", fontSize: 9.5, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase",
                    background: b.registered ? "rgba(61,212,167,0.12)" : "rgba(245,180,88,0.10)", color: b.registered ? "#3DD4A7" : "#F5B458",
                    border: `1px solid ${b.registered ? "#1E6B57" : "rgba(245,180,88,0.3)"}`,
                  }}>{b.registered ? "Registered" : "Unregistered"}</span>
                </td>
                <td style={td}>{b.segment}</td>
                <td style={tdMuted}>{b.asset.join(" + ")} · {b.txn.join(" + ")} · {b.market.join(" + ")}</td>
                <td style={td}>{b.affiliation}</td>
                <td style={td}>
                  <div style={{ whiteSpace: "nowrap" }}>{b.developer || "—"}</div>
                  <div style={{ fontSize: 11, color: "#9AA6B8", whiteSpace: "nowrap" }}>{b.developer ? (b.project || "project not mapped") : ""}</div>
                </td>
                <td style={tdNum}>{b.projects || "—"}</td>
                <td style={tdNum}>{dlabel(b.addedOn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && (
        <div style={{ padding: "44px 20px", textAlign: "center" }}>
          <div style={{ fontSize: 14, fontWeight: 650 }}>No brokers match this selection</div>
          <div style={{ fontSize: 12.5, color: "#9AA6B8", marginTop: 4 }}>Loosen the classification filters above, or clear the search field.</div>
        </div>
      )}
    </div>
  );
}
