import { useEffect, useRef, useState } from "react";
import {
  Github, Shield, Save, ExternalLink, UserCircle, GitPullRequest,
  Activity, Link2, MapPin, Building2, Upload, Trash2
} from "lucide-react";
import { api, clearSession } from "../services/api";

function resizeAvatar(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Unable to read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported or corrupted image file."));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export default function Profile({ user, onUser }) {
  const [name, setName] = useState(user.name || "");
  const [avatar, setAvatar] = useState(user.avatar || "");
  const [title, setTitle] = useState(user.title || "");
  const [location, setLocation] = useState(user.location || "");
  const [bio, setBio] = useState(user.bio || "");
  const [skillsText, setSkillsText] = useState(Array.isArray(user.skills) ? user.skills.join(", ") : "");
  const [github, setGithub] = useState(null);
  const [stats, setStats] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef(null);

  async function load() {
    try {
      const s = await api.get("/github/status");
      setGithub(s.data);
      if (s.data.connected) {
        const r = await api.get("/github/repositories");
        const repos = r.data.repositories || [];
        setStats({
          repos: repos.length,
          private: repos.filter((x) => x.private).length,
          forks: repos.filter((x) => x.fork).length,
          stars: repos.reduce((a, x) => a + (x.stargazers_count || 0), 0),
        });
      }
    } catch {
      setGithub(null);
    }
  }

  useEffect(() => { load(); }, []);

  async function connectGitHub() {
    setError("");
    try {
      const r = await api.get("/auth/github/connect-url");
      if (!r.data?.url) throw new Error("GitHub authorization URL was not returned.");
      window.location.href = r.data.url;
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to start GitHub connection.");
    }
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    setMessage("");
    if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) {
      setError("Please choose a PNG, JPG, WebP, or GIF image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5 MB.");
      return;
    }
    try {
      const dataUrl = await resizeAvatar(file);
      setImgFailed(false);
      setAvatar(dataUrl);
      setMessage("Photo ready. Click Save profile to apply.");
    } catch (err) {
      setError(err.message || "Could not process image.");
    }
  }

  async function save(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    const skills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    try {
      const r = await api.patch("/auth/profile", {
        name,
        avatar,
        title,
        location,
        bio,
        skills,
      });
      onUser(r.data.user);
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteAccount(e) {
    e.preventDefault();
    if (deleting || deleteText.trim().toUpperCase() !== "DELETE") return;
    setDeleting(true);
    setError("");
    try {
      await api.delete("/auth/account");
      clearSession();
      window.dispatchEvent(new Event("devintel:session-expired"));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete account.");
      setDeleting(false);
    }
  }

  const account = github?.account;
  const parsedSkills = skillsText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);

  return (
    <div className="page cinematic-page">
      <div className="profile-cinematic-hero glass-panel">
        <div className="profile-ring">
          {(avatar || account?.avatar) && !imgFailed ? (
            <img src={avatar || account.avatar} alt="" referrerPolicy="no-referrer" onError={() => setImgFailed(true)} />
          ) : (
            <UserCircle size={54} />
          )}
        </div>
        <div className="profile-identity">
          <span className="eyebrow">DEVELOPER IDENTITY</span>
          <h1>{name || "Your Profile"}</h1>
          <p>{title ? `${title} · ` : ""}{user.email}</p>
          {bio && <p className="muted" style={{ marginTop: 4, maxWidth: "60ch" }}>{bio}</p>}
          <div className="profile-badges">
            <span>{String(user.role || "developer").replaceAll("_", " ")}</span>
            <span>{user.verified ? "Verified" : "Verification pending"}</span>
            {user.team?.name && <span>{user.team.name}</span>}
            {location && <span><MapPin size={12} /> {location}</span>}
          </div>
          {parsedSkills.length > 0 && (
            <div className="profile-skills">
              {parsedSkills.map((s) => <span key={s}>{s}</span>)}
            </div>
          )}
          {account && (
            <div className="github-mini">
              <Github size={15} /><b>@{account.login}</b>
              {account.location && <><MapPin size={12} />{account.location}</>}
              {account.company && <><Building2 size={12} />{account.company}</>}
            </div>
          )}
        </div>
        <div className="profile-actions">
          {github?.connected ? (
            <a className="ghost-btn" href={account?.profileUrl} target="_blank" rel="noreferrer">
              <ExternalLink size={14} /> GitHub profile
            </a>
          ) : (
            <button className="primary small" onClick={connectGitHub}>
              <Github size={16} /> Connect GitHub
            </button>
          )}
        </div>
      </div>

      {error && <div className="error-box" role="alert">{error}</div>}
      {message && <div className="success-box" role="status">{message}</div>}

      {github?.connected && stats && (
        <div className="profile-stat-grid">
          <Stat icon={Github} value={stats.repos} label="Accessible repos" />
          <Stat icon={Shield} value={stats.private} label="Private repos" />
          <Stat icon={GitPullRequest} value={stats.forks} label="Forks" />
          <Stat icon={Activity} value={stats.stars} label="Total stars" />
        </div>
      )}

      <div className="profile-grid">
        <section className="glass-panel">
          <div className="setting-head">
            <div className="setting-icon"><UserCircle size={18} /></div>
            <div><b>Profile details</b><small>Your public identity inside Dev Intelligence.</small></div>
          </div>

          <form className="profile-form" onSubmit={save}>
            <div className="profile-avatar-upload">
              <div className="profile-avatar-preview">
                {avatar && !imgFailed ? (
                  <img src={avatar} alt="" referrerPolicy="no-referrer" onError={() => setImgFailed(true)} />
                ) : (
                  <UserCircle size={28} />
                )}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, flex: 1 }}>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleImageUpload}
                  style={{ display: "none" }}
                />
                <button type="button" className="ghost small" onClick={() => fileRef.current?.click()}>
                  <Upload size={14} /> Upload photo
                </button>
                {avatar && (
                  <button type="button" className="ghost small" onClick={() => setAvatar("")}>
                    <Trash2 size={14} /> Remove
                  </button>
                )}
              </div>
            </div>

            <label>
              Display name
              <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
            </label>
            <label>
              Role / Headline
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="e.g. Full-Stack Engineer" />
            </label>
            <label>
              Location
              <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={80} placeholder="e.g. Bengaluru, IN" />
            </label>
            <label>
              Short bio
              <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} placeholder="What you focus on in this workspace…" />
            </label>
            <label>
              Skills (comma-separated)
              <input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} maxLength={200} placeholder="React, Node.js, MongoDB, GraphQL" />
            </label>
            <label>
              Or Avatar URL
              <input value={avatar.startsWith("data:") ? "" : avatar} onChange={(e) => setAvatar(e.target.value)} placeholder="https://..." />
            </label>
            <button className="primary small" disabled={saving}>
              <Save size={15} /> {saving ? "Saving…" : "Save profile"}
            </button>
          </form>
        </section>

        <div className="profile-side-stack">
          <section className="glass-panel">
            <div className="setting-head">
              <div className="setting-icon"><Shield size={18} /></div>
              <div><b>Account & workspace</b><small>Identity, team and verification state.</small></div>
            </div>
            <div className="data-list profile-data">
              <p><span>Email</span><b>{user.email}</b></p>
              <p><span>Team</span><b>{user.team?.name || "Personal workspace"}</b></p>
              <p><span>Team ID</span><b>{user.team?.teamId || "Personal"}</b></p>
              <p><span>Role</span><b>{user.role}</b></p>
            </div>
          </section>

          <section className="glass-panel github-profile-card">
            <div className="setting-head">
              <div className="setting-icon"><Github size={18} /></div>
              <div><b>GitHub connection</b><small>Used for live repository intelligence.</small></div>
            </div>
            {github?.connected ? (
              <div className="connected-account">
                {account?.avatar && <img src={account.avatar} alt="" referrerPolicy="no-referrer" />}
                <div><strong>{account.name || account.login}</strong><small>@{account.login}</small></div>
                <span className="connection ok">Connected</span>
              </div>
            ) : (
              <div className="connect-empty">
                <p className="muted">Your account can use Google/email login and connect GitHub separately.</p>
                <button className="ghost-btn" onClick={connectGitHub}><Link2 size={14} /> Connect GitHub</button>
              </div>
            )}
          </section>

          <section className="glass-panel profile-danger-card">
            <div className="setting-head">
              <div className="setting-icon" style={{ color: "var(--status-danger)" }}><Trash2 size={18} /></div>
              <div><b>Delete account</b><small>Permanently remove your account from storage.</small></div>
            </div>
            <p className="muted" style={{ margin: 0 }}>
              Deleting your account removes your profile, notifications, and stored credentials completely so you can re-register fresh anytime.
            </p>
            <button
              type="button"
              className="ghost small"
              style={{ color: "var(--status-danger)", borderColor: "color-mix(in srgb, var(--status-danger) 35%, transparent)", width: "fit-content" }}
              onClick={() => { setDeleteConfirmOpen(true); setDeleteText(""); }}
            >
              <Trash2 size={14} /> Delete my account
            </button>
          </section>
        </div>
      </div>

      {deleteConfirmOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setDeleteConfirmOpen(false); }}>
          <form className="modal" onSubmit={deleteAccount} role="dialog" aria-modal="true" aria-label="Confirm permanent account deletion">
            <span className="eyebrow" style={{ color: "var(--status-danger)" }}>PERMANENT ACTION</span>
            <h2>Delete your account?</h2>
            <p className="muted">
              This will permanently erase your account from the database. Type <strong>DELETE</strong> below to confirm.
            </p>
            <label style={{ display: "grid", gap: 6, margin: "12px 0" }}>
              Confirmation
              <input
                autoFocus
                value={deleteText}
                onChange={(e) => setDeleteText(e.target.value)}
                placeholder="Type DELETE"
                required
              />
            </label>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 14 }}>
              <button type="button" className="ghost small" onClick={() => setDeleteConfirmOpen(false)} disabled={deleting}>
                Cancel
              </button>
              <button
                type="submit"
                className="primary small"
                style={{ background: "var(--status-danger)" }}
                disabled={deleting || deleteText.trim().toUpperCase() !== "DELETE"}
              >
                {deleting ? "Deleting…" : "Permanently delete"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function Stat({ icon: Icon, value, label }) {
  return (
    <div className="metric-card glass-panel">
      <Icon size={16} />
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}
