import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Check, Orbit, Sparkles } from "lucide-react";
import { useAuth } from "../AuthContext";
import { apiRequest } from "../api";
import type { ApiResponse, PublicUser } from "../types";

const interestOptions = [
  "Technology", "AI", "Science", "Space", "Psychology", "Design", "Art",
  "Photography", "Fashion", "Travel", "Nature", "Business", "Movies",
  "Entertainment", "Music", "Gaming", "Languages", "Culture", "Lifestyle",
  "Creativity",
];
const maxInterests = 12;

export default function InterestOnboardingPage() {
  const { user, token, updateUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string[]>(user?.interests || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const loginNotice = (location.state as { notice?: unknown } | null)?.notice;

  function toggleInterest(interest: string) {
    setSelected((previous) => {
      if (previous.includes(interest)) return previous.filter((item) => item !== interest);
      if (previous.length >= maxInterests) {
        setError(`Choose up to ${maxInterests} interests.`);
        return previous;
      }
      setError("");
      return [...previous, interest];
    });
  }

  async function saveInterests(event?: FormEvent<HTMLFormElement>, interests = selected) {
    event?.preventDefault();
    if (!token) {
      setError("Your session is unavailable. Sign in again to continue.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await apiRequest<ApiResponse>("/api/me/interests", {
        method: "PUT",
        body: JSON.stringify({ interests }),
      }, token);
      const data = response.data as ApiResponse;
      if (!response.ok || !data.user) throw new Error(data.message || "Could not save your interests.");
      updateUser(data.user as PublicUser);
      navigate("/dashboard", { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save your interests.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="interest-onboarding">
      <header className="onboarding-brand">
        <span className="onboarding-mark"><Orbit size={19} /></span>
        <span>VYORA</span>
      </header>
      <section className="onboarding-card" aria-labelledby="onboarding-title">
        <span className="onboarding-kicker"><Sparkles size={14} /> YOUR FIRST ORBIT</span>
        <h1 id="onboarding-title">What are you curious about?</h1>
        <p>Choose a few interests to shape your discoveries. You can change them any time from your profile.</p>
        {typeof loginNotice === "string" && <p className="onboarding-success" role="status">{loginNotice}</p>}
        <form onSubmit={(event) => saveInterests(event)}>
          <div className="onboarding-interest-grid" aria-label="Choose your interests">
            {interestOptions.map((interest, index) => {
              const isSelected = selected.includes(interest);
              return (
                <button
                  type="button"
                  key={interest}
                  className={`onboarding-interest onboarding-tone-${index % 5} ${isSelected ? "selected" : ""}`}
                  aria-pressed={isSelected}
                  onClick={() => toggleInterest(interest)}
                >
                  <span className="onboarding-interest-mark">{isSelected ? <Check size={14} /> : interestSymbol(index)}</span>
                  {interest}
                </button>
              );
            })}
          </div>
          <div className="onboarding-footer">
            <span>{selected.length} of {maxInterests} selected</span>
            <button type="button" className="onboarding-skip" onClick={() => saveInterests(undefined, [])} disabled={loading}>
              Skip for now
            </button>
            <button type="submit" className="onboarding-submit" disabled={loading}>
              {loading ? "Saving…" : "Continue"} {!loading && <ArrowRight size={16} />}
            </button>
          </div>
          {error && <p className="onboarding-error" role="alert">{error}</p>}
        </form>
      </section>
    </main>
  );
}

function interestSymbol(index: number) {
  return ["◌", "≈", "✦", "∿", "◍"][index % 5];
}
