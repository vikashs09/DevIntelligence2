import { useEffect, useState } from "react";
import { Download, RefreshCw, FileText, Activity, AlertTriangle } from "lucide-react";
import { api } from "../services/api";
import { escapePrintHtml, openBrandedPrint } from "../services/printDocument";

export default function Analytics() {
  const [d, setD] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dora, setDora] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [overview, engineering] = await Promise.all([api.get("/analytics/overview"), api.get("/analytics/dora?days=30")]);
      setD(overview.data);
      setDora(engineering.data);
    } catch (e) {
      setError(e.response?.data?.message || "Unable to load analytics.");
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function downloadReport() {
    if (!d) return;
    const report = {
      product: "Dev Intelligence",
      generatedAt: d.generatedAt,
      workspace: d.stats,
      github: d.github,
      health: d.health,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dev-intelligence-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function printReport() {
    if (!d) return;
    const bodyHtml = `
      <div class="grid">${[
        ["Health", `${d.health.score}/100`],
        ["Tasks", d.stats.tasks],
        ["Completed", d.stats.completed],
        ["Overdue", d.health.overdue],
      ].map(([a, b]) => `<div class="card"><b>${escapePrintHtml(a)}</b><h2>${escapePrintHtml(b)}</h2></div>`).join("")}</div>
      <h2 class="section-head">Health Components</h2>
      <div class="grid">${[
        ["Task evidence", d.health.taskScore],
        ["GitHub activity", d.health.githubActivity],
        ["Issue health", d.health.issueScore],
        ["PR health", d.health.prScore],
      ].map(([a, b]) => `<div class="card"><b>${escapePrintHtml(a)}</b><h2>${escapePrintHtml(b)}/100</h2></div>`).join("")}</div>
      <h2 class="section-head">Risk Signals</h2>
      ${d.health.risks.length
        ? d.health.risks.map((r) => `<div class="risk"><b>${escapePrintHtml(String(r.severity || "").toUpperCase())}</b> — ${escapePrintHtml(r.title)}<br><span class="muted">${escapePrintHtml(r.detail)}</span></div>`).join("")
        : "<p>No current risk signals.</p>"}
      <h2 class="section-head">GitHub Summary</h2>
      <p>30-day commits: <b>${escapePrintHtml(d.github.recentCommits30d)}</b> · Open issues: <b>${escapePrintHtml(d.github.openIssues)}/${escapePrintHtml(d.github.totalIssues)}</b> · Open PRs: <b>${escapePrintHtml(d.github.openPullRequests)}/${escapePrintHtml(d.github.totalPullRequests)}</b> · Merged PRs: <b>${escapePrintHtml(d.github.mergedPullRequests)}</b></p>
    `;
    openBrandedPrint({
      title: "Workspace Analytics Report",
      subtitle: `Snapshot from ${new Date(d.generatedAt).toLocaleString()}`,
      bodyHtml,
    });
  }

  return (
    <div className="page">
      <div className="page-title">
        <div><span className="eyebrow">SIGNAL EXPLORER</span><h1>Analytics & Reports</h1><p>Transparent project metrics calculated from your workspace and GitHub evidence.</p></div>
        <div className="page-actions"><button className="ghost" onClick={load} disabled={loading}><RefreshCw size={15}/> Refresh</button><button className="primary small" onClick={downloadReport} disabled={!d}><Download size={15}/> JSON report</button><button className="primary small" onClick={printReport} disabled={!d}><FileText size={15}/> Print / PDF</button></div>
      </div>

      {error && <div className="error-box">{error}</div>}
      {d && <>
        <div className="analytics-grid">
          <Card t="Health score" v={`${d.health.score}/100`} />
          <Card t="Task completion" v={`${d.stats.tasks ? Math.round(d.stats.completed / d.stats.tasks * 100) : 0}%`} />
          <Card t="Active work" v={d.stats.pending} />
          <Card t="Due within 3 days" v={d.stats.dueSoon} />
        </div>

        {dora && <section className="panel formula">
          <div className="panel-head"><div><span className="eyebrow">DORA · LAST {dora.periodDays} DAYS</span><h2>Engineering Delivery Metrics</h2></div><Activity size={19}/></div>
          <div className="analytics-grid">
            <Card t="Deployments / day" v={dora.metrics.deploymentFrequencyPerDay} />
            <Card t="Median lead time" v={dora.metrics.leadTimeMedianHours == null ? "Not enough data" : `${dora.metrics.leadTimeMedianHours}h`} />
            <Card t="Change failure rate" v={dora.metrics.changeFailureRate == null ? "Not enough data" : `${dora.metrics.changeFailureRate}%`} />
            <Card t="Successful deployments" v={dora.metrics.successfulDeployments} />
          </div>
          <p className="muted">Based on received GitHub deployment events and task commit/merge links. MTTR is not reported until failure and recovery deployments can be reliably paired.</p>
        </section>}

        <section className="panel formula">
          <div className="panel-head"><div><span className="eyebrow">HEALTH MODEL</span><h2>Weighted Project Health Score</h2></div><Activity size={19}/></div>
          <p>Task evidence 40% · GitHub activity 25% · Issue health 20% · PR health 15%</p>
          <div className="formula-grid">
            <Bar label="Task evidence" value={d.health.taskScore} weight="40%" />
            <Bar label="GitHub activity" value={d.health.githubActivity} weight="25%" />
            <Bar label="Issue health" value={d.health.issueScore} weight="20%" />
            <Bar label="PR health" value={d.health.prScore} weight="15%" />
          </div>
        </section>

        <section className="panel report-risk-panel">
          <div className="panel-head"><div><span className="eyebrow">RISK SIGNALS</span><h2>What needs attention</h2></div><AlertTriangle size={19}/></div>
          {d.health.risks.map((r, i) => <div className="risk-inline" key={i}><span className={`risk-sev ${r.severity}`}>{r.severity}</span><div><b>{r.title}</b><small>{r.detail}</small></div></div>)}
          {!d.health.risks.length && <div className="empty">No current risk signals.</div>}
        </section>
      </>}
    </div>
  );
}

function Card({ t, v }) {
  return <div className="metric"><div><span>{t}</span><strong>{v}</strong><small>Live workspace value</small></div></div>;
}
function Bar({ label, value, weight }) {
  return <div className="health-component"><div><span>{label}</span><b>{value}/100 <small>weight {weight}</small></b></div><div className="bar"><i style={{ width: `${Math.min(100, value)}%` }} /></div></div>;
}
function escapeHtml(s = "") { return s.replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
