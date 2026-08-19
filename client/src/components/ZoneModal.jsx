import { num } from "../fmt.js";

export default function ZoneModal({ city, data, onClose, selMicro, onToggleMicro }) {
  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, zIndex: 900, background: "rgba(6,9,14,0.62)", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 34, animation: "peFade 0.2s linear both",
    }}>
      <div onClick={(e) => e.stopPropagation()} style={{
        width: "min(1020px, 100%)", maxHeight: "100%", overflowY: "auto", background: "#131925", border: "1px solid #313A4E", borderRadius: 16,
        boxShadow: "0 30px 70px rgba(0,0,0,0.7)", animation: "peRise 0.34s cubic-bezier(0.16,1,0.3,1) both",
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 14, padding: "16px 20px", borderBottom: "1px solid #252C3A", position: "sticky", top: 0, background: "#131925", zIndex: 2 }}>
          <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
            <span className="eyebrow">Micro markets by zone</span>
            <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-0.015em" }}>{city}</span>
            <span style={{ fontSize: 11.5, color: "#9AA6B8" }}>
              {data ? `${num(data.total)} brokers · ${num(data.unmapped)} with no region recorded` : "Loading…"}
            </span>
          </span>
          <button onClick={onClose} style={{ flexShrink: 0, width: 28, height: 28, borderRadius: 9999, border: "1px solid #313A4E", background: "transparent", color: "#9AA6B8", fontSize: 14, lineHeight: 1 }}>×</button>
        </div>
        <div style={{ padding: "16px 20px 20px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,214px), 1fr))", gap: 12 }}>
          {(data?.zones || []).map((z) => (
            <div key={z.zone} style={{ background: "#171E2B", border: "1px solid #252C3A", borderRadius: 12, padding: "12px 13px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, paddingBottom: 9, marginBottom: 9, borderBottom: "1px solid #232B3A" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, flexShrink: 0, background: z.color }} />
                  <span style={{ fontSize: 12.5, fontWeight: 650, letterSpacing: "0.02em" }}>{z.zone}</span>
                </span>
                <span className="mono tabnum" style={{ fontSize: 14, fontWeight: 700, color: z.color }}>{num(z.count)}</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                {z.regions.map((r) => {
                  const on = selMicro.indexOf(r.name) > -1;
                  return (
                    <button key={r.name} onClick={() => onToggleMicro(r.name)} style={{
                      display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "5px 7px", borderRadius: 7, border: "none", fontSize: 11.5,
                      color: "#E7ECF3", background: on ? "rgba(61,212,167,0.16)" : "transparent",
                    }}>
                      <span className="ellipsis" style={{ textAlign: "left" }}>{r.name}</span>
                      <span className="mono tabnum" style={{ marginLeft: "auto", fontSize: 10, color: "#9AA6B8", flexShrink: 0 }}>{num(r.count)}</span>
                    </button>
                  );
                })}
                {z.empty && <span style={{ fontSize: 11, color: "#5E6A7E" }}>No brokers recorded in this zone yet.</span>}
                {z.gap && <span style={{ fontSize: 11, color: "#FF5C6C", lineHeight: 1.45 }}>{z.gap}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
