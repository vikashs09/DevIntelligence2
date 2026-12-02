import { useEffect, useState } from "react";
import {
  LayoutDashboard, FolderKanban, CheckSquare, Users, MessageSquare,
  BrainCircuit, Github, BarChart3, ShieldAlert, Bell, Settings, LogOut, X,
  BookOpen, FileText, Network, FileCode2, MoreHorizontal, UserCircle
} from "lucide-react";
import Logo from "./Logo";

const items = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["projects", "Projects", FolderKanban],
  ["tasks", "Task Tracker", CheckSquare],
  ["team", "Team", Users],
  ["chat", "Chat", MessageSquare],
  ["ai", "AI Assistant", BrainCircuit],
  ["notes", "Smart Notes", BookOpen],
  ["reports", "Reports", FileText],
  ["graph", "Graph Explorer", Network],
  ["file-health", "File Health", FileCode2],
  ["github", "GitHub", Github],
  ["analytics", "Analytics", BarChart3],
  ["risks", "Health & Risks", ShieldAlert],
  ["notifications", "Notifications", Bell],
  ["settings", "Settings", Settings],
];

const BAR_ITEMS = [
  ["dashboard", "Home", LayoutDashboard],
  ["projects", "Projects", FolderKanban],
  ["tasks", "Tasks", CheckSquare],
  ["chat", "Chat", MessageSquare],
  ["graph", "Graph", Network],
];

export default function Sidebar({ page, setPage, user, onLogout, open, onClose }) {
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!open && !moreOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setMoreOpen(false);
        onClose?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, moreOpen, onClose]);

  function go(id) {
    setPage(id);
    setMoreOpen(false);
    onClose?.();
  }

  return (
    <>
      {/* Desktop Sidebar (> 1100px) */}
      <aside className="sidebar" aria-label="Workspace navigation">
        <div className="sidebar-head">
          <button
            type="button"
            className="brand-home-btn"
            onClick={() => go("dashboard")}
            aria-label="Go to Dev Intelligence home"
            title="Go to Dashboard"
          >
            <Logo />
          </button>
        </div>

        <div className="workspace">
          <span>WORKSPACE</span>
          <strong>{user.team?.name || "My Team"}</strong>
          <small>{user.team?.teamId || "—"}</small>
        </div>

        <nav aria-label="Primary sections">
          {items.map(([id, label, Icon]) => (
            <button
              key={id}
              className={`nav ${page === id ? "active" : ""}`}
              aria-current={page === id ? "page" : undefined}
              onClick={() => go(id)}
            >
              <Icon size={18} />
              <span>{label}</span>
              {id === "notifications" && user.unreadNotifications > 0 && (
                <i>{Math.min(user.unreadNotifications, 9)}</i>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button className="user-mini user-link" onClick={() => go("profile")}>
            <div className="avatar">{user.name?.[0]?.toUpperCase()}</div>
            <div>
              <b>{user.name}</b>
              <small>{String(user.role || "").replace("_", " ")}</small>
            </div>
          </button>
          <button className="nav" onClick={onLogout}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Small Device Bottom Bar (<= 1100px) */}
      {moreOpen && (
        <div className="mobile-more-backdrop" onClick={() => setMoreOpen(false)} aria-hidden="true" />
      )}

      {moreOpen && (
        <div className="mobile-more-sheet" role="dialog" aria-label="All workspace sections">
          <div className="mobile-more-head">
            <div>
              <strong>{user.team?.name || "Workspace"}</strong>
              <small>{user.name} · {String(user.role || "").replace("_", " ")}</small>
            </div>
            <button type="button" className="icon-btn" onClick={() => setMoreOpen(false)} aria-label="Close navigation menu">
              <X size={18} />
            </button>
          </div>
          <div className="mobile-more-grid">
            {items.map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                className={`mobile-more-item ${page === id ? "active" : ""}`}
                onClick={() => go(id)}
              >
                <Icon size={17} />
                <span>{label}</span>
              </button>
            ))}
            <button
              type="button"
              className={`mobile-more-item ${page === "profile" ? "active" : ""}`}
              onClick={() => go("profile")}
            >
              <UserCircle size={17} />
              <span>Profile</span>
            </button>
            <button type="button" className="mobile-more-item danger" onClick={onLogout}>
              <LogOut size={17} />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}

      <nav className="mobile-bottom-bar" aria-label="Mobile navigation bar">
        {BAR_ITEMS.map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            className={`mobile-bar-btn ${page === id ? "active" : ""}`}
            aria-current={page === id ? "page" : undefined}
            onClick={() => go(id)}
          >
            <Icon size={19} />
            <span>{label}</span>
          </button>
        ))}
        <button
          type="button"
          className={`mobile-bar-btn ${moreOpen ? "active" : ""}`}
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((v) => !v)}
        >
          <MoreHorizontal size={19} />
          <span>More</span>
        </button>
      </nav>
    </>
  );
}
