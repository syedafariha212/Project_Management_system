import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, LockKeyhole, Mail, UserRound, Building2 } from "lucide-react";
import { apiRequest } from "../api";
import { useAuth } from "../AuthContext";
import type { ApiResponse } from "../types";

export default function AuthPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError(false);
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    try {
      const response = await apiRequest<ApiResponse>(
        `/api/${mode === "login" ? "login" : "signup"}`,
        { method: "POST", body: JSON.stringify(body) }
      );
      const data = response.data as ApiResponse;
      if (!response.ok) {
        setError(true);
        setMessage(data.message);
        return;
      }
      if (mode === "signup") {
        setMode("login");
        setMessage("Account created. Please sign in.");
        return;
      }
      if (data.user && data.token) {
        login(data.user, data.token);
        navigate("/dashboard");
      }
    } catch {
      setError(true);
      setMessage("Cannot reach the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <div className="brand brand-light"><span className="brand-mark">C</span><span>CampusFlow</span></div>
        <div className="auth-visual-copy">
          <p className="eyebrow">College Management Portal</p>
          <h1>Everything you need for a better campus experience.</h1>
          <p>Manage classes, academic progress, college updates and student services from one connected workspace.</p>
        </div>
        <div className="auth-metrics"><div><strong>24/7</strong><span>Secure access</span></div><div><strong>One</strong><span>Campus workspace</span></div></div>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <div className="brand brand-mobile"><span className="brand-mark">C</span><span>CampusFlow</span></div>
          <p className="eyebrow">Welcome to CampusFlow</p>
          <h2>{mode === "login" ? "Sign in to your account" : "Create your student account"}</h2>
          <div className="auth-tabs">
            <button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Sign in</button>
            <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => setMode("signup")}>Create account</button>
          </div>
          <form className="auth-form" onSubmit={submit}>
            {mode === "signup" && (
              <>
                <label htmlFor="name">Full name</label>
                <div className="input-wrap"><UserRound size={18} /><input id="name" name="name" required minLength={2} maxLength={80} placeholder="Enter your full name" /></div>
                <label htmlFor="dept">Department</label>
                <div className="input-wrap"><Building2 size={18} /><input id="dept" name="dept" required maxLength={40} placeholder="e.g. CSE" /></div>
              </>
            )}
            <label htmlFor="email">Email address</label>
            <div className="input-wrap"><Mail size={18} /><input id="email" name="email" type="email" required placeholder="name@college.edu" /></div>
            <label htmlFor="password">Password</label>
            <div className="input-wrap"><LockKeyhole size={18} /><input id="password" name="password" type="password" required minLength={6} maxLength={128} placeholder={mode === "signup" ? "At least 6 characters" : "Enter your password"} /></div>
            <button className="primary-button" type="submit" disabled={loading}>
              <span>{loading ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}</span><ArrowRight size={18} />
            </button>
          </form>
          {message && <p className={`form-message ${error ? "error" : "success"}`}>{message}</p>}
        </div>
      </section>
    </main>
  );
}
