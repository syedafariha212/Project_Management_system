import { useNavigate } from "react-router-dom";
import "./landing.css";

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <main className="vyora-landing">
      <section className="vyora-landing__content" aria-labelledby="vyora-landing-title">
        <p className="vyora-landing__wordmark">VYORA</p>
        <h1 id="vyora-landing-title">Follow your curiosity. Find your next idea.</h1>
        <p className="vyora-landing__description">
          Discover new perspectives, collect the ideas that stay with you, and share what sparks your curiosity.
        </p>
        <div className="vyora-landing__actions">
          <button type="button" className="vyora-landing__primary" onClick={() => navigate("/signup")}>
            Create account
          </button>
          <button type="button" className="vyora-landing__secondary" onClick={() => navigate("/login")}>
            Log in
          </button>
        </div>
      </section>
    </main>
  );
}
