import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api.js";
import Sidebar from "./components/Sidebar.jsx";
import Topbar from "./components/Topbar.jsx";
import FilterPanel from "./components/FilterPanel.jsx";
import Hero from "./components/Hero.jsx";
import StatewiseCard from "./components/StatewiseCard.jsx";
import SplitBar from "./components/SplitBar.jsx";
import IntakeSection from "./components/IntakeSection.jsx";
import GapCards from "./components/GapCards.jsx";
import BarPanels from "./components/BarPanels.jsx";
import RecordTable from "./components/RecordTable.jsx";
import ZoneModal from "./components/ZoneModal.jsx";
import { num } from "./fmt.js";

const PAGE_SIZE = 12;

export default function App() {
  const [meta, setMeta] = useState({ views: [], groups: [] });
  const [uploads, setUploads] = useState([]);

  const [view, setView] = useState("overview");
  const [sel, setSel] = useState({});
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [day, setDay] = useState(null);
  const [split, setSplit] = useState(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState(null);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState({ key: "added", dir: -1 });
  const [dense, setDense] = useState(false);
  const [zoneCity, setZoneCity] = useState(null);
  const [exportLabel, setExportLabel] = useState("Export selection");

  const [hero, setHero] = useState(null);
  const [intake, setIntake] = useState(null);
  const [statewise, setStatewise] = useState(null);
  const [panels, setPanels] = useState([]);
  const [gapCards, setGapCards] = useState([]);
  const [sourceCards, setSourceCards] = useState([]);
  const [brokers, setBrokers] = useState({ rows: [], total: 0, totalAll: 0, pages: 1 });
  const [zoneData, setZoneData] = useState(null);
  const [groupOptions, setGroupOptions] = useState({});

  const filterCtx = useMemo(() => ({ sel, q, day, view, split }), [sel, q, day, view, split]);
  const exportTimer = useRef(null);

  const refreshMeta = useCallback(() => { api.meta().then(setMeta).catch(() => {}); }, []);
  const refreshUploads = useCallback(() => { api.uploads.list().then((d) => setUploads(d.uploads)).catch(() => {}); }, []);

  useEffect(() => { refreshMeta(); refreshUploads(); }, [refreshMeta, refreshUploads]);

  // Debounce search-as-you-type so every keystroke doesn't fire a full refetch.
  useEffect(() => {
    const id = setTimeout(() => setQ(qInput), 180);
    return () => clearTimeout(id);
  }, [qInput]);

  // Core analytics refetch whenever the active filter context changes.
  useEffect(() => {
    api.hero(filterCtx).then(setHero).catch(() => {});
    api.intake(filterCtx).then(setIntake).catch(() => {});
    api.gapCards(filterCtx).then((d) => setGapCards(d.cards)).catch(() => {});
  }, [filterCtx]);

  useEffect(() => {
    if (view === "overview") {
      api.statewise({ ...filterCtx, split: null }).then(setStatewise).catch(() => {});
    } else if (view === "states" || view === "micromarkets") {
      api.statewise(filterCtx).then(setStatewise).catch(() => {});
    }
  }, [filterCtx, view]);

  useEffect(() => {
    api.panels(filterCtx).then((d) => setPanels(d.panels)).catch(() => {});
  }, [filterCtx]);

  useEffect(() => {
    if (view === "intake") api.sourceCards(filterCtx).then((d) => setSourceCards(d.cards)).catch(() => {});
  }, [filterCtx, view]);

  useEffect(() => {
    if (zoneCity) api.zone(zoneCity, filterCtx).then(setZoneData).catch(() => {});
  }, [zoneCity, filterCtx]);

  useEffect(() => {
    api.brokers({ ...filterCtx, sort, page, pageSize: PAGE_SIZE }).then(setBrokers).catch(() => {});
  }, [filterCtx, sort, page]);

  const loadGroupOptions = useCallback((key) => {
    api.groupOptions(key, filterCtx).then((d) => setGroupOptions((g) => ({ ...g, [key]: d.options })));
  }, [filterCtx]);

  useEffect(() => {
    if (openGroup) loadGroupOptions(openGroup);
  }, [openGroup, loadGroupOptions]);

  const toggleFilter = useCallback((key, val) => {
    setSel((s) => {
      const cur = s[key] || [];
      const next = cur.indexOf(val) > -1 ? cur.filter((x) => x !== val) : cur.concat([val]);
      return { ...s, [key]: next };
    });
    setPage(1);
  }, []);

  const setSortKey = useCallback((key) => {
    setSort((s) => ({ key, dir: s.key === key ? -s.dir : -1 }));
    setPage(1);
  }, []);

  const clearAll = useCallback(() => {
    setSel({}); setQInput(""); setQ(""); setDay(null); setSplit(null); setPage(1); setOpenGroup(null);
  }, []);

  const activeCount = useMemo(() => {
    let n = day ? 1 : 0;
    for (const k of Object.keys(sel)) n += (sel[k] || []).length;
    return n;
  }, [sel, day]);

  const chips = useMemo(() => {
    const list = [];
    if (day) {
      const d = new Date(day + "T00:00:00");
      list.push({ label: "Added on: " + d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }), onClick: () => setDay(null) });
    }
    const groupLabel = (key) => (meta.groups.find((g) => g.key === key) || {}).label || key;
    for (const key of Object.keys(sel)) {
      for (const v of sel[key] || []) list.push({ label: groupLabel(key) + ": " + v, onClick: () => toggleFilter(key, v) });
    }
    return list;
  }, [sel, day, meta.groups, toggleFilter]);

  const handleFiles = useCallback((files) => {
    if (!files || !files.length) return;
    api.uploads.create(Array.from(files)).then(() => {
      refreshUploads();
      setPage(1);
    });
  }, [refreshUploads]);

  const handleRenameUpload = useCallback((id, currentName) => {
    const next = window.prompt("Rename file", currentName);
    if (next && next.trim()) api.uploads.rename(id, next.trim()).then(refreshUploads);
  }, [refreshUploads]);

  const handleRemoveUpload = useCallback((id, name) => {
    if (!window.confirm(`Remove "${name}" and all records it contributed?`)) return;
    api.uploads.remove(id).then(refreshUploads);
  }, [refreshUploads]);

  const handleResetDb = useCallback(() => {
    if (!window.confirm("Clear all uploaded data? This cannot be undone.")) return;
    api.uploads.reset().then(() => { refreshUploads(); clearAll(); });
  }, [refreshUploads, clearAll]);

  const handleExport = useCallback(() => {
    const url = api.exportUrl({ ...filterCtx, sort });
    const a = document.createElement("a");
    a.href = url; a.download = "propequity-brokers.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setExportLabel(num(brokers.total) + " rows exported");
    clearTimeout(exportTimer.current);
    exportTimer.current = setTimeout(() => setExportLabel("Export selection"), 2400);
  }, [filterCtx, sort, brokers.total]);

  const currentViewMeta = meta.views.find((v) => v.key === view) || {};
  const hasRealData = uploads.some((u) => u.status === "ok" && (u.added > 0 || u.updated > 0));

  return (
    <div style={{ display: "grid", gridTemplateColumns: "224px 1fr", height: "100vh", overflow: "hidden", background: "#0B0E14" }}>
      <Sidebar
        views={meta.views}
        view={view}
        onSelectView={(v) => { setView(v); setOpenGroup(null); }}
        newTodayCount={intake?.newToday}
        uploads={uploads}
        onFiles={handleFiles}
        onRenameUpload={handleRenameUpload}
        onRemoveUpload={handleRemoveUpload}
        canReset={hasRealData}
        onReset={handleResetDb}
        sourceLine={hasRealData ? `${uploads.filter((u) => u.status === "ok").length} file(s) ingested · ${num(brokers.totalAll)} records` : "Seeded sample · 3,200 records"}
      />

      <div style={{ display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
        <Topbar
          q={qInput} onSearch={(v) => { setQInput(v); setPage(1); }}
          matchLine={`${num(brokers.total)} / ${num(brokers.totalAll)}`}
          activeCount={activeCount}
          onClearAll={clearAll}
          exportLabel={exportLabel}
          onExport={handleExport}
        />

        <div style={{ flex: 1, overflowY: "auto", padding: "18px 18px 30px", backgroundImage: "radial-gradient(#1B2130 1px, transparent 1px)", backgroundSize: "22px 22px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 1560, margin: "0 auto" }}>

            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap", animation: "peFade 0.3s linear both" }}>
              <div style={{ minWidth: 0 }}>
                <h1 style={{ fontSize: 18, fontWeight: 650, letterSpacing: "-0.015em" }}>Broker Database</h1>
                <p style={{ fontSize: 12.5, color: "#9AA6B8", marginTop: 3, maxWidth: 760 }}>{currentViewMeta.sub}</p>
              </div>
            </div>

            <FilterPanel
              groups={meta.groups}
              sel={sel}
              activeCount={activeCount}
              panelOpen={panelOpen}
              onTogglePanel={() => setPanelOpen((v) => !v)}
              openGroup={openGroup}
              onToggleGroup={(k) => setOpenGroup((g) => (g === k ? null : k))}
              groupOptions={groupOptions}
              onToggleFilter={toggleFilter}
              chips={chips}
            />

            {(view === "overview" || view === "intake") && hero && (
              <Hero hero={hero} intake={intake} />
            )}

            {view === "overview" && statewise && (
              <StatewiseCard
                statewise={statewise} split={split} onSplit={setSplit}
                selState={sel.state || []} onToggleState={(v) => toggleFilter("state", v)}
                onGoStates={() => setView("states")}
              />
            )}

            {(view === "states" || view === "micromarkets") && (
              <SplitBar split={split} onSplit={setSplit} />
            )}

            {view === "intake" && intake && (
              <IntakeSection
                intake={intake} day={day} onSelectDay={(k) => { setDay((d) => (d === k ? null : k)); setPage(1); }}
                sourceCards={sourceCards} selSource={sel.source || []} onToggleSource={(v) => toggleFilter("source", v)}
                uploads={uploads}
              />
            )}

            {gapCards.length > 0 && (
              <GapCards cards={gapCards} selQuality={sel.quality || []} onToggle={(v) => toggleFilter("quality", v)} />
            )}

            {panels.length > 0 && (
              <BarPanels panels={panels} sel={sel} onToggle={toggleFilter} onCityClick={(city) => setZoneCity(city)} view={view} />
            )}

            <RecordTable
              rows={brokers.rows} total={brokers.total} page={brokers.page || page} pages={brokers.pages}
              pageSize={PAGE_SIZE} sort={sort} onSort={setSortKey} onPage={setPage}
              dense={dense} onToggleDense={() => setDense((d) => !d)}
            />
          </div>
        </div>
      </div>

      {zoneCity && (
        <ZoneModal city={zoneCity} data={zoneData} onClose={() => setZoneCity(null)} selMicro={sel.micro || []} onToggleMicro={(v) => toggleFilter("micro", v)} />
      )}
    </div>
  );
}
