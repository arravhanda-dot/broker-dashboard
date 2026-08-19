const SPLIT_OPTIONS = [
  { value: null, label: "All" },
  { value: "Residential only", label: "Residential" },
  { value: "Commercial only", label: "Commercial" },
  { value: "Rental mandates", label: "Rental" },
  { value: "Mixed / multiple", label: "Mixed" },
];

export default function SplitBar({ split, onSplit }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: "9px 14px", borderRadius: 12,
      background: "linear-gradient(180deg,rgba(26,32,44,0.66),rgba(18,23,31,0.72))",
      backdropFilter: "blur(20px) saturate(170%)", WebkitBackdropFilter: "blur(20px) saturate(170%)",
      border: "1px solid rgba(255,255,255,0.07)", animation: "peRise 0.5s cubic-bezier(0.16,1,0.3,1) both",
    }}>
      <span className="eyebrow">Split by what they deal in</span>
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
    </div>
  );
}
