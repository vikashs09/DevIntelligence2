import { Sparkles } from "lucide-react";

export default function AILoader({
  label = "Analyzing workspace intelligence…",
  sublabel = "Correlating live signals and engineering evidence",
  compact = false,
}) {
  return (
    <div className={`ai-loader-card ${compact ? "compact" : ""}`} role="status" aria-live="polite">
      <div className="ai-loader-head">
        <div className="ai-loader-orb" aria-hidden="true">
          <span className="ai-loader-ring" />
          <Sparkles size={compact ? 14 : 17} />
        </div>
        <div className="ai-loader-copy">
          <strong>{label}</strong>
          {!compact && <small>{sublabel}</small>}
        </div>
      </div>
      <div className="ai-loader-bars" aria-hidden="true">
        <span style={{ width: "92%" }} />
        <span style={{ width: "76%" }} />
        {!compact && <span style={{ width: "58%" }} />}
      </div>
    </div>
  );
}
