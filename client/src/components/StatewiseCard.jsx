import { num } from "../fmt.js";

const SPLIT_OPTIONS = [
  { value: null, label: "All" },
  { value: "Residential only", label: "Residential" },
  { value: "Commercial only", label: "Commercial" },
  { value: "Rental mandates", label: "Rental" },
  { value: "Mixed / multiple", label: "Mixed" },
];

export default function StatewiseCard({ statewise, split, onSplit, selState, onToggleState, onGoStates }) {
  return (
    <div style={{
      background: "linear-gradient(180deg,rgba(26,32,44,0.66),rgba(18,23,31,0.72))",
      backdropFilter: "blur(20px) saturate(170%)", WebkitBackdropFilter: "blur(20px) saturate(170%)",
      border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "13px 16px",
      boxShadow: "0 1px 2px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.07)",
      animation: "peRise 0.54s cubic-bezier(0.16,1,0.3,1) both",
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 13 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 3, height: 15, borderRadius: 2, background: "#5B9DFF", boxShadow: "0 0 10px rgba(91,157,255,0.6)" }} />
          <span style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 14, fontWeight: 650, letterSpacing: "-0.01em" }}>Statewise brokers bifurcation</span>
            <span style={{ fontSize: 11.5, color: "#9AA6B8" }}>{(split ? split + " only — " : "") + "Top 9 states in the current selection — click to filter"}</span>
          </span>
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", gap: 3, background: "#12171F", border: "1px solid #252C3A", borderRadius: 9, padding: 3 }}>
            {SPLIT_OPTIONS.map((b) => {
              const on = split === b.value;
              return (
                <button key={b.label} onClick={() => onSplit(on ? null : b.value)} style={{
                  border: "none", borderRadius: 7, padding: "4px 10px", fontSize: 11, fontWeight: 600,
                  background: on ? "rgba(91,157,255,0.18)" : "transparent", color: on ? "#8FBCFF" : "#9AA6B8",
                }}>{b.label}</button>
              );
            })}
          </span>
          <button onClick={onGoStates} className="mono" style={{ background: "transparent", border: "1px solid #252C3A", borderRadius: 8, padding: "5px 10px", fontSize: 9.5, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#9AA6B8" }}>All states</button>
        </span>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
        {statewise.mixLegend.map((l) => {
          const on = split === l.key;
          return (
            <button key={l.key} onClick={() => onSplit(on ? null : l.key)} style={{
              display: "inline-flex", alignItems: "center", gap: 7, padding: "4px 10px", borderRadius: 8, fontSize: 11.5, fontWeight: 500,
              border: `1px solid ${on ? l.color : "#252C3A"}`, background: on ? "rgba(255,255,255,0.05)" : "#12171F", color: "#E7ECF3",
            }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, flexShrink: 0, background: l.color, boxShadow: on ? `0 0 8px ${l.color}` : "none" }} />
              <span>{l.key}</span>
              <span className="mono tabnum" style={{ fontSize: 9.5, color: "#9AA6B8" }}>{num(l.count)}</span>
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        {statewise.stateBars.map((s) => {
          const on = selState.indexOf(s.name) > -1;
          return (
            <button key={s.name} onClick={() => onToggleState(s.name)} style={{
              display: "grid", gridTemplateColumns: "132px 1fr 104px", alignItems: "center", gap: 12, width: "100%",
              background: on ? "rgba(91,157,255,0.12)" : "transparent", border: "none", padding: "3px 5px", margin: "-3px -5px", borderRadius: 8,
            }}>
              <span style={{ fontSize: 12.5, textAlign: "left" }} className="ellipsis">{s.name}</span>
              <span style={{ height: 9, background: "#1C2230", borderRadius: 20, overflow: "hidden", display: "flex", width: s.widthPct + "%" }}>
                {s.segments.map((g) => (
                  <span key={g.key} title={`${g.key} · ${num(g.count)} in ${s.name}`} style={{ display: "block", height: "100%", background: g.color, flex: `${g.count} 1 0`, opacity: !split || split === g.key ? 1 : 0.16 }} />
                ))}
              </span>
              <span className="mono tabnum" style={{ fontSize: 11, color: "#9AA6B8", textAlign: "right" }}>{num(s.count)}  ·  {s.pct}%</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
