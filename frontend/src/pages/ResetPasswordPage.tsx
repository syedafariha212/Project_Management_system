import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Orbit, Sparkles } from "lucide-react";
import { apiRequest } from "../api";
import type { ApiResponse } from "../types";

export default function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const token = new URLSearchParams(location.search).get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(token ? "" : "This password reset link is invalid or incomplete.");
  const [error, setError] = useState(!token);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError(false);
    if (!token) {
      setError(true);
      setMessage("This password reset link is invalid or incomplete.");
      return;
    }
    if (password !== confirmation) {
      setError(true);
      setMessage("Your passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError(true);
      setMessage("Choose a password with at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      const response = await apiRequest<ApiResponse>("/api/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      const data = response.data as ApiResponse;
      if (!response.ok) {
        setError(true);
        setMessage(data.message);
        return;
      }
      setMessage(data.message);
      window.setTimeout(() => navigate("/login", { replace: true }), 1400);
    } catch {
      setError(true);
      setMessage("Cannot reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page auth-reset-page">
      <section className="auth-visual" aria-label="About VYORA">
        <Link className="auth-brand" to="/login" aria-label="VYORA home">
          <span className="auth-brand-mark"><Orbit size={20} /></span>
          <span>VYORA</span>
        </Link>
        <div className="auth-visual-center">
          <div className="auth-orbit-art" aria-hidden="true">
            <span className="auth-orbit-ring auth-ring-one" />
            <span className="auth-orbit-ring auth-ring-two" />
            <span className="auth-orbit-core"><Sparkles size={27} /></span>
            <span className="auth-orbit-point auth-point-one" />
            <span className="auth-orbit-point auth-point-two" />
            <span className="auth-orbit-point auth-point-three" />
          </div>
          <p className="auth-eyebrow">A fresh start</p>
          <h1>Your next idea is waiting.</h1>
          <p className="auth-visual-description">Choose a new password and return to your personal discovery space.</p>
        </div>
        <div className="auth-visual-footer"><span className="auth-footer-note">Keep exploring at your own pace.</span></div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <Link className="auth-brand auth-brand-mobile" to="/login" aria-label="VYORA home">
            <span className="auth-brand-mark"><Orbit size={20} /></span>
            <span>VYORA</span>
          </Link>
          <p className="auth-eyebrow">ACCOUNT RECOVERY</p>
          <h2>Choose a new password</h2>
          <p className="auth-subheading">Use at least 8 characters. Your reset link can only be used once.</p>
          <form className="auth-form" onSubmit={submit}>
            <label className="auth-field">
              <span>New password</span>
              <span className="auth-input-wrap">
                <LockKeyhole size={17} />
                <input autoComplete="new-password" name="password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={128} placeholder="At least 8 characters" />
                <button className="auth-password-toggle" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
            </label>
            <label className="auth-field">
              <span>Confirm new password</span>
              <span className="auth-input-wrap">
                <LockKeyhole size={17} />
                <input autoComplete="new-password" name="confirmation" type={showConfirmation ? "text" : "password"} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required minLength={8} maxLength={128} placeholder="Enter your password again" />
                <button className="auth-password-toggle" type="button" aria-label={showConfirmation ? "Hide confirmation password" : "Show confirmation password"} onClick={() => setShowConfirmation(!showConfirmation)}>{showConfirmation ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
            </label>
            <button className="auth-submit" type="submit" disabled={loading || !token}>
              <span>{loading ? "Updating password…" : "Update password"}</span>
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>
          {message && <p className={`auth-message ${error ? "error" : "success"}`} role={error ? "alert" : "status"}>{message}</p>}
          <Link className="auth-back-link auth-back-anchor" to="/login">Return to sign in</Link>
        </div>
      </section>
    </main>
  );
}
