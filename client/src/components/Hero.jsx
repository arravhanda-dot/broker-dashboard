import { num } from "../fmt.js";

export default function Hero({ hero, intake }) {
  const n = hero.total || 1;
  const registeredPct = Math.round((hero.registered / n) * 100);
  const unregisteredPct = Math.round((hero.unregistered / n) * 100);
  const dayMax = intake?.dayMax || 1;
  const wowPct = hero.wowPct;

  return (
    <div style={{
      background: "linear-gradient(180deg,rgba(26,32,44,0.66),rgba(18,23,31,0.72))",
      backdropFilter: "blur(20px) saturate(170%)", WebkitBackdropFilter: "blur(20px) saturate(170%)",
      border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "16px 22px 18px",
      boxShadow: "0 1px 2px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.07)",
      animation: "peRise 0.5s cubic-bezier(0.16,1,0.3,1) both",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", paddingBottom: 11, borderBottom: "1px solid #1F2634" }}>
        <span className="ellipsis mono" style={{ minWidth: 0, fontSize: 10.5, fontWeight: 500, letterSpacing: "0.1em", textTransform: "uppercase", color: "#5E6A7E" }}>Total pan-India brokers</span>
        <span style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "baseline", gap: 6, whiteSpace: "nowrap" }}>
            <span style={{ width: 6, height: 6, borderRadius: 9999, background: "#3DD4A7", display: "inline-block" }} />
            <span className="mono" style={{ fontSize: 9.5, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#5E6A7E" }}>Registered</span>
            <span className="tabnum" style={{ fontSize: 12.5, fontWeight: 650 }}>{num(hero.registered)}</span>
            <span className="mono tabnum" style={{ fontSize: 9.5, color: "#9AA6B8" }}>{registeredPct}%</span>
          </span>
          <span style={{ display: "inline-flex", alignItems: "baseline", gap: 6, whiteSpace: "nowrap" }}>
            <span style={{ width: 6, height: 6, borderRadius: 9999, background: "#F5B458", display: "inline-block" }} />
            <span className="mono" style={{ fontSize: 9.5, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#5E6A7E" }}>Unregistered</span>
            <span className="tabnum" style={{ fontSize: 12.5, fontWeight: 650 }}>{num(hero.unregistered)}</span>
            <span className="mono tabnum" style={{ fontSize: 9.5, color: "#9AA6B8" }}>{unregisteredPct}%</span>
          </span>
          <span className="mono" style={{
            display: "inline-flex", alignItems: "center", whiteSpace: "nowrap", flexShrink: 0, fontSize: 10, fontWeight: 600, letterSpacing: "0.06em",
            padding: "2px 9px", borderRadius: 20,
            background: wowPct >= 0 ? "rgba(61,212,167,0.12)" : "rgba(255,92,108,0.12)",
            color: wowPct >= 0 ? "#3DD4A7" : "#FF5C6C",
          }}>{(wowPct >= 0 ? "▲ " : "▼ ") + Math.abs(wowPct) + "% WoW"}</span>
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,320px), 1fr))", gap: "20px 28px", alignItems: "stretch", marginTop: 12 }}>
        <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
          <div style={{
            fontSize: 52, fontWeight: 750, letterSpacing: "-0.03em", lineHeight: 1,
            background: "linear-gradient(100deg,#E7ECF3,#3DD4A7)", WebkitBackgroundClip: "text", backgroundClip: "text", WebkitTextFillColor: "transparent",
          }} className="tabnum">{num(hero.total)}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,116px), 1fr))", gap: 14, marginTop: 16 }}>
            {[
              { k: "Newly added today", v: "+" + num(hero.newToday), sub: "vs " + num(hero.newYest) + " yesterday" },
              { k: "Added past 7 days", v: "+" + num(hero.new7), sub: "prior week " + num(hero.prev7) },
              { k: "Developer linked", v: num(hero.devLinked), sub: Math.round((hero.devLinked / n) * 100) + "% of selection" },
              { k: "States covered", v: num(hero.states), sub: num(hero.cities) + " cities" },
            ].map((m) => (
              <span key={m.k} style={{ display: "flex", flexDirection: "column", gap: 1, minWidth: 0, borderLeft: "2px solid #252C3A", paddingLeft: 10 }}>
                <span className="ellipsis mono" style={{ fontSize: 9, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#5E6A7E" }}>{m.k}</span>
                <span className="tabnum" style={{ fontSize: 19, fontWeight: 700, letterSpacing: "-0.015em" }}>{m.v}</span>
                <span className="ellipsis" style={{ fontSize: 10.5, color: "#9AA6B8" }}>{m.sub}</span>
              </span>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
          <div className="mono" style={{ fontSize: 9.5, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#5E6A7E", marginBottom: 8 }}>Daily intake · last 21 days</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 3, flex: 1, minHeight: 126, width: "100%", minWidth: 0, overflow: "hidden" }}>
            {(intake?.days || []).map((d) => (
              <span
                key={d.key} title={`${d.label} · ${num(d.count)} added`}
                style={{
                  flex: "1 1 0", minWidth: 0, display: "block", borderRadius: "3px 3px 0 0", minHeight: 2,
                  height: Math.max(3, Math.round((d.count / dayMax) * 100)) + "%",
                  background: d.isToday ? "#3DD4A7" : "#2A3444",
                  transformOrigin: "bottom", animation: "peGrow 0.8s cubic-bezier(0.16,1,0.3,1) both",
                }}
              />
            ))}
          </div>
          <div className="mono" style={{ fontSize: 10, letterSpacing: "0.06em", color: "#9AA6B8", marginTop: 8 }}>
            +{num(hero.newToday)} today · +{num(hero.new7)} this week
          </div>
        </div>
      </div>
    </div>
  );
}
