import { layout, W, H } from "../services/graphLayout";
import RichText from "../components/RichText";
import AILoader from "../components/AILoader";
import ComparisonCharts from "../components/ComparisonCharts";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search, ZoomIn, ZoomOut, RotateCcw, Network, BrainCircuit, BarChart3, Layers
} from "lucide-react";
import { api } from "../services/api";

const palette = {
  project: "#7c3aed",
  task: "#2563eb",
  note: "#059669",
  report: "#c026d3",
  github: "#334155",
  risk: "#e11d48",
  file: "#0891b2",
  member: "#ea580c",
};

const labels = {
  project: "Projects",
  task: "Tasks",
  note: "Notes",
  report: "Reports",
  github: "Repositories",
  risk: "Risks",
  file: "Files",
  member: "Team members",
};

const EDGE_STYLES = {
  contains: { dash: undefined, color: "currentColor" },
  tracks: { dash: undefined, color: "currentColor" },
  blocks: { dash: "8 4", color: "#e11d48" },
  risks: { dash: "2 4", color: "#f43f5e" },
  links_to: { dash: "6 3 2 3", color: "#2563eb" },
  documents: { dash: "6 3 2 3", color: "#059669" },
  summarizes: { dash: "6 3 2 3", color: "#c026d3" },
};

function NodeGlyph({ type }) {
  const stroke = "#FFFFFF";
  const common = {
    fill: "none",
    stroke,
    strokeWidth: "1.9",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    pointerEvents: "none",
  };
  switch (type) {
    case "member":
      return (
        <g {...common}>
          <circle cx="0" cy="-3.5" r="3.4" />
          <path d="M -6 6.5 C -6 2.5, 6 2.5, 6 6.5" />
        </g>
      );
    case "github":
      return (
        <g {...common}>
          <circle cx="-3.5" cy="-4.5" r="2" />
          <circle cx="3.5" cy="-1.5" r="2" />
          <circle cx="-3.5" cy="5" r="2" />
          <path d="M -3.5 -2.5 L -3.5 3 M 3.5 0.5 C 3.5 3, -3.5 2, -3.5 3" />
        </g>
      );
    case "project":
      return (
        <path
          {...common}
          d="M -6.5 -4.5 L -2 -4.5 L -0.5 -2.5 L 6.5 -2.5 L 6.5 5.5 L -6.5 5.5 Z"
        />
      );
    case "task":
      return (
        <g {...common}>
          <rect x="-5.5" y="-5.5" width="11" height="11" rx="2" />
          <path d="M -3 0 L -0.8 2.2 L 3.2 -2" />
        </g>
      );
    case "file":
      return (
        <g {...common}>
          <path d="M -4.5 -6 L 2 -6 L 5 -3 L 5 6 L -4.5 6 Z" />
          <path d="M -1.5 0.5 L -3 2 L -1.5 3.5 M 1.5 0.5 L 3 2 L 1.5 3.5" />
        </g>
      );
    case "note":
      return (
        <g {...common}>
          <rect x="-5" y="-6" width="10" height="12" rx="1.5" />
          <path d="M -2.5 -2 L 2.5 -2 M -2.5 1 L 2.5 1 M -2.5 4 L 1 4" />
        </g>
      );
    case "report":
      return (
        <g {...common}>
          <path d="M -5.5 5 L 5.5 5" />
          <path d="M -3.5 5 L -3.5 0 M 0 5 L 0 -4 M 3.5 5 L 3.5 -1.5" />
        </g>
      );
    case "risk":
      return (
        <g {...common}>
          <path d="M 0 -6 L 6.5 5 L -6.5 5 Z" />
          <path d="M 0 -2 L 0 1.2 M 0 3.3 L 0 3.5" />
        </g>
      );
    default:
      return <circle cx="0" cy="0" r="3" fill="#FFFFFF" pointerEvents="none" />;
  }
}

export default function GraphExplorer({ onNavigate }) {
  const [viewMode, setViewMode] = useState("both"); // "both" | "network" | "charts"
  const [graph, setGraph] = useState({ nodes: [], edges: [], projects: [], analytics: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [types, setTypes] = useState(Object.keys(labels));
  const [project, setProject] = useState("");
  const [risk, setRisk] = useState("all");
  const [search, setSearch] = useState("");
  const [layoutMode, setLayoutMode] = useState("force");
  const [depth, setDepth] = useState(2);
  const [selectedId, setSelectedId] = useState("");
  const [focus, setFocus] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [insight, setInsight] = useState("");
  const [insightBusy, setInsightBusy] = useState(false);
  const drag = useRef(null);
  const canvas = useRef(null);

  useEffect(() => {
    let live = true;
    api
      .get("/graph")
      .then((r) => {
        if (live) {
          setGraph({
            nodes: r.data.nodes || [],
            edges: r.data.edges || [],
            projects: r.data.projects || [],
            analytics: r.data.analytics || null,
          });
        }
      })
      .catch((e) => {
        if (live) setError(e.response?.data?.message || "Cannot load dependency graph");
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, []);

  const included = useMemo(
    () =>
      graph.nodes.filter(
        (n) =>
          types.includes(n.type) &&
          (!project || n.projectId === project || (n.type === "project" && n.entityId === project)) &&
          (risk === "all" ||
            (risk === "high"
              ? n.severity === "high" ||
                n.severity === "critical" ||
                n.priority === "high" ||
                n.priority === "critical" ||
                n.status === "at-risk"
              : n.type === "risk" || n.status === "at-risk"))
      ),
    [graph, types, project, risk]
  );

  const matched = useMemo(
    () => included.filter((n) => n.label.toLowerCase().includes(search.trim().toLowerCase())),
    [included, search]
  );

  const ids = useMemo(() => new Set(included.map((n) => n.id)), [included]);
  const edges = useMemo(
    () => graph.edges.filter((e) => ids.has(e.source) && ids.has(e.target)),
    [graph, ids]
  );
  const positions = useMemo(() => layout(included, edges, layoutMode), [included, edges, layoutMode]);
  const selected = included.find((n) => n.id === selectedId);
  const connections = edges.filter((e) => e.source === selectedId || e.target === selectedId);

  useEffect(() => {
    if (selectedId && !included.some((n) => n.id === selectedId)) setSelectedId("");
  }, [included, selectedId]);

  const distance = useMemo(() => {
    const d = new Map();
    if (!selectedId) return d;
    d.set(selectedId, 0);
    for (let step = 0; step < depth; step++) {
      edges.forEach((e) => {
        if (d.get(e.source) === step && !d.has(e.target)) d.set(e.target, step + 1);
        if (d.get(e.target) === step && !d.has(e.source)) d.set(e.source, step + 1);
      });
    }
    return d;
  }, [selectedId, depth, edges]);

  function focusNode(n, shouldCenter = false) {
    setSelectedId(n.id);
    if (!shouldCenter) return;
    const pos = positions[n.id];
    if (pos) {
      const z = Math.max(zoom, 1.2);
      setPan({ x: (W / 2 - pos.x) * z, y: (H / 2 - pos.y) * z });
      setZoom(z);
    }
  }

  function reset() {
    setPan({ x: 0, y: 0 });
    setZoom(1);
    setSelectedId("");
  }

  async function insights() {
    setInsightBusy(true);
    setError("");
    try {
      const r = await api.post("/ai/workbench", {
        mode: "graph-insights",
        question: `Analyze the dependency graph including ${included.length} visible entities, the selected project and risk clusters.`,
      });
      setInsight(r.data.answer || "No insights returned");
    } catch (e) {
      setError(e.response?.data?.message || "Graph insights unavailable");
    } finally {
      setInsightBusy(false);
    }
  }

  const links = {
    task: "tasks",
    project: "projects",
    note: "notes",
    report: "reports",
    github: "github",
    file: "file-health",
    risk: "risks",
    member: "team",
  };

  return (
    <div className="page graph-page">
      <div className="page-title">
        <div>
          <span className="eyebrow">CONNECTED ENGINEERING DATA</span>
          <h1>Graph Explorer</h1>
          <p>Trace entity relationships, inspect day-by-day work, and compare workspace metrics.</p>
        </div>
        <button className="primary small" onClick={insights} disabled={insightBusy}>
          <BrainCircuit size={16} /> {insightBusy ? "Analyzing…" : "AI Graph Insights"}
        </button>
      </div>

      {error && <div className="error-box" role="alert">{error}</div>}

      <div className="graph-mode-bar">
        <div className="graph-mode-tabs" role="tablist" aria-label="Graph Explorer view">
          <button type="button" role="tab" aria-selected={viewMode === "both"} className={viewMode === "both" ? "active" : ""} onClick={() => setViewMode("both")}>
            <Layers size={15} /> All Views
          </button>
          <button type="button" role="tab" aria-selected={viewMode === "network"} className={viewMode === "network" ? "active" : ""} onClick={() => setViewMode("network")}>
            <Network size={15} /> Network Graph
          </button>
          <button type="button" role="tab" aria-selected={viewMode === "charts"} className={viewMode === "charts" ? "active" : ""} onClick={() => setViewMode("charts")}>
            <BarChart3 size={15} /> Charts & Compare
          </button>
        </div>
      </div>

      {(viewMode === "both" || viewMode === "charts") && (
        <ComparisonCharts analytics={graph.analytics} />
      )}

      {(viewMode === "both" || viewMode === "network") && (
        <>
          <section className="graph-filters" aria-label="Graph filters">
            <label>
              Search Entities
              <div className="graph-search">
                <Search size={16} />
                <input placeholder="Find a node…" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </label>
            <label>
              Project
              <select value={project} onChange={(e) => { setProject(e.target.value); reset(); }}>
                <option value="">All projects</option>
                {graph.projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </label>
            <label>
              Risk
              <select value={risk} onChange={(e) => setRisk(e.target.value)}>
                <option value="all">All levels</option>
                <option value="high">High & critical</option>
                <option value="flagged">Flagged entities</option>
              </select>
            </label>
            <label>
              Layout
              <select value={layoutMode} onChange={(e) => { setLayoutMode(e.target.value); reset(); }}>
                <option value="force">Relationship force</option>
                <option value="hierarchical">Hierarchical</option>
                <option value="radial">Radial</option>
              </select>
            </label>
          </section>

          <div className="graph-types" aria-label="Entity types">
            {Object.entries(labels).map(([id, label]) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={types.includes(id)}
                  onChange={(e) =>
                    setTypes((previous) =>
                      e.target.checked ? [...previous, id] : previous.filter((x) => x !== id)
                    )
                  }
                />
                <span style={{ background: palette[id] }} />
                {label}
              </label>
            ))}
          </div>

          <div className="graph-overview">
            {[
              ["Visible entities", included.length],
              ["Relationships", edges.length],
              ["Risk signals", included.filter((n) => n.type === "risk" || n.status === "at-risk").length],
              ["Connected entities", new Set(edges.flatMap((e) => [e.source, e.target])).size],
            ].map(([label, value]) => (
              <div key={label}>
                <small>{label}</small>
                <strong>{value}</strong>
              </div>
            ))}
          </div>

          <div className="graph-shell">
            <section className="graph-workspace">
              <div className="graph-toolbar">
                <span>{included.length} nodes · {edges.length} links</span>
                <div className="graph-controls">
                  <label>
                    Depth <input type="range" min="1" max="4" value={depth} onChange={(e) => setDepth(Number(e.target.value))} /> {depth}
                  </label>
                  <label>
                    <input type="checkbox" checked={focus} onChange={(e) => setFocus(e.target.checked)} /> Focus
                  </label>
                  <button onClick={() => setZoom((v) => Math.min(3, v * 1.2))} aria-label="Zoom in"><ZoomIn size={17} /></button>
                  <button onClick={() => setZoom((v) => Math.max(0.35, v / 1.2))} aria-label="Zoom out"><ZoomOut size={17} /></button>
                  <button onClick={reset} aria-label="Reset graph"><RotateCcw size={17} /></button>
                </div>
              </div>

              <div className="graph-canvas" ref={canvas}>
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  role="img"
                  aria-label="Interactive dependency graph"
                  style={{ touchAction: "none" }}
                  onPointerDown={(e) => {
                    if (e.target.tagName === "svg") {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      drag.current = { x: e.clientX, y: e.clientY, pan, moved: false };
                    }
                  }}
                  onPointerMove={(e) => {
                    if (drag.current) {
                      const dx = e.clientX - drag.current.x;
                      const dy = e.clientY - drag.current.y;
                      if (!drag.current.moved && Math.hypot(dx, dy) < 4) return;
                      drag.current.moved = true;
                      const rect = canvas.current?.getBoundingClientRect();
                      const ratio = W / (rect?.width || W);
                      setPan({
                        x: drag.current.pan.x + dx * ratio,
                        y: drag.current.pan.y + dy * ratio,
                      });
                    }
                  }}
                  onPointerUp={() => (drag.current = null)}
                  onPointerCancel={() => (drag.current = null)}
                  onWheel={(e) => {
                    if (e.ctrlKey) {
                      e.preventDefault();
                      setZoom((v) => Math.min(3, Math.max(0.35, v * (e.deltaY < 0 ? 1.1 : 0.9))));
                    }
                  }}
                >
                  <defs>
                    <marker id="graph-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                      <path d="M0 0 L6 3 L0 6 Z" fill="currentColor" />
                    </marker>
                  </defs>
                  <g transform={`translate(${pan.x + W / 2} ${pan.y + H / 2}) scale(${zoom}) translate(${-W / 2} ${-H / 2})`}>
                    {edges.map((e, idx) => {
                      const sx = positions[e.source]?.x || 0;
                      const sy = positions[e.source]?.y || 0;
                      const tx = positions[e.target]?.x || 0;
                      const ty = positions[e.target]?.y || 0;
                      const dx = tx - sx;
                      const dy = ty - sy;
                      const dist = Math.max(1, Math.hypot(dx, dy));
                      const trim = Math.min(0.45, 23 / dist);
                      const ex = tx - dx * trim;
                      const ey = ty - dy * trim;
                      // Gentle curved quadratic Bezier control point so edges don't stack on top of each other.
                      const bend = (idx % 2 === 0 ? 1 : -1) * Math.min(30, dist * 0.14);
                      const cx = (sx + ex) / 2 + (-dy / dist) * bend;
                      const cy = (sy + ey) / 2 + (dx / dist) * bend;
                      const style = EDGE_STYLES[e.type] || { dash: "4 3", color: "currentColor" };
                      return (
                        <path
                          key={e.id}
                          d={`M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`}
                          fill="none"
                          stroke={style.color}
                          strokeDasharray={style.dash}
                          opacity={focus && selectedId && (!distance.has(e.source) || !distance.has(e.target)) ? 0.08 : 0.44}
                          strokeWidth={selectedId && (e.source === selectedId || e.target === selectedId) ? 2.8 : 1.7}
                          markerEnd="url(#graph-arrow)"
                        >
                          <title>{e.type.replaceAll("_", " ")}</title>
                        </path>
                      );
                    })}

                    {included.map((n) => {
                      const isSel = selectedId === n.id;
                      const r = isSel ? 23 : 18;
                      const nx = positions[n.id]?.x ?? W / 2;
                      const ny = positions[n.id]?.y ?? H / 2;
                      return (
                        <g
                          key={n.id}
                          role="button"
                          tabIndex={0}
                          aria-label={`Inspect ${n.type}: ${n.label}`}
                          transform={`translate(${nx} ${ny})`}
                          style={{ cursor: "pointer", opacity: focus && selectedId && !distance.has(n.id) ? 0.18 : 1 }}
                          onClick={(e) => { e.stopPropagation(); focusNode(n, false); }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") focusNode(n, true);
                          }}
                        >
                          {isSel && <circle r={r + 5} fill="none" stroke={palette[n.type] || "#2563eb"} strokeOpacity="0.35" strokeWidth="3" />}
                          <circle
                            r={r}
                            fill={palette[n.type] || "#64748b"}
                            stroke="#FFFFFF"
                            strokeWidth={isSel ? "3" : "1.8"}
                          />
                          <NodeGlyph type={n.type} />
                          <text textAnchor="middle" y="-27" fill="var(--text)" fontSize="11.5" fontWeight="600" className="graph-node-label">
                            {included.length <= 45 || isSel || (search && matched.some((m) => m.id === n.id)) ? n.label.slice(0, 24) : ""}
                          </text>
                          <title>{`${n.label} · ${n.type}`}</title>
                        </g>
                      );
                    })}
                  </g>
                </svg>

                {loading ? (
                  <div className="graph-empty">Loading graph…</div>
                ) : !included.length ? (
                  <div className="graph-empty"><Network size={28} /><p>No nodes match your filters.</p></div>
                ) : search && !matched.length ? (
                  <div className="graph-empty">No search matches. Try another term.</div>
                ) : null}
              </div>

              <div className="graph-matches">
                {search && matched.slice(0, 7).map((n) => (
                  <button key={n.id} onClick={() => focusNode(n, true)}>
                    {n.label} <small>{n.type}</small>
                  </button>
                ))}
              </div>
              <div className="graph-edge-legend" aria-label="Connection line legend">
                <span className="graph-edge-legend-item"><span className="graph-edge-sample" /> Solid: Owns / Tracks</span>
                <span className="graph-edge-legend-item"><span className="graph-edge-sample dashed" /> Dashed: Blocks</span>
                <span className="graph-edge-legend-item"><span className="graph-edge-sample dotted" /> Dotted: Risk</span>
                <span className="graph-edge-legend-item"><span className="graph-edge-sample dashdot" /> Dash-Dot: Links / Docs</span>
              </div>
              <p className="upgrade-muted">Drag the canvas to pan. Select a node to inspect and reveal its neighbors.</p>
            </section>

            <aside className="graph-inspector">
              <h2>Inspector</h2>
              {selected ? (
                <>
                  <span className="upgrade-chip">{selected.type}</span>
                  <h3>{selected.label}</h3>
                  <dl>
                    {[
                      ["Status", selected.status],
                      ["Priority", selected.priority || selected.severity],
                      ["Health score", selected.healthScore],
                      ["Project", graph.projects.find((p) => p.id === selected.projectId)?.name],
                      ["Connections", connections.length],
                    ]
                      .filter(([, v]) => v !== undefined && v !== null && v !== "")
                      .map(([k, v]) => (
                        <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                      ))}
                  </dl>
                  {selected.flags?.length > 0 && <p>Signals: {selected.flags.join(", ")}</p>}
                  <h4>Connected entities</h4>
                  <div className="graph-neighbors">
                    {connections.length ? (
                      connections.map((e) => {
                        const neighbor = included.find((n) => n.id === (e.source === selectedId ? e.target : e.source));
                        return (
                          neighbor && (
                            <button key={e.id} onClick={() => focusNode(neighbor)}>
                              <strong>{neighbor.label}</strong>
                              <small>{e.source === selectedId ? "Outgoing" : "Incoming"} · {e.type.replaceAll("_", " ")}</small>
                            </button>
                          )
                        );
                      })
                    ) : (
                      <p className="upgrade-muted">No visible relationships.</p>
                    )}
                  </div>
                  <button className="primary small" onClick={() => onNavigate?.(links[selected.type] || "dashboard")}>
                    Open {selected.type}
                  </button>
                  <button className="ghost" onClick={() => { setSelectedId(""); setPan({ x: 0, y: 0 }); }}>
                    Clear selection
                  </button>
                </>
              ) : (
                <p className="upgrade-muted">
                  Select any node to see its health, status, and relationships. Use search to focus a specific item.
                </p>
              )}

              {insightBusy && (
                <div className="graph-insight">
                  <h3>AI Graph Insights</h3>
                  <AILoader label="Mapping clusters and risk paths…" compact />
                </div>
              )}
              {insight && !insightBusy && (
                <div className="graph-insight">
                  <h3>AI Graph Insights</h3>
                  <div className="upgrade-result"><RichText text={insight} /></div>
                </div>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
