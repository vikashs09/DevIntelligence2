import { useEffect, useState } from "react";
import icon from "../assets/dev-intelligence-icon.png";

const BRAND_TEXT = "Dev Intelligence";

export default function SplashScreen({ onDone, dark = false }) {
  const [stage, setStage] = useState("icon"); // "icon" | "type" | "exit" | "done"
  const [count, setCount] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setStage("type"), 480);
    const t2 = setTimeout(() => setStage("exit"), 2800);
    const t3 = setTimeout(() => {
      setStage("done");
      onDone?.();
    }, 3050);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onDone]);

  useEffect(() => {
    if (stage !== "type") return;
    if (count >= BRAND_TEXT.length) return;
    const step = setTimeout(() => setCount((c) => c + 1), 88);
    return () => clearTimeout(step);
  }, [stage, count]);

  if (stage === "done") return null;

  const typed = BRAND_TEXT.slice(0, count);

  return (
    <div className={`splash ${dark ? "dark" : "light"} ${stage === "exit" ? "splash-fade-out" : ""}`}>
      <div className={`splash-center ${stage === "type" || stage === "exit" ? "typing" : ""}`}>
        <div className="splash-icon-badge">
          <img src={icon} alt="Dev Intelligence" />
        </div>

        {(stage === "type" || stage === "exit") && (
          <div className="splash-type-wrap" aria-label={BRAND_TEXT}>
            <div className="splash-type-line">
              <span className="splash-fire-text">{typed}</span>
              <span className="splash-caret" aria-hidden="true" />
            </div>
            <span className="splash-sub">ENGINEERING INTELLIGENCE</span>
          </div>
        )}
      </div>

      <div className="splash-line" />
    </div>
  );
}
