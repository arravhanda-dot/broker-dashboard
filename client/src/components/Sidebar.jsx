import { useRef } from "react";

export default function Sidebar({
  views, view, onSelectView, newTodayCount, uploads, onFiles,
  onRenameUpload, onRemoveUpload, canReset, onReset, sourceLine,
}) {
  const fileInput = useRef(null);
  const hasLog = uploads.length > 0;

  return (
    <aside style={{ background: "#10151F", borderRight: "1px solid #252C3A", display: "flex", flexDirection: "column", overflowY: "auto", padding: "0 10px 14px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, height: 54, padding: "0 6px", borderBottom: "1px solid #252C3A", marginBottom: 14, position: "sticky", top: 0, background: "#10151F", zIndex: 2 }}>
        <div style={{ width: 26, height: 26, borderRadius: 8, background: "linear-gradient(140deg,#3DD4A7,#1E6B57)", color: "#08130E", fontSize: 11, fontWeight: 750, display: "flex", alignItems: "center", justifyContent: "center" }}>PE</div>
        <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.15 }}>
          <span style={{ fontSize: 13, fontWeight: 650, letterSpacing: "-0.01em" }}>PropEquity</span>
          <span className="mono" style={{ fontSize: 8.5, fontWeight: 600, letterSpacing: "0.13em", textTransform: "uppercase", color: "#5E6A7E" }}>Broker Intelligence</span>
        </div>
      </div>

      <div className="eyebrow" style={{ padding: "0 8px 7px" }}>Analysis</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 2, marginBottom: 18 }}>
        {views.map((v) => {
          const active = v.key === view;
          return (
            <button
              key={v.key}
              onClick={() => onSelectView(v.key)}
              style={{
                display: "flex", alignItems: "center", gap: 9, width: "100%", textAlign: "left", padding: "8px 9px",
                borderRadius: 8, fontSize: 13, border: "none", cursor: "pointer",
                background: active ? "rgba(61,212,167,0.12)" : "transparent",
                color: active ? "#E7ECF3" : "#9AA6B8", fontWeight: active ? 600 : 450,
                transition: "background-color 0.3s cubic-bezier(0.16,1,0.3,1), color 0.3s ease",
              }}
            >
              <span style={{ width: 5, height: 5, borderRadius: 9999, flexShrink: 0, background: active ? "#3DD4A7" : "#5E6A7E" }} />
              <span>{v.label}</span>
              <span className="mono" style={{ marginLeft: "auto", fontSize: 9.5, fontWeight: 600, letterSpacing: "0.06em", color: "#3DD4A7" }}>
                {v.key === "intake" && newTodayCount != null ? "+" + newTodayCount.toLocaleString("en-IN") : ""}
              </span>
            </button>
          );
        })}
      </div>

      <div className="eyebrow" style={{ padding: "0 8px 7px" }}>Ingestion</div>
      <label style={{ display: "block", border: "1px dashed #313A4E", borderRadius: 10, padding: "12px 11px", cursor: "pointer", background: "rgba(61,212,167,0.04)" }}>
        <div style={{ fontSize: 12.5, fontWeight: 600, color: "#E7ECF3", marginBottom: 3 }}>Add data files</div>
        <div style={{ fontSize: 11, color: "#9AA6B8", lineHeight: 1.45 }}>CSV · XLSX — re-uploads update brokers who changed builder or project</div>
        <input
          ref={fileInput} type="file" accept=".csv,.xlsx,text/csv" multiple style={{ display: "none" }}
          onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }}
        />
      </label>
      <div style={{ marginTop: 9 }} className="mono">
        <span style={{ fontSize: 10, letterSpacing: "0.04em", color: "#9AA6B8", lineHeight: 1.6 }}>{sourceLine}</span>
      </div>

      <div style={{ marginTop: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "0 2px 7px" }}>
          <span className="eyebrow">Daily log</span>
          <span className="mono" style={{ fontSize: 9, fontWeight: 600, letterSpacing: "0.08em", color: "#3DD4A7" }}>
            {hasLog ? uploads.length + " file" + (uploads.length > 1 ? "s" : "") : "empty"}
          </span>
        </div>
        {hasLog ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 246, overflowY: "auto" }}>
            {uploads.map((l) => (
              <div key={l.id} style={{
                display: "flex", alignItems: "flex-start", gap: 8, padding: "8px 9px", borderRadius: 10,
                background: "linear-gradient(180deg,rgba(26,32,44,0.66),rgba(18,23,31,0.72))",
                backdropFilter: "blur(14px) saturate(170%)", WebkitBackdropFilter: "blur(14px) saturate(170%)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}>
                <span style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0, flex: 1 }}>
                  <span className="ellipsis" style={{ fontSize: 11.5, fontWeight: 600 }}>{l.name}</span>
                  <span className="mono" style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 9, letterSpacing: "0.05em", color: "#5E6A7E", whiteSpace: "nowrap" }}>
                    {l.status === "error" ? (
                      <span style={{ color: "#FF5C6C" }} title={l.statusDetail || "Upload failed"}>failed</span>
                    ) : (
                      <span style={{ color: "#3DD4A7" }}>+{l.added}</span>
                    )}
                    <span>{l.dupes} dup{l.updated ? " · " + l.updated + " upd" : ""}</span>
                    <span>{l.on} {l.at}</span>
                  </span>
                </span>
                <span style={{ display: "flex", flexDirection: "column", gap: 5, flexShrink: 0 }}>
                  <button
                    onClick={() => onRenameUpload(l.id, l.name)} title="Rename this file"
                    style={{ width: 19, height: 19, borderRadius: 9999, border: "1px solid rgba(255,255,255,0.1)", background: "transparent", color: "#9AA6B8", fontSize: 10, lineHeight: 1, display: "flex", alignItems: "center", justifyContent: "center" }}
                  >✎</button>
                  <button
                    onClick={() => onRemoveUpload(l.id, l.name)} title="Remove this file and its records"
                    style={{ width: 19, height: 19, borderRadius: 9999, border: "1px solid rgba(255,255,255,0.1)", background: "transparent", color: "#9AA6B8", fontSize: 11, lineHeight: 1, display: "flex", alignItems: "center", justifyContent: "center" }}
                  >×</button>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ border: "1px dashed rgba(255,255,255,0.1)", borderRadius: 10, padding: "12px 11px", fontSize: 11, color: "#5E6A7E", lineHeight: 1.5 }}>
            No files uploaded yet — added CSV/XLSX files will be listed here, each removable individually.
          </div>
        )}
      </div>

      {canReset && (
        <button
          onClick={onReset}
          style={{ marginTop: 9, background: "transparent", border: "1px solid #252C3A", borderRadius: 8, padding: "7px 10px", fontSize: 11.5, fontWeight: 500, color: "#9AA6B8" }}
        >Clear uploaded data</button>
      )}

      <div style={{ marginTop: "auto", paddingTop: 16, display: "flex", alignItems: "center", gap: 9, borderTop: "1px solid #252C3A" }}>
        <div style={{ width: 26, height: 26, borderRadius: 9999, background: "#1C2230", border: "1px solid #313A4E", display: "flex", alignItems: "center", justifyContent: "center", color: "#3DD4A7" }} className="mono">
          <span style={{ fontSize: 9.5, fontWeight: 600 }}>BA</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.3, minWidth: 0 }}>
          <span style={{ fontSize: 12, fontWeight: 600 }}>Business analysis</span>
          <span className="mono" style={{ fontSize: 9.5, letterSpacing: "0.08em", textTransform: "uppercase", color: "#5E6A7E" }}>P.E. Analytics</span>
        </div>
      </div>
    </aside>
  );
}
