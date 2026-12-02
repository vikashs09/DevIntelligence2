import { useEffect, useState } from "react";
import {
  ArrowRight, Mail, LockKeyhole, Users, ShieldCheck, Chrome, Github, RefreshCw, Eye, EyeOff, Sun, Moon, Cloud, UserRound
} from "lucide-react";
import { api, setSession, API_URL } from "../services/api";
import Logo from "../components/Logo";

export default function AuthPage({ onLogin, dark = false, theme = dark ? "dark" : "light", setDark }) {

  const [mode, setMode] = useState(() => new URLSearchParams(window.location.search).get("signup") === "1" ? "signup" : "login");
  const [signupMode, setSignupMode] = useState("create");
  const [otp, setOtp] = useState(false);
  const [forgot, setForgot] = useState("none"); // "none" | "request" | "reset"
  const [flipState, setFlipState] = useState(""); // "" | "flip-forward" | "flip-back"
  const [resetEmail, setResetEmail] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [email, setEmail] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", teamId: "" });
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const authError = params.get("auth_error");
    if (authError) setError(authError);
  }, []);

  const update = (e) => setForm((v) => ({ ...v, [e.target.name]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(""); setNotice("");

    try {
      if (mode === "login") {
        const r = await api.post("/auth/login", form);
        setSession(r.data);
        onLogin(r.data.user);
      } else {
        const r = await api.post("/auth/signup", { ...form, mode: signupMode });
        setEmail(r.data.email);
        setOtp(true);
      }
    } catch (err) {
      const response = err.response?.data;
      if (response?.needsVerification && response?.email) {
        setEmail(response.email);
        setOtp(true);
        setNotice("Your account needs verification. Request a new code below.");
      }
      setError(response?.message || "Unable to complete authentication. Check your connection.");
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    if (!email || resending) return;
    setResending(true); setError(""); setNotice("");
    try {
      const response = await api.post("/auth/resend-otp", { email });
      setNotice(response.data.message || "A new verification code has been sent.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not resend code. Check email configuration.");
    } finally { setResending(false); }
  }

  async function verify(e) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");

    try {
      const r = await api.post("/auth/verify-otp", { email, otp: code });
      setSession(r.data);
      onLogin(r.data.user);
    } catch (err) {
      setError(err.response?.data?.message || "Invalid code.");
    } finally {
      setLoading(false);
    }
  }

  async function requestPasswordReset(e) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const r = await api.post("/auth/forgot-password", { email: resetEmail });
      setNotice(r.data.message || "Reset code sent to your email.");
      setForgot("reset");
      setCode("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to send reset code.");
    } finally {
      setLoading(false);
    }
  }

  async function submitPasswordReset(e) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const r = await api.post("/auth/reset-password", {
        email: resetEmail,
        otp: code,
        password: resetPassword,
      });
      setForgot("none");
      setMode("login");
      setForm((v) => ({ ...v, email: resetEmail, password: "" }));
      setCode("");
      setResetPassword("");
      setNotice(r.data.message || "Password updated. You can now sign in.");
    } catch (err) {
      setError(err.response?.data?.message || "Invalid or expired reset code.");
    } finally {
      setLoading(false);
    }
  }

  const isDark = theme === "dark";

  function switchAuthMode(nextMode) {
    if (flipState) return;
    setFlipState(nextMode === "signup" ? "flip-forward" : "flip-back");
    setTimeout(() => {
      setMode(nextMode);
      setShowPassword(false);
      setCode("");
      setError("");
      setOtp(false);
      setForgot("none");
      setNotice("");
    }, 240);
    setTimeout(() => setFlipState(""), 520);
  }

  return (
    <div className={`auth-shell ${theme}`}>
      <div className="auth-orb orb-a" aria-hidden="true" />
      <div className="auth-orb orb-b" aria-hidden="true" />
      <div className="auth-ring ring-a" aria-hidden="true" />
      <div className="auth-ring ring-b" aria-hidden="true" />
      <div className="auth-theme-switch">
        <div className="theme-pill-switch" role="group" aria-label="Theme switcher">
          <button type="button" className={theme === "light" ? "active" : ""} onClick={() => setDark?.("light")} aria-label="Light theme" title="Light theme">
            <Sun size={15} />
          </button>
          <button type="button" className={theme === "dark" ? "active" : ""} onClick={() => setDark?.("dark")} aria-label="Dark theme" title="Dark theme">
            <Moon size={15} />
          </button>
          <button type="button" className={theme === "cloud" ? "active" : ""} onClick={() => setDark?.("cloud")} aria-label="Cloud theme" title="Cloud theme">
            <Cloud size={15} />
          </button>
        </div>
      </div>

      <div className="auth-intro">
        <Logo />
        <span className="eyebrow">YOUR ENGINEERING WORKSPACE</span>
        <h2>From Ideas To Impact.</h2>
        <p>Plan Work, Connect Your Team, And Uncover Live Engineering Insights In One Intelligent Workspace.</p>
        <div className="auth-features-row">
          <div className="auth-feature"><Users size={18} /> Collaborate In Real Time</div>
          <div className="auth-feature"><ShieldCheck size={18} /> Private Team Access</div>
        </div>
      </div>
      <div className={`auth-card-perspective ${flipState}`}>
      <div className="auth-card">
        <div className="auth-brand">
          <Logo />
        </div>

        {forgot !== "none" ? (
          <>
            <div className="auth-heading">
              <span className="eyebrow">ACCOUNT RECOVERY</span>
              <h1>{forgot === "request" ? "Forgot password" : "Reset password"}</h1>
              <p className="muted">
                {forgot === "request"
                  ? "Enter your account email to receive a 6-digit reset code."
                  : `Enter the 6-digit code sent to ${resetEmail} and choose a new password.`}
              </p>
            </div>

            {error && <div className="error-box" role="alert">{error}</div>}
            {notice && <div className="auth-notice" role="status">{notice}</div>}

            {forgot === "request" ? (
              <form onSubmit={requestPasswordReset}>
                <label>
                  <Mail size={15} />
                  Email
                  <input
                    autoComplete="email"
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@company.com"
                    required
                  />
                </label>
                <button className="primary full" disabled={loading}>
                  {loading ? "Sending code…" : "Send reset code"}
                  <ArrowRight size={17} />
                </button>
              </form>
            ) : (
              <form onSubmit={submitPasswordReset}>
                <label>
                  6-digit reset code
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                    maxLength={6}
                    minLength={6}
                    inputMode="numeric"
                    placeholder="000000"
                    required
                  />
                </label>
                <label>
                  <LockKeyhole size={15} />
                  New password
                  <span className="auth-password-row">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={resetPassword}
                      onChange={(e) => setResetPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      minLength={8}
                      required
                    />
                    <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </span>
                </label>
                <button className="primary full" disabled={loading}>
                  {loading ? "Updating…" : "Update password"}
                  <ArrowRight size={17} />
                </button>
              </form>
            )}

            <div className="auth-verify-actions">
              <button
                type="button"
                className="link-btn auth-back"
                onClick={() => {
                  setForgot("none");
                  setError("");
                  setNotice("");
                  setCode("");
                }}
              >
                Back to Sign in
              </button>
            </div>
          </>
        ) : otp ? (
          <>
            <div className="auth-icon"><ShieldCheck /></div>
            <div className="auth-heading">
              <span className="eyebrow">EMAIL VERIFICATION</span>
              <h1>Verify your email</h1>
              <p className="muted">We sent a 6-digit code to <strong>{email}</strong>.</p>
            </div>

            {error && <div className="error-box" role="alert">{error}</div>}
            {notice && <div className="auth-notice" role="status">{notice}</div>}

            <form onSubmit={verify}>
              <label>
                Verification code
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  maxLength={6}
                  minLength={6}
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  placeholder="000000"
                  required
                />
              </label>
              <button className="primary full" disabled={loading}>
                {loading ? "Verifying…" : "Verify & continue"} <ArrowRight size={17} />
              </button>
            </form>

            <div className="auth-verify-actions">
              <button type="button" className="link-btn" onClick={resendOtp} disabled={resending}><RefreshCw size={14}/> {resending ? "Resending…" : "Resend code"}</button>
              <button type="button" className="link-btn auth-back" onClick={() => {setOtp(false);setError("");setNotice("");setCode("");}}>Use a different email</button>
            </div>
          </>
        ) : (
          <>
            <div className="auth-heading">
              <span className="eyebrow">PRIVATE TEAM WORKSPACE</span>
              <h1>{mode === "login" ? "Welcome back" : "Build together, intelligently."}</h1>
              <p className="muted">
                {mode === "login"
                  ? "Sign in to your team command center."
                  : "Create a workspace or join your team."}
              </p>
            </div>

            {error && <div className="error-box" role="alert">{error}</div>}
            {notice && <div className="auth-notice" role="status">{notice}</div>}

            <form onSubmit={submit}>
              {mode === "signup" && (
                <>
                  <div className="auth-pro-group">
                    <label htmlFor="auth-name" className="auth-pro-label">Full name</label>
                    <div className="auth-pro-field">
                      <UserRound size={16} className="auth-field-icon" />
                      <input id="auth-name" autoComplete="name" name="name" value={form.name} onChange={update} placeholder="Enter your full name" required />
                    </div>
                  </div>

                  <div className="auth-segment-label">Choose your workspace</div>
                  <div className="segmented" role="group" aria-label="Team signup mode">
                    <button type="button" className={signupMode === "create" ? "active" : ""} onClick={() => setSignupMode("create")}>Create team</button>
                    <button type="button" className={signupMode === "join" ? "active" : ""} onClick={() => setSignupMode("join")}>Join team</button>
                  </div>
                </>
              )}

              <div className="auth-pro-group">
                <label htmlFor="auth-email" className="auth-pro-label">Email address</label>
                <div className="auth-pro-field">
                  <Mail size={16} className="auth-field-icon" />
                  <input id="auth-email" autoComplete="email" name="email" type="email" value={form.email} onChange={update} placeholder="you@company.com" required />
                </div>
              </div>

              {(mode === "login" || signupMode === "join") && (
                <div className="auth-pro-group">
                  <label htmlFor="auth-team" className="auth-pro-label">Team ID</label>
                  <div className="auth-pro-field">
                    <Users size={16} className="auth-field-icon" />
                    <input id="auth-team" name="teamId" value={form.teamId} onChange={update} placeholder="TEAM-XXXXXXXX" required />
                  </div>
                </div>
              )}

              <div className="auth-pro-group">
                <div className="auth-pro-label-row">
                  <label htmlFor="auth-password" className="auth-pro-label">Password</label>
                  {mode === "login" && (
                    <button
                      type="button"
                      className="link-btn"
                      style={{ fontSize: 12 }}
                      onClick={() => {
                        setResetEmail(form.email || "");
                        setForgot("request");
                        setError("");
                        setNotice("");
                      }}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="auth-pro-field">
                  <LockKeyhole size={16} className="auth-field-icon" />
                  <input id="auth-password" name="password" type={showPassword ? "text" : "password"} value={form.password} onChange={update} placeholder="Minimum 8 characters" minLength={8} required autoComplete={mode === "login" ? "current-password" : "new-password"} />
                  <button type="button" className="auth-eye-btn" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button className="primary full" disabled={loading}>
                {loading ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
                <ArrowRight size={17} />
              </button>
            </form>

            <div className="or"><span />or<span /></div>

            <div className="oauth-grid">
              <a className="oauth-btn" href={`${API_URL}/auth/github`}>
                <Github size={17} /> Continue with GitHub
              </a>
              <a className="oauth-btn" href={`${API_URL}/auth/google`}>
                <Chrome size={17} /> Continue with Google
              </a>
            </div>

            <p className="switch">
              {mode === "login" ? "New here?" : "Already have an account?"}{" "}
              <button
                type="button"
                className="link-btn"
                onClick={() => switchAuthMode(mode === "login" ? "signup" : "login")}
              >
                {mode === "login" ? "Create account" : "Sign in"}
              </button>
            </p>
          </>
        )}
      </div>
      </div>
    </div>
  );
}
