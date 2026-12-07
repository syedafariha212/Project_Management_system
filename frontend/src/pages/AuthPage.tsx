import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  Orbit,
  Sparkles,
  UserRound,
} from "lucide-react";
import { apiRequest } from "../api";
import { useAuth } from "../AuthContext";
import type { ApiResponse } from "../types";

type AuthMode = "login" | "signup";

export default function AuthPage({ initialMode = "login" }: { initialMode?: AuthMode }) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [forgotPassword, setForgotPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const location = useLocation();
  const navigationNotice = (location.state as { authNotice?: unknown } | null)?.authNotice;
  const [message, setMessage] = useState(typeof navigationNotice === "string" ? navigationNotice : "");
  const [error, setError] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const { login } = useAuth();

  function clearMessage() {
    setMessage("");
    setError(false);
    setFieldErrors({});
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearMessage();
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(form.entries());

    const validationErrors: Record<string, string> = {};
    const email = String(values.email ?? "").trim();
    if (!email) validationErrors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) validationErrors.email = "Enter a valid email address.";

    if (forgotPassword) {
      if (Object.keys(validationErrors).length) {
        setFieldErrors(validationErrors);
        return;
      }
      setLoading(true);
      try {
        const response = await apiRequest<ApiResponse>("/api/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email: values.email }),
        });
        const data = response.data as ApiResponse;
        if (!response.ok) {
          setError(true);
          setMessage(data.message);
          return;
        }
        setMessage(data.message);
      } catch {
        setError(true);
        setMessage("Cannot reach the server. Please try again.");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === "signup") {
      const firstName = String(values.firstName ?? "").trim();
      const lastName = String(values.lastName ?? "").trim();
      const dateOfBirth = String(values.dateOfBirth ?? "");
      const passwordValue = String(values.password ?? "");
      if (!firstName || firstName.length > 50) validationErrors.firstName = "Enter a first name up to 50 characters.";
      if (!lastName || lastName.length > 50) validationErrors.lastName = "Enter a last name up to 50 characters.";
      if (`${firstName} ${lastName}`.length > 80) validationErrors.lastName = "First and last names together must be 80 characters or fewer.";
      if (!dateOfBirth || Number.isNaN(Date.parse(dateOfBirth)) || new Date(`${dateOfBirth}T00:00:00`) > new Date()) {
        validationErrors.dateOfBirth = "Enter a valid date of birth that is not in the future.";
      }
      if (passwordValue.length < 8 || passwordValue.length > 128) validationErrors.password = "Use a password between 8 and 128 characters.";
      if (values.password !== values.confirmPassword) validationErrors.confirmPassword = "Your passwords do not match.";
      delete values.confirmPassword;
    } else if (String(values.password ?? "").length < 6 || String(values.password ?? "").length > 128) {
      validationErrors.password = "Enter a password between 6 and 128 characters.";
    }

    if (Object.keys(validationErrors).length) {
      setFieldErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      const response = await apiRequest<ApiResponse>(
        `/api/${mode === "login" ? "login" : "signup"}`,
        { method: "POST", body: JSON.stringify(values) },
      );
      const data = response.data as ApiResponse;
      if (!response.ok) {
        setError(true);
        const backendField = authErrorField(data.message, mode);
        if (backendField) setFieldErrors({ [backendField]: data.message });
        else setMessage(data.message);
        return;
      }
      if (mode === "signup") {
        const notice = "Your account is ready. Sign in to begin exploring.";
        setMode("login");
        setPassword("");
        setMessage(notice);
        navigate("/login", { replace: true, state: { authNotice: notice } });
        return;
      }
      if (data.user && data.token) {
        login(data.user, data.token);
        navigate(data.user.interestsOnboarded === false ? "/onboarding" : "/dashboard", {
          state: { notice: "You’re signed in. Welcome back to VYORA." },
        });
      }
    } catch {
      setError(true);
      setMessage("Cannot reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setForgotPassword(false);
    setPassword("");
    clearMessage();
    const nextPath = nextMode === "signup" ? "/signup" : "/login";
    if (location.pathname !== nextPath) navigate(nextPath);
  }

  return (
    <main className="auth-page">
      <section className="auth-visual" aria-label="About VYORA">
      <a className="auth-brand" href="/login" aria-label="VYORA home">
          <span className="auth-brand-mark"><Orbit size={20} /></span>
        <span>VYORA</span>
        </a>
        <div className="auth-visual-center">
          <div className="auth-orbit-art" aria-hidden="true">
            <span className="auth-orbit-ring auth-ring-one" />
            <span className="auth-orbit-ring auth-ring-two" />
            <span className="auth-orbit-core"><Sparkles size={27} /></span>
            <span className="auth-orbit-point auth-point-one" />
            <span className="auth-orbit-point auth-point-two" />
            <span className="auth-orbit-point auth-point-three" />
          </div>
          <p className="auth-eyebrow">A home for curious minds</p>
          <h1>Follow your curiosity. Find your next idea.</h1>
          <p className="auth-visual-description">
            Discover new perspectives, collect the ideas that stay with you,
            and turn a spark into something worth sharing.
          </p>
        </div>
        <div className="auth-visual-footer">
          <span><Check size={14} /> Follow a thought</span>
          <span><Check size={14} /> Find a new point of view</span>
          <span className="auth-footer-note">Your next idea is closer than you think.</span>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <a className="auth-brand auth-brand-mobile" href="/login" aria-label="VYORA home">
            <span className="auth-brand-mark"><Orbit size={20} /></span>
            <span>VYORA</span>
          </a>
          <p className="auth-eyebrow">{forgotPassword ? "ACCOUNT RECOVERY" : "WELCOME TO VYORA"}</p>
          <h2>{forgotPassword ? "Reset your password" : mode === "login" ? "Sign in to your account" : "Create your account"}</h2>
          <p className="auth-subheading">
            {forgotPassword
              ? "We’ll send a secure reset link if email delivery is configured."
              : mode === "login"
                ? "Pick up where your curiosity left off."
                : "A little space for everything you want to explore."}
          </p>

          {!forgotPassword && (
            <div className="auth-tabs" role="tablist" aria-label="Authentication">
              <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "active" : ""} onClick={() => changeMode("login")}>Sign in</button>
              <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "active" : ""} onClick={() => changeMode("signup")}>Create account</button>
            </div>
          )}

          <form className="auth-form" noValidate onSubmit={submit}>
            {mode === "signup" && !forgotPassword && (
              <>
                <div className="auth-name-row">
                  <label className="auth-field">
                    <span>First name</span>
                    <span className="auth-input-wrap"><UserRound size={17} /><input aria-invalid={!!fieldErrors.firstName} aria-describedby={fieldErrors.firstName ? "first-name-error" : undefined} autoComplete="given-name" name="firstName" required minLength={1} maxLength={50} placeholder="First name" /></span>
                    {fieldErrors.firstName && <small className="auth-field-error" id="first-name-error" role="alert">{fieldErrors.firstName}</small>}
                  </label>
                  <label className="auth-field">
                    <span>Last name</span>
                    <span className="auth-input-wrap"><UserRound size={17} /><input aria-invalid={!!fieldErrors.lastName} aria-describedby={fieldErrors.lastName ? "last-name-error" : undefined} autoComplete="family-name" name="lastName" required minLength={1} maxLength={50} placeholder="Last name" /></span>
                    {fieldErrors.lastName && <small className="auth-field-error" id="last-name-error" role="alert">{fieldErrors.lastName}</small>}
                  </label>
                </div>
                <label className="auth-field">
                  <span>Date of birth</span>
                  <span className="auth-input-wrap"><KeyRound size={17} /><input aria-label="Date of birth" aria-invalid={!!fieldErrors.dateOfBirth} aria-describedby={fieldErrors.dateOfBirth ? "birth-date-error" : undefined} autoComplete="bday" name="dateOfBirth" type="date" required max={new Date().toISOString().slice(0, 10)} /></span>
                  {fieldErrors.dateOfBirth && <small className="auth-field-error" id="birth-date-error" role="alert">{fieldErrors.dateOfBirth}</small>}
                </label>
              </>
            )}

            <label className="auth-field">
              <span>Email address</span>
              <span className="auth-input-wrap"><Mail size={17} /><input aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? "email-error" : undefined} autoComplete="email" name="email" type="email" required placeholder="you@example.com" /></span>
              {fieldErrors.email && <small className="auth-field-error" id="email-error" role="alert">{fieldErrors.email}</small>}
            </label>
            {!forgotPassword && (
              <>
                <label className="auth-field">
                  <span>Password</span>
                  <span className="auth-input-wrap">
                    <LockKeyhole size={17} />
                    <input
                      autoComplete={mode === "login" ? "current-password" : "new-password"}
                      name="password"
                      type={showPassword ? "text" : "password"}
                      aria-invalid={!!fieldErrors.password}
                      aria-describedby={fieldErrors.password ? "password-error" : undefined}
                      required
                      minLength={mode === "signup" ? 8 : 6}
                      maxLength={128}
                      placeholder={mode === "signup" ? "At least 8 characters" : "Enter your password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <button className="auth-password-toggle" type="button" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                  </span>
                  {fieldErrors.password && <small className="auth-field-error" id="password-error" role="alert">{fieldErrors.password}</small>}
                </label>
                {mode === "signup" && (
                  <>
                    <PasswordStrength password={password} />
                    <label className="auth-field">
                      <span>Confirm password</span>
                      <span className="auth-input-wrap">
                        <LockKeyhole size={17} />
                        <input aria-invalid={!!fieldErrors.confirmPassword} aria-describedby={fieldErrors.confirmPassword ? "confirmation-error" : undefined} autoComplete="new-password" name="confirmPassword" type={showConfirmation ? "text" : "password"} required minLength={8} maxLength={128} placeholder="Enter your password again" />
                        <button className="auth-password-toggle" type="button" aria-label={showConfirmation ? "Hide confirmation password" : "Show confirmation password"} aria-pressed={showConfirmation} onClick={() => setShowConfirmation(!showConfirmation)}>{showConfirmation ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                      </span>
                      {fieldErrors.confirmPassword && <small className="auth-field-error" id="confirmation-error" role="alert">{fieldErrors.confirmPassword}</small>}
                    </label>
                  </>
                )}
                {mode === "login" && (
                  <button className="auth-forgot-link" type="button" onClick={() => { setForgotPassword(true); clearMessage(); }}>
                    Forgot password?
                  </button>
                )}
              </>
            )}

            <button className="auth-submit" type="submit" disabled={loading}>
              <span>{loading ? "Please wait…" : forgotPassword ? "Send reset link" : mode === "login" ? "Sign in" : "Create account"}</span>
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          {forgotPassword && <button className="auth-back-link" type="button" onClick={() => { setForgotPassword(false); clearMessage(); }}>Back to sign in</button>}
          {message && <p className={`auth-message ${error ? "error" : "success"}`} role={error ? "alert" : "status"}>{message}</p>}
          <p className="auth-legal">By continuing, you’re making room for what’s next.</p>
        </div>
      </section>
    </main>
  );
}

function authErrorField(message: string, mode: AuthMode): string | null {
  const normalized = message.toLowerCase();
  if (/email.*(invalid|required|format)|invalid.*email/.test(normalized)) return "email";
  if (/password.*(short|length|weak|required)|password must/.test(normalized)) return "password";
  if (mode === "signup" && /first name|last name|name.*(required|length)/.test(normalized)) return "firstName";
  if (mode === "signup" && /date of birth|birth date/.test(normalized)) return "dateOfBirth";
  return null;
}

function PasswordStrength({ password }: { password: string }) {
  const score = [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ].filter(Boolean).length;
  const label = password.length === 0 ? "Add a password" : score <= 1 ? "Needs more strength" : score <= 2 ? "Getting stronger" : "Strong password";
  return (
    <div className={`password-strength strength-${score}`} aria-live="polite">
      <span className="strength-bars" aria-hidden="true">{[0, 1, 2, 3].map((bar) => <i key={bar} />)}</span>
      <span>{label}</span>
    </div>
  );
}
