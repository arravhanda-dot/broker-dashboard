import { num } from "../fmt.js";

export default function GapCards({ cards, selQuality, onToggle }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,214px), 1fr))", gap: 12, animation: "peRise 0.52s cubic-bezier(0.16,1,0.3,1) both" }}>
      {cards.map((g) => {
        const on = selQuality.indexOf(g.label) > -1;
        return (
          <button key={g.label} onClick={() => onToggle(g.label)} style={{
            display: "block", width: "100%", textAlign: "left", padding: "13px 16px", borderRadius: 14,
            background: "linear-gradient(180deg,rgba(26,32,44,0.66),rgba(18,23,31,0.72))",
            backdropFilter: "blur(20px) saturate(170%)", WebkitBackdropFilter: "blur(20px) saturate(170%)",
            boxShadow: "0 1px 2px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.07)",
            border: `1px solid ${on ? g.color : "rgba(255,255,255,0.07)"}`,
          }}>
            <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span className="mono" style={{ fontSize: 9, fontWeight: 600, letterSpacing: "0.11em", textTransform: "uppercase", color: "#5E6A7E", textAlign: "left" }}>{g.label}</span>
              <span className="mono" style={{ flexShrink: 0, fontSize: 9, fontWeight: 600, letterSpacing: "0.06em", padding: "2px 8px", borderRadius: 20, background: g.value ? "rgba(255,255,255,0.06)" : "transparent", color: "#9AA6B8", whiteSpace: "nowrap" }}>
                {g.pct}% of selection
              </span>
            </span>
            <span className="tabnum" style={{ display: "block", textAlign: "left", fontSize: 34, fontWeight: 750, letterSpacing: "-0.03em", lineHeight: 1.1, marginTop: 6, color: g.color }}>{num(g.value)}</span>
            <span style={{ display: "block", textAlign: "left", fontSize: 11, color: "#9AA6B8", marginTop: 2 }}>{g.sub}</span>
          </button>
        );
      })}
    </div>
  );
}
