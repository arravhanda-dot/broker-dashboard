import { useEffect, useRef } from "react";

export default function Topbar({ q, onSearch, matchLine, activeCount, onClearAll, exportLabel, onExport }) {
  const clockRef = useRef(null);

  useEffect(() => {
    const tick = () => {
      if (clockRef.current) clockRef.current.textContent = "Live · " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div style={{
      height: 54, flexShrink: 0, borderBottom: "1px solid #252C3A", background: "rgba(16,21,31,0.82)",
      backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", display: "flex", alignItems: "center", gap: 14, padding: "0 18px",
    }}>
      <div style={{ flex: 1, maxWidth: 420, display: "flex", alignItems: "center", gap: 8, background: "#1C2230", border: "1px solid #252C3A", borderRadius: 8, padding: "7px 11px" }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#5E6A7E" strokeWidth="2"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4.3-4.3"></path></svg>
        <input
          placeholder="Search broker, firm, city, micro market, RERA no., developer, project"
          value={q} onChange={(e) => onSearch(e.target.value)}
          style={{ border: "none", outline: "none", background: "transparent", flex: 1, fontSize: 12.5, color: "inherit" }}
        />
        {q.length > 0 && (
          <button onClick={() => onSearch("")} title="Clear search" style={{ border: "none", background: "#252C3A", width: 17, height: 17, borderRadius: 9999, color: "#9AA6B8", fontSize: 11, lineHeight: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "0 4px" }}>
        <span style={{ width: 6, height: 6, borderRadius: 9999, background: "#3DD4A7", animation: "pePulse 2.4s ease-in-out infinite" }} />
        <span ref={clockRef} className="mono" style={{ fontSize: 9.5, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#9AA6B8" }} />
      </div>
      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
        <span className="mono tabnum" style={{ fontSize: 10, letterSpacing: "0.06em", color: "#9AA6B8" }}>{matchLine}</span>
        <button
          onClick={onClearAll}
          style={{ background: "#12171F", border: "1px solid #252C3A", padding: "7px 12px", fontSize: 12, fontWeight: 500, color: "#9AA6B8", borderRadius: 8, opacity: activeCount || q ? 1 : 0.5 }}
        >Reset filters</button>
        <button
          onClick={onExport}
          style={{ background: "linear-gradient(180deg,#3DD4A7,#22B389)", border: "none", padding: "8px 14px", fontSize: 12, fontWeight: 650, color: "#06130F", borderRadius: 8 }}
        >{exportLabel}</button>
      </div>
    </div>
  );
}
