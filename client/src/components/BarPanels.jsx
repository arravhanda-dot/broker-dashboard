import { num } from "../fmt.js";

export default function BarPanels({ panels, sel, onToggle, onCityClick, view }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 12 }}>
      {panels.map((p, pi) => {
        const isZonePanel = view === "micromarkets" && p.title === "Cities";
        return (
          <div key={p.title + pi} style={{
            animation: "peRise 0.62s cubic-bezier(0.16,1,0.3,1) both", animationDelay: (pi * 0.06).toFixed(2) + "s",
            background: "linear-gradient(180deg,rgba(26,32,44,0.66),rgba(18,23,31,0.72))",
            backdropFilter: "blur(20px) saturate(170%)", WebkitBackdropFilter: "blur(20px) saturate(170%)",
            border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "13px 16px",
            boxShadow: "0 1px 2px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.07)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 13 }}>
              <span style={{ width: 3, height: 15, borderRadius: 2, flexShrink: 0, background: p.accent, boxShadow: `0 0 10px ${p.accent}99` }} />
              <span style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: 14, fontWeight: 650, letterSpacing: "-0.01em" }}>{p.title}</span>
                <span style={{ fontSize: 11.5, color: "#9AA6B8" }}>{p.sub}</span>
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {p.rows.length === 0 && <div style={{ fontSize: 11.5, color: "#5E6A7E" }}>Nothing to show for this selection.</div>}
              {p.rows.map((r, ri) => {
                const on = p.gkey && (sel[p.gkey] || []).indexOf(r.name) > -1;
                const clickable = isZonePanel || !!p.gkey;
                const handleClick = isZonePanel ? () => onCityClick(r.name) : p.gkey ? () => onToggle(p.gkey, r.name) : undefined;
                return (
                  <button key={r.name + ri} onClick={handleClick} disabled={!clickable} style={{
                    display: "block", width: "100%", textAlign: "left", border: "none", padding: "4px 6px", margin: "-4px -6px", borderRadius: 8,
                    cursor: clickable ? "pointer" : "default",
                    background: on ? "rgba(61,212,167,0.12)" : "transparent",
                  }}>
                    <span style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, marginBottom: 5 }}>
                      <span style={{ fontSize: 12.5, textAlign: "left" }}>{r.name}</span>
                      <span className="mono tabnum" style={{ fontSize: 10.5, color: "#9AA6B8", whiteSpace: "nowrap" }}>{num(r.count)} · {r.pct}%</span>
                    </span>
                    <span style={{ height: 8, background: "#1C2230", borderRadius: 20, overflow: "hidden", display: "block" }}>
                      <span style={{
                        height: "100%", display: "block", borderRadius: 20, background: p.accent,
                        opacity: (1 - Math.min(ri, 4) * 0.13).toFixed(2), width: r.widthPct + "%",
                      }} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
