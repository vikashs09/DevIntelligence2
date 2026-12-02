import { useEffect, useState } from "react";
import { Search, Plus, Menu, Bell, Sun, Moon, Cloud } from "lucide-react";

const PAGE_TITLES = {
  dashboard: "Dashboard",
  projects: "Projects",
  tasks: "Task Tracker",
  team: "Team",
  chat: "Messages",
  ai: "AI Assistant",
  notes: "Smart Notes",
  reports: "Reports",
  graph: "Graph Explorer",
  "file-health": "File Health",
  github: "GitHub",
  analytics: "Analytics",
  risks: "Health & Risks",
  notifications: "Notifications",
  settings: "Settings",
  profile: "Profile",
};

export default function Header({ user, page = "dashboard", theme = "light", setDark, onQuick, onMenu, menuOpen, onProfile, onNotifications, onSearch }) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => { setImgFailed(false); }, [user.avatar]);
  return (
    <header className="topbar">
      <button className="mobile-menu icon-btn" onClick={onMenu} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={!!menuOpen}>
        <Menu size={20} />
      </button>

      <div className="header-context">
        <span className="header-page-title">{PAGE_TITLES[page] || "Workspace"}</span>
        {user.team?.name && <span className="header-workspace-pill">{user.team.name}</span>}
      </div>

      <button className="search header-search" onClick={onSearch} aria-label="Search workspace">
        <Search size={16} />
        <span>Search workspace…</span>
      </button>

      <div className="top-actions">
        <div className="theme-pill-switch" role="group" aria-label="Theme switcher">
          <button
            type="button"
            className={theme === "light" ? "active" : ""}
            onClick={() => setDark("light")}
            aria-label="Light theme"
            title="Light theme"
          >
            <Sun size={15} />
          </button>
          <button
            type="button"
            className={theme === "dark" ? "active" : ""}
            onClick={() => setDark("dark")}
            aria-label="Dark theme"
            title="Dark theme"
          >
            <Moon size={15} />
          </button>
          <button
            type="button"
            className={theme === "cloud" ? "active" : ""}
            onClick={() => setDark("cloud")}
            aria-label="Cloud theme"
            title="Cloud theme"
          >
            <Cloud size={15} />
          </button>
        </div>

        <button className="icon-btn notification-button" onClick={onNotifications} aria-label="Notifications" title="Notifications">
          <Bell size={18} />
          {user.unreadNotifications > 0 && <span />}
        </button>

        <button className="primary small desktop-new" onClick={onQuick}>
          <Plus size={16} /> New task
        </button>

        <button className="profile-trigger" onClick={onProfile} aria-label="Open profile" title="Open profile">
          {user.avatar && !imgFailed ? (
            <img src={user.avatar} alt="" referrerPolicy="no-referrer" onError={() => setImgFailed(true)} />
          ) : (
            <span>{user.name?.[0]?.toUpperCase()}</span>
          )}
        </button>
      </div>
    </header>
  );
}
