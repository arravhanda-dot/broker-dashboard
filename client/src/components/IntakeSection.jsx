import { num } from "../fmt.js";

export default function IntakeSection({ intake, day, onSelectDay, sourceCards, selSource, onToggleSource, uploads }) {
  const dayMax = intake.dayMax || 1;
  const okUploads = uploads.filter((u) => u.status === "ok");

  return (
    <>
      <div style={{
        background: "linear-gradient(180deg,rgba(26,32,44,0.66),rgba(18,23,31,0.72))",
        backdropFilter: "blur(20px) saturate(170%)", WebkitBackdropFilter: "blur(20px) saturate(170%)",
        border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "13px 16px",
        boxShadow: "0 1px 2px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.07)",
        animation: "peRise 0.5s cubic-bezier(0.16,1,0.3,1) both",
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 3, height: 15, borderRadius: 2, background: "#3DD4A7", boxShadow: "0 0 10px rgba(61,212,167,0.6)" }} />
            <span style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 14, fontWeight: 650, letterSpacing: "-0.01em" }}>Daily collection — brokers added per day</span>
              <span style={{ fontSize: 11.5, color: "#9AA6B8" }}>Click a bar to isolate that day's intake</span>
            </span>
          </span>
          <span className="mono" style={{ fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", color: "#9AA6B8" }}>
            +{num(intake.newToday)} today · +{num(intake.new7)} this week
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 170 }}>
          {intake.days.map((d) => {
            const on = day === d.key;
            return (
              <button key={d.key} onClick={() => onSelectDay(d.key)} title={`${d.label} · ${num(d.count)} brokers — click to isolate`} style={{
                flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5, justifyContent: "flex-end",
                background: on ? "rgba(61,212,167,0.10)" : "transparent", border: "none", borderRadius: 6, padding: 0, height: "100%",
              }}>
                <span className="mono tabnum" style={{ fontSize: 9.5, color: "#9AA6B8" }}>{d.count ? num(d.count) : ""}</span>
                <span style={{
                  width: "100%", display: "block", borderRadius: "4px 4px 0 0", minHeight: 3,
                  height: Math.max(3, Math.round((d.count / dayMax) * 118)) + "px",
                  background: on ? "linear-gradient(180deg,#8FE9D0,#3DD4A7)" : d.isToday ? "linear-gradient(180deg,#3DD4A7,#1E6B57)" : d.isThisWeek ? "#3F6E80" : "#2A3444",
                  transformOrigin: "bottom", animation: "peGrow 0.85s cubic-bezier(0.16,1,0.3,1) both",
                }} />
                <span className="mono" style={{ fontSize: 8.5, letterSpacing: "0.04em", color: "#5E6A7E", whiteSpace: "nowrap" }}>{d.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div style={{
        background: "linear-gradient(180deg,rgba(26,32,44,0.66),rgba(18,23,31,0.72))",
        backdropFilter: "blur(20px) saturate(170%)", WebkitBackdropFilter: "blur(20px) saturate(170%)",
        border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "13px 16px",
        boxShadow: "0 1px 2px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.07)",
        animation: "peRise 0.56s cubic-bezier(0.16,1,0.3,1) both", marginTop: 12,
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 3, height: 15, borderRadius: 2, background: "#5B9DFF", boxShadow: "0 0 10px rgba(91,157,255,0.6)" }} />
            <span style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 14, fontWeight: 650, letterSpacing: "-0.01em" }}>Data source — where the records came from</span>
              <span style={{ fontSize: 11.5, color: "#9AA6B8" }}>P Plus, listings, RERA and PropEdge — click a source to filter</span>
            </span>
          </span>
          <span className="mono" style={{ fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", color: "#9AA6B8" }}>Today's batch vs full pool</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,190px), 1fr))", gap: 10 }}>
          {sourceCards.map((s) => {
            const on = selSource.indexOf(s.label) > -1;
            return (
              <button key={s.label} onClick={() => onToggleSource(s.label)} style={{
                display: "flex", flexDirection: "column", gap: 6, textAlign: "left",
                background: on ? "rgba(61,212,167,0.10)" : "rgba(255,255,255,0.03)",
                border: `1px solid ${on ? s.color + "88" : "rgba(255,255,255,0.07)"}`, borderRadius: 11, padding: "12px 13px", color: "inherit", font: "inherit",
              }}>
                <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span className="mono" style={{ fontSize: 9, fontWeight: 600, letterSpacing: "0.11em", textTransform: "uppercase", color: "#5E6A7E" }}>{s.label}</span>
                  <span className="mono" style={{ fontSize: 9, letterSpacing: "0.06em", color: "#9AA6B8", whiteSpace: "nowrap" }}>{s.pctOfToday}% of today</span>
                </span>
                <span className="tabnum" style={{ display: "block", fontSize: 28, fontWeight: 750, letterSpacing: "-0.03em", lineHeight: 1.1, color: s.color }}>+{num(s.today)}</span>
                <span style={{ height: 6, background: "#1C2230", borderRadius: 20, overflow: "hidden", display: "block" }}>
                  <span style={{ height: "100%", display: "block", borderRadius: 20, background: s.color, width: s.widthPct + "%" }} />
                </span>
                <span className="mono tabnum" style={{ display: "block", fontSize: 10, color: "#9AA6B8" }}>{num(s.total)} total · {s.pctOfPool}% of pool</span>
                <span style={{ display: "block", fontSize: 11, color: "#5E6A7E" }}>{s.note}</span>
              </button>
            );
          })}
        </div>
      </div>

      {okUploads.length > 0 && (
        <div style={{
          background: "linear-gradient(180deg,rgba(26,32,44,0.66),rgba(18,23,31,0.72))",
          backdropFilter: "blur(20px) saturate(170%)", WebkitBackdropFilter: "blur(20px) saturate(170%)",
          border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "13px 16px",
          boxShadow: "0 1px 2px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.07)",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <span style={{ width: 3, height: 15, borderRadius: 2, background: "#A78BFA", boxShadow: "0 0 10px rgba(167,139,250,0.6)" }} />
            <span style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 14, fontWeight: 650, letterSpacing: "-0.01em" }}>Ingestion log</span>
              <span style={{ fontSize: 11.5, color: "#9AA6B8" }}>Every file appended to the database this session</span>
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
            {okUploads.map((l) => (
              <div key={l.id} style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto auto", alignItems: "center", gap: 14, padding: "9px 10px", borderRadius: 8, background: "#12171F", border: "1px solid #1F2634" }}>
                <span className="ellipsis" style={{ fontSize: 12.5, fontWeight: 500 }}>{l.name}</span>
                <span className="mono tabnum" style={{ fontSize: 10.5, color: "#3DD4A7" }}>+{l.added} added</span>
                <span className="mono tabnum" style={{ fontSize: 10.5, color: "#5B9DFF" }}>{l.updated} updated</span>
                <span className="mono tabnum" style={{ fontSize: 10.5, color: "#F5B458" }}>{l.dupes} duplicates</span>
                <span className="mono" style={{ fontSize: 10, letterSpacing: "0.06em", color: "#5E6A7E" }}>{l.at}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
