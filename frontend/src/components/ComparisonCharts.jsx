import { memo, useCallback, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  LineChart,
  Activity,
  PieChart,
  Compass,
  AlignLeft,
  CalendarDays,
  FolderKanban,
  Users,
  GitBranch,
  CheckCircle2,
  Flag,
  Layers,
  TrendingUp,
  Download,
  Hash,
} from "lucide-react";

const SERIES_COLORS = [
  "#2563EB", // Cobalt blue
  "#10B981", // Emerald
  "#F59E0B", // Amber
  "#EC4899", // Rose
  "#8B5CF6", // Violet
  "#06B6D4", // Cyan
];

const CHART_TYPES = [
  { id: "classic", label: "Marker Plot", Icon: TrendingUp },
  { id: "line", label: "Line Trend", Icon: LineChart },
  { id: "area", label: "Area Wave", Icon: Activity },
  { id: "bar", label: "Bar Graph", Icon: BarChart3 },
  { id: "horizontal", label: "Horizontal", Icon: AlignLeft },
  { id: "donut", label: "Donut / Pie", Icon: PieChart },
  { id: "radar", label: "Radar", Icon: Compass },
];

const DIMENSIONS = [
  {
    id: "daily",
    label: "Day-by-Day Work",
    subtitle: "Daily velocity & commits",
    yLabel: "Daily Items",
    Icon: CalendarDays,
    series: [
      { key: "tasksDone", label: "Tasks Completed" },
      { key: "tasksCreated", label: "Tasks Created" },
      { key: "notesReports", label: "Notes & Reports" },
      { key: "githubEvents", label: "GitHub Events" },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    subtitle: "Done vs active across projects",
    yLabel: "Project Count",
    Icon: FolderKanban,
    series: [
      { key: "done", label: "Done Tasks" },
      { key: "active", label: "Active Tasks" },
      { key: "notes", label: "Notes" },
      { key: "files", label: "Indexed Files" },
    ],
  },
  {
    id: "members",
    label: "Team Workload",
    subtitle: "Tasks per teammate",
    yLabel: "Assigned Tasks",
    Icon: Users,
    series: [
      { key: "done", label: "Completed" },
      { key: "inProgress", label: "In Progress / Review" },
      { key: "todo", label: "To Do" },
    ],
  },
  {
    id: "repositories",
    label: "Repos & Health",
    subtitle: "Commits, PRs & file health",
    yLabel: "Repo Signals",
    Icon: GitBranch,
    series: [
      { key: "commits", label: "30d Commits" },
      { key: "openPRs", label: "Open PRs" },
      { key: "openIssues", label: "Open Issues" },
      { key: "healthyFiles", label: "Healthy Files" },
      { key: "riskFiles", label: "At-Risk Files" },
    ],
  },
  {
    id: "statuses",
    label: "Task Status",
    subtitle: "Breakdown by state",
    yLabel: "Tasks",
    Icon: CheckCircle2,
    series: [{ key: "value", label: "Tasks" }],
  },
  {
    id: "priorities",
    label: "Task Priority",
    subtitle: "Urgency distribution",
    yLabel: "Tasks",
    Icon: Flag,
    series: [{ key: "value", label: "Tasks" }],
  },
  {
    id: "entities",
    label: "All Entities",
    subtitle: "Workspace inventory",
    yLabel: "Entity Count",
    Icon: Layers,
    series: [{ key: "value", label: "Count" }],
  },
];

function ComparisonCharts({ analytics }) {
  const [chartType, setChartType] = useState("classic");
  const [dimension, setDimension] = useState("daily");
  const [days, setDays] = useState(14);
  const [hiddenSeries, setHiddenSeries] = useState([]);
  const [showValues, setShowValues] = useState(true);
  const [hoverIdx, setHoverIdx] = useState(null);
  const [hoverInfo, setHoverInfo] = useState(null);
  const svgWrapRef = useRef(null);

  const dimConfig = DIMENSIONS.find((d) => d.id === dimension) || DIMENSIONS[0];

  const rows = useMemo(() => {
    const raw = analytics?.[dimension] || [];
    if (dimension === "daily") return raw.slice(-days);
    return raw.slice(0, 14);
  }, [analytics, dimension, days]);

  const activeSeries = useMemo(
    () => dimConfig.series.filter((s) => !hiddenSeries.includes(s.key)),
    [dimConfig, hiddenSeries]
  );

  const stats = useMemo(() => {
    if (!rows.length || !activeSeries.length) {
      return { total: 0, avg: 0, peakVal: 0, peakLabel: "—" };
    }
    let total = 0;
    let peakVal = 0;
    let peakLabel = "—";
    rows.forEach((r) => {
      const rowSum = activeSeries.reduce((sum, s) => sum + Number(r[s.key] || 0), 0);
      total += rowSum;
      activeSeries.forEach((s) => {
        const v = Number(r[s.key] || 0);
        if (v >= peakVal) {
          peakVal = v;
          peakLabel = `${r.label || r.name || r.date || "Item"} (${s.label})`;
        }
      });
    });
    const avg = Math.round((total / rows.length) * 10) / 10;
    return { total, avg, peakVal, peakLabel };
  }, [rows, activeSeries]);

  function toggleSeries(key) {
    setHiddenSeries((prev) =>
      prev.includes(key)
        ? prev.filter((k) => k !== key)
        : activeSeries.length > 1
          ? [...prev, key]
          : prev
    );
  }

  function exportSvg() {
    const svg = svgWrapRef.current?.querySelector("svg");
    if (!svg) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dev-intelligence-${dimension}-${chartType}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="chart-studio" aria-label="Workspace comparison charts">
      <div className="chart-studio-head">
        <div>
          <span className="eyebrow">VISUAL INTELLIGENCE & COMPARISON</span>
          <h2 style={{ margin: "4px 0 2px" }}>{dimConfig.label}</h2>
          <p className="chart-head-sub">{dimConfig.subtitle}</p>
        </div>

        <div className="chart-head-tools">
          {dimension === "daily" && (
            <div className="chart-window-pills" role="group" aria-label="Time window">
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  className={days === d ? "active" : ""}
                  onClick={() => setDays(d)}
                >
                  {d}D
                </button>
              ))}
            </div>
          )}

          {["classic", "line", "area", "bar"].includes(chartType) && (
            <button
              type="button"
              className={`chart-tool-btn ${showValues ? "active" : ""}`}
              onClick={() => setShowValues((v) => !v)}
              title="Toggle data point value labels"
            >
              <Hash size={13} /> Values
            </button>
          )}

          <button
            type="button"
            className="chart-tool-btn"
            onClick={exportSvg}
            disabled={!rows.length}
            title="Download chart as SVG"
          >
            <Download size={13} /> SVG
          </button>
        </div>
      </div>

      {/* Amazing Interactive Dimension Chooser */}
      <div className="chart-chooser-dock" role="region" aria-label="Choose dataset to visualize">
        <div className="chart-dim-grid">
          {DIMENSIONS.map((d) => {
            const Icon = d.Icon;
            const active = dimension === d.id;
            return (
              <button
                key={d.id}
                type="button"
                className={`chart-dim-card ${active ? "active" : ""}`}
                onClick={() => {
                  setDimension(d.id);
                  setHiddenSeries([]);
                  setHoverIdx(null);
                  setHoverInfo(null);
                }}
              >
                <span className="chart-dim-icon">
                  <Icon size={16} />
                </span>
                <span className="chart-dim-text">
                  <strong>{d.label}</strong>
                  <small>{d.subtitle}</small>
                </span>
              </button>
            );
          })}
        </div>

        <div className="chart-type-row">
          <span className="chart-type-label">Chart Style</span>
          <div className="chart-type-pills" role="group" aria-label="Chart type">
            {CHART_TYPES.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={chartType === id ? "active" : ""}
                onClick={() => {
                  setChartType(id);
                  setHoverIdx(null);
                  setHoverInfo(null);
                }}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="chart-kpi-strip">
        <div className="chart-kpi-pill">
          <span>Total Volume</span>
          <strong>{stats.total}</strong>
        </div>
        <div className="chart-kpi-pill">
          <span>Average / Point</span>
          <strong>{stats.avg}</strong>
        </div>
        <div className="chart-kpi-pill">
          <span>Peak Value</span>
          <strong>{stats.peakVal}</strong>
          <small>{stats.peakLabel}</small>
        </div>
        <div className="chart-kpi-pill">
          <span>Data Points</span>
          <strong>{rows.length}</strong>
        </div>
      </div>

      {/* Interactive Series Legend */}
      {dimConfig.series.length > 1 && (
        <div className="chart-legend" role="group" aria-label="Toggle metrics">
          {dimConfig.series.map((s, idx) => {
            const color = SERIES_COLORS[idx % SERIES_COLORS.length];
            const isHidden = hiddenSeries.includes(s.key);
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => toggleSeries(s.key)}
                className={`chart-legend-item ${isHidden ? "muted" : ""}`}
              >
                <span className="chart-legend-marker" style={{ borderColor: color, background: chartType === "classic" ? "var(--bg-tile)" : color }} />
                {s.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="chart-canvas-wrap" ref={svgWrapRef} onMouseLeave={() => { setHoverIdx(null); setHoverInfo(null); }}>
        {!rows.length ? (
          <div className="empty">No data available yet for this comparison.</div>
        ) : (
          <ChartRenderer
            type={chartType}
            rows={rows}
            series={activeSeries}
            allSeries={dimConfig.series}
            yLabel={dimConfig.yLabel}
            showValues={showValues}
            hoverIdx={hoverIdx}
            setHoverIdx={setHoverIdx}
            onHover={setHoverInfo}
          />
        )}
      </div>

      <div className="chart-inspector-bar">
        {hoverInfo ? (
          <span><strong>{hoverInfo.title}</strong> — {hoverInfo.detail}</span>
        ) : (
          <span>Hover any marker, bar, or slice to inspect exact values · Click legend pills to toggle series.</span>
        )}
      </div>
    </section>
  );
}

const ChartRenderer = memo(function ChartRenderer({ type, rows, series, allSeries, yLabel, showValues, hoverIdx, setHoverIdx, onHover }) {
  const W = 780;
  const H = 330;
  const pad = { top: 28, right: 26, bottom: 52, left: 60 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const colorOf = (key) => {
    const idx = allSeries.findIndex((s) => s.key === key);
    return SERIES_COLORS[(idx >= 0 ? idx : 0) % SERIES_COLORS.length];
  };

  const labelOf = (r) => r.label || r.name || r.date || "Item";

  const rawMax = Math.max(1, ...rows.flatMap((r) => series.map((s) => Number(r[s.key] || 0))));
  const niceStep = rawMax <= 10 ? 2 : rawMax <= 25 ? 5 : Math.ceil(rawMax / 5 / 5) * 5;
  const maxVal = Math.max(niceStep * 5, rawMax);

  if (type === "donut") {
    const primaryKey = series[0]?.key || "value";
    const items = rows.map((r, idx) => ({
      name: labelOf(r),
      value: series.length === 1
        ? Number(r[primaryKey] || 0)
        : series.reduce((sum, s) => sum + Number(r[s.key] || 0), 0),
      color: SERIES_COLORS[idx % SERIES_COLORS.length],
    }));
    const total = items.reduce((a, b) => a + b.value, 0);
    if (total === 0) {
      return <div className="empty">All values are currently 0 for this breakdown.</div>;
    }
    let angle = -Math.PI / 2;
    const cx = 200;
    const cy = 155;
    const outerR = 112;
    const innerR = 64;

    return (
      <div className="chart-donut-grid">
        <svg viewBox="0 0 400 310" style={{ width: "100%", maxHeight: 300 }}>
          {items.map((item, idx) => {
            if (!item.value) return null;
            const slice = (item.value / total) * Math.PI * 2;
            const end = angle + slice;
            const large = slice > Math.PI ? 1 : 0;
            const x1 = cx + outerR * Math.cos(angle);
            const y1 = cy + outerR * Math.sin(angle);
            const x2 = cx + outerR * Math.cos(end);
            const y2 = cy + outerR * Math.sin(end);
            const x3 = cx + innerR * Math.cos(end);
            const y3 = cy + innerR * Math.sin(end);
            const x4 = cx + innerR * Math.cos(angle);
            const y4 = cy + innerR * Math.sin(angle);
            const d =
              slice >= Math.PI * 1.999
                ? `M ${cx} ${cy - outerR} A ${outerR} ${outerR} 0 1 1 ${cx - 0.01} ${cy - outerR} L ${cx - 0.01} ${cy - innerR} A ${innerR} ${innerR} 0 1 0 ${cx} ${cy - innerR} Z`
                : `M ${x1} ${y1} A ${outerR} ${outerR} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 ${large} 0 ${x4} ${y4} Z`;
            angle = end;
            return (
              <path
                key={idx}
                d={d}
                fill={item.color}
                stroke="var(--bg-tile)"
                strokeWidth="2.5"
                style={{ cursor: "pointer" }}
                onMouseEnter={() => onHover({ title: item.name, detail: `${item.value} (${Math.round((item.value / total) * 100)}%)` })}
              >
                <title>{`${item.name}: ${item.value}`}</title>
              </path>
            );
          })}
          <text x={cx} y={cy - 4} textAnchor="middle" fill="var(--text-primary)" fontSize="24" fontWeight="700">{total}</text>
          <text x={cx} y={cy + 16} textAnchor="middle" fill="var(--text-muted)" fontSize="11">TOTAL</text>
        </svg>

        <div style={{ display: "grid", gap: 8 }}>
          {items.map((item, idx) => (
            <div key={idx} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "7px 12px", borderRadius: 12, background: "var(--bg-input)" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: item.color }} />
                {item.name}
              </span>
              <strong style={{ fontSize: 13 }}>{item.value} ({Math.round((item.value / total) * 100)}%)</strong>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === "radar") {
    const radarRows = rows.slice(0, 8);
    const n = radarRows.length;
    if (n < 3) {
      return <div className="empty">Radar chart needs at least 3 categories; switch to Marker Plot or Bar.</div>;
    }
    const cx = W / 2;
    const cy = H / 2 + 4;
    const R = 112;
    const angleFor = (i) => (i / n) * Math.PI * 2 - Math.PI / 2;

    return (
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", minWidth: 320, maxHeight: 330 }}>
        {[0.25, 0.5, 0.75, 1].map((lvl) => (
          <polygon
            key={lvl}
            points={radarRows
              .map((_, i) => {
                const a = angleFor(i);
                return `${cx + R * lvl * Math.cos(a)},${cy + R * lvl * Math.sin(a)}`;
              })
              .join(" ")}
            fill="none"
            stroke="var(--border-subtle)"
            strokeDasharray="3 3"
          />
        ))}
        {radarRows.map((r, i) => {
          const a = angleFor(i);
          const lx = cx + (R + 22) * Math.cos(a);
          const ly = cy + (R + 22) * Math.sin(a);
          return (
            <g key={i}>
              <line x1={cx} y1={cy} x2={cx + R * Math.cos(a)} y2={cy + R * Math.sin(a)} stroke="var(--border-subtle)" />
              <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fill="var(--text-secondary)" fontSize="11" fontWeight="600">
                {labelOf(r).slice(0, 14)}
              </text>
            </g>
          );
        })}
        {series.map((s) => {
          const c = colorOf(s.key);
          const pts = radarRows
            .map((r, i) => {
              const val = Number(r[s.key] || 0);
              const ratio = val / maxVal;
              const a = angleFor(i);
              return `${cx + R * ratio * Math.cos(a)},${cy + R * ratio * Math.sin(a)}`;
            })
            .join(" ");
          return <polygon key={s.key} points={pts} fill={c} fillOpacity="0.22" stroke={c} strokeWidth="2.2" />;
        })}
      </svg>
    );
  }

  if (type === "horizontal") {
    const rowH = 36;
    const hHeight = Math.max(210, rows.length * rowH + 40);
    const leftPad = 140;
    const barMaxW = W - leftPad - 44;
    const rowMax = Math.max(1, ...rows.map((rr) => series.reduce((a, s) => a + Number(rr[s.key] || 0), 0)));
    return (
      <svg viewBox={`0 0 ${W} ${hHeight}`} style={{ width: "100%", minWidth: 420 }}>
        {rows.map((r, idx) => {
          const y = 18 + idx * rowH;
          const totalRow = series.reduce((a, s) => a + Number(r[s.key] || 0), 0);
          let accX = leftPad;
          return (
            <g
              key={idx}
              style={{ cursor: "pointer" }}
              onMouseEnter={() => onHover({ title: labelOf(r), detail: series.map((s) => `${s.label}: ${r[s.key] || 0}`).join(" · ") })}
            >
              <text x={leftPad - 10} y={y + 15} textAnchor="end" fill="var(--text-secondary)" fontSize="12" fontWeight="600">
                {labelOf(r).slice(0, 18)}
              </text>
              <rect x={leftPad} y={y + 2} width={barMaxW} height={18} rx={9} fill="var(--bg-input)" />
              {series.map((s) => {
                const v = Number(r[s.key] || 0);
                const w = (v / rowMax) * barMaxW;
                const x = accX;
                accX += w;
                return w > 0 ? <rect key={s.key} x={x} y={y + 2} width={w} height={18} rx={6} fill={colorOf(s.key)} /> : null;
              })}
              <text x={accX + 8} y={y + 15} fill="var(--text-primary)" fontSize="12" fontWeight="700">{totalRow}</text>
            </g>
          );
        })}
      </svg>
    );
  }

  // Reference Marker Plot ("classic"), Line Trend ("line"), Area Wave ("area"), or Bar Graph ("bar")
  const stepX = plotW / Math.max(1, rows.length);
  const yTicks = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const isClassic = type === "classic";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", minWidth: 480, maxHeight: 350 }}>
      {/* Framed Plot Area for Reference Marker Plot */}
      {isClassic && (
        <rect
          x={pad.left}
          y={pad.top}
          width={plotW}
          height={plotH}
          fill="color-mix(in srgb, var(--bg-surface-elevated) 55%, transparent)"
          stroke="var(--border-strong)"
          strokeWidth="1.2"
        />
      )}

      {/* Rotated Y-Axis Label */}
      <text
        x={18}
        y={pad.top + plotH / 2}
        textAnchor="middle"
        fill="var(--text-secondary)"
        fontSize="12"
        fontWeight="700"
        transform={`rotate(-90 18 ${pad.top + plotH / 2})`}
      >
        {yLabel}
      </text>

      {/* Y-Axis Gridlines & Ticks */}
      {yTicks.map((t) => {
        const y = pad.top + plotH * (1 - t);
        return (
          <g key={t}>
            <line
              x1={pad.left}
              y1={y}
              x2={W - pad.right}
              y2={y}
              stroke="var(--border-subtle)"
              strokeDasharray="4 4"
            />
            {isClassic && (
              <line x1={pad.left - 4} y1={y} x2={pad.left + 4} y2={y} stroke="var(--text-secondary)" strokeWidth="1.2" />
            )}
            <text x={pad.left - 9} y={y + 4} textAnchor="end" fill="var(--text-muted)" fontSize="11" fontWeight="600">
              {Math.round(maxVal * t)}
            </text>
          </g>
        );
      })}

      {/* X-Axis Labels & Ticks */}
      {rows.map((r, i) => {
        const cx = pad.left + stepX * i + stepX / 2;
        const showLabel = rows.length <= 14 || i % Math.ceil(rows.length / 10) === 0;
        return (
          <g key={i}>
            {isClassic && (
              <line
                x1={cx}
                y1={pad.top + plotH - 3}
                x2={cx}
                y2={pad.top + plotH + 4}
                stroke="var(--text-secondary)"
                strokeWidth="1.1"
              />
            )}
            {showLabel && (
              <text x={cx} y={H - 20} textAnchor="middle" fill="var(--text-muted)" fontSize="11" fontWeight="600">
                {labelOf(r).slice(0, 10)}
              </text>
            )}
          </g>
        );
      })}

      {/* Hover Crosshair Guide */}
      {hoverIdx != null && rows[hoverIdx] && (
        <line
          x1={pad.left + stepX * hoverIdx + stepX / 2}
          y1={pad.top}
          x2={pad.left + stepX * hoverIdx + stepX / 2}
          y2={pad.top + plotH}
          stroke="#60a5fa"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
      )}

      {/* Bar Graph */}
      {type === "bar" &&
        rows.map((r, i) => {
          const groupW = Math.min(46, stepX * 0.72);
          const barW = Math.max(5, groupW / Math.max(1, series.length) - 2);
          const startX = pad.left + stepX * i + (stepX - groupW) / 2;
          return (
            <g
              key={i}
              style={{ cursor: "pointer" }}
              onMouseEnter={() => {
                setHoverIdx(i);
                onHover({ title: labelOf(r), detail: series.map((s) => `${s.label}: ${r[s.key] || 0}`).join(" · ") });
              }}
            >
              {series.map((s, sIdx) => {
                const v = Number(r[s.key] || 0);
                const h = (v / maxVal) * plotH;
                const x = startX + sIdx * (barW + 2);
                const y = pad.top + plotH - h;
                return (
                  <g key={s.key}>
                    <rect x={x} y={y} width={barW} height={Math.max(2, h)} rx={4} fill={colorOf(s.key)}>
                      <title>{`${labelOf(r)} · ${s.label}: ${v}`}</title>
                    </rect>
                    {showValues && v > 0 && series.length <= 2 && (
                      <text x={x + barW / 2} y={y - 5} textAnchor="middle" fill="var(--text-primary)" fontSize="10.5" fontWeight="700">
                        {v}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

      {/* Reference Marker Plot / Line Trend / Area Wave */}
      {(isClassic || type === "line" || type === "area") &&
        series.map((s, sIdx) => {
          const c = colorOf(s.key);
          const pts = rows.map((r, i) => {
            const x = pad.left + stepX * i + stepX / 2;
            const y = pad.top + plotH - (Number(r[s.key] || 0) / maxVal) * plotH;
            return { x, y, v: Number(r[s.key] || 0), label: labelOf(r), idx: i };
          });
          const linePath = pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
          const areaPath =
            pts.length > 0
              ? `${linePath} L ${pts[pts.length - 1].x} ${pad.top + plotH} L ${pts[0].x} ${pad.top + plotH} Z`
              : "";
          const showPointLabels = showValues && (series.length === 1 || sIdx === 0 || isClassic);

          return (
            <g key={s.key}>
              {type === "area" && <path d={areaPath} fill={c} fillOpacity="0.16" />}
              <path
                d={linePath}
                fill="none"
                stroke={c}
                strokeWidth={isClassic ? "2.4" : "2.6"}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {pts.map((p, idx) => {
                const isHovered = hoverIdx === p.idx;
                return (
                  <g
                    key={idx}
                    style={{ cursor: "pointer" }}
                    onMouseEnter={() => {
                      setHoverIdx(p.idx);
                      onHover({
                        title: p.label,
                        detail: series.map((ser) => `${ser.label}: ${rows[p.idx]?.[ser.key] || 0}`).join(" · "),
                      });
                    }}
                  >
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isHovered ? 6.5 : isClassic ? 4.8 : 4.2}
                      fill={isClassic ? "var(--bg-surface-elevated)" : c}
                      stroke={isClassic ? c : "var(--bg-tile)"}
                      strokeWidth={isClassic ? "2.4" : "1.6"}
                    >
                      <title>{`${p.label} · ${s.label}: ${p.v}`}</title>
                    </circle>
                    {showPointLabels && (series.length === 1 || isHovered || (isClassic && rows.length <= 14 && sIdx === 0)) && (
                      <text
                        x={p.x}
                        y={Math.max(pad.top + 11, p.y - 10)}
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize="11"
                        fontWeight="700"
                      >
                        {p.v}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

      {/* Invisible wide hover columns for effortless crosshair tracking */}
      {(isClassic || type === "line" || type === "area") &&
        rows.map((r, i) => (
          <rect
            key={`hit-${i}`}
            x={pad.left + stepX * i}
            y={pad.top}
            width={stepX}
            height={plotH}
            fill="transparent"
            onMouseEnter={() => {
              setHoverIdx(i);
              onHover({
                title: labelOf(r),
                detail: series.map((s) => `${s.label}: ${r[s.key] || 0}`).join(" · "),
              });
            }}
          />
        ))}
    </svg>
  );
});

export default memo(ComparisonCharts);
