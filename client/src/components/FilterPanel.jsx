import { num } from "../fmt.js";

export default function FilterPanel({
  groups, sel, activeCount, panelOpen, onTogglePanel, openGroup, onToggleGroup, groupOptions, onToggleFilter, chips,
}) {
  return (
    <div style={{
      position: "relative", zIndex: 80,
      background: "linear-gradient(180deg,rgba(28,34,48,0.72),rgba(18,23,31,0.72))",
      backdropFilter: "blur(24px) saturate(180%)", WebkitBackdropFilter: "blur(24px) saturate(180%)",
      border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: "13px 16px",
      boxShadow: "0 1px 2px rgba(0,0,0,0.4), 0 10px 30px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.07)",
      animation: "peRise 0.44s cubic-bezier(0.16,1,0.3,1) both",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <button onClick={onTogglePanel} style={{ display: "inline-flex", alignItems: "center", gap: 9, background: "transparent", border: "none", padding: 0 }}>
          <span style={{ fontSize: 9, color: "#5E6A7E", display: "inline-block", transition: "transform 0.2s", transform: `rotate(${panelOpen ? 0 : -90}deg)` }}>▾</span>
          <span className="eyebrow">Classification filters</span>
        </button>
        <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="mono" style={{ fontSize: 9.5, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#3DD4A7" }}>
            {activeCount ? activeCount + " filter" + (activeCount > 1 ? "s" : "") + " applied" : "no filters applied"}
          </span>
          <button
            onClick={onTogglePanel}
            style={{ background: "#12171F", border: "1px solid #252C3A", borderRadius: 7, padding: "4px 10px", fontSize: 11, fontWeight: 600, color: "#9AA6B8" }}
          >{panelOpen ? "Hide" : (activeCount ? "Edit filters" : "Add filters")}</button>
        </span>
      </div>

      {panelOpen && (
        <div style={{
          position: "absolute", top: "calc(100% + 8px)", left: 0, right: 0, zIndex: 300, maxHeight: "min(520px, 70vh)", overflowY: "auto",
          background: "rgba(28,34,48,0.78)", backdropFilter: "blur(28px) saturate(180%)", WebkitBackdropFilter: "blur(28px) saturate(180%)",
          border: "1px solid rgba(255,255,255,0.12)", borderRadius: 14, padding: 12,
          boxShadow: "0 20px 46px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.09)",
          animation: "peRise 0.18s cubic-bezier(0.16,1,0.3,1) both",
        }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,208px), 1fr))", gap: 8 }}>
            {groups.map((g) => {
              const cur = sel[g.key] || [];
              const open = openGroup === g.key;
              const options = open ? (groupOptions[g.key] || []) : [];
              return (
                <div key={g.key} style={{ background: "#12171F", border: "1px solid #1F2634", borderRadius: 10, overflow: "hidden" }}>
                  <button
                    onClick={() => onToggleGroup(g.key)}
                    style={{
                      display: "flex", alignItems: "center", gap: 7, width: "100%", textAlign: "left", padding: "8px 10px",
                      border: "none", borderRadius: 0, fontSize: 12, fontWeight: 500,
                      background: open ? "#1C2230" : "transparent", color: cur.length ? "#3DD4A7" : "#E7ECF3",
                    }}
                  >
                    <span className="ellipsis">{g.label}</span>
                    <span className="mono" style={{
                      flexShrink: 0, fontSize: 9.5, fontWeight: 600, letterSpacing: "0.06em", padding: "1px 6px", borderRadius: 20,
                      background: cur.length ? "rgba(61,212,167,0.16)" : "#1C2230", color: cur.length ? "#3DD4A7" : "#5E6A7E",
                    }}>{cur.length ? String(cur.length) : "All"}</span>
                    <span style={{ marginLeft: "auto", fontSize: 9, color: "#5E6A7E", display: "inline-block", transition: "transform 0.2s", transform: `rotate(${open ? 0 : -90}deg)` }}>▾</span>
                  </button>
                  {open && (
                    <div style={{ maxHeight: 238, overflowY: "auto", padding: "4px 5px 6px", borderTop: "1px solid #1F2634" }}>
                      {options.length === 0 && <div style={{ padding: "6px 8px", fontSize: 11, color: "#5E6A7E" }}>Loading…</div>}
                      {options.map((o) => {
                        const on = cur.indexOf(o.value) > -1;
                        return (
                          <button
                            key={o.value}
                            onClick={() => onToggleFilter(g.key, o.value)}
                            style={{ display: "flex", alignItems: "center", gap: 9, width: "100%", textAlign: "left", padding: "6px 8px", borderRadius: 6, border: "none", background: "transparent", fontSize: 12.5, color: "#E7ECF3" }}
                          >
                            <span style={{
                              width: 14, height: 14, flexShrink: 0, borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700,
                              border: `1px solid ${on ? "#3DD4A7" : "#313A4E"}`, background: on ? "#3DD4A7" : "transparent", color: "#06130F",
                            }}>{on ? "✓" : ""}</span>
                            <span className="ellipsis">{o.value}</span>
                            <span className="mono tabnum" style={{ marginLeft: "auto", fontSize: 10, color: "#5E6A7E" }}>{num(o.count)}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {chips.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", marginTop: 11, paddingTop: 11, borderTop: "1px solid #1F2634" }}>
          <span className="eyebrow">Applied</span>
          {chips.map((c, i) => (
            <button
              key={i} onClick={c.onClick}
              style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "3px 10px", borderRadius: 20, fontSize: 11.5, fontWeight: 500, background: "rgba(61,212,167,0.10)", color: "#3DD4A7", border: "1px solid #1E6B57" }}
            >
              <span>{c.label}</span>
              <span style={{ opacity: 0.7 }}>×</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
