import { useEffect, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bookmark,
  Compass,
  FileText,
  Home,
  Layers3,
  LogOut,
  Menu,
  MessageCircle,
  Orbit,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useAuth } from "../AuthContext";
import { apiRequest } from "../api";
import type { GlobalSearchApiResponse } from "../types";

export default function AppShell({ children, title }: { children: ReactNode; title: string }) {
  const { user, token, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const mobileItems = [
    { label: "Home", to: "/dashboard", icon: Home },
    { label: "Explore", to: "/explore", icon: Compass },
    { label: "Create", to: "/create", icon: Plus },
    { label: "Messages", to: "/messages", icon: MessageCircle },
    { label: "Profile", to: "/profile", icon: Layers3 },
  ];

  const items = [
    { label: "Home", to: "/dashboard", icon: Home },
    { label: "Explore", to: "/explore", icon: Compass },
    { label: "My Mix", to: "/mix", icon: Sparkles },
    { label: "Collections", to: "/collections", icon: Bookmark },
    { label: "AI Companion", to: "/companion", icon: Orbit },
    { label: "Create", to: "/create", icon: Plus },
    { label: "Profile", to: "/profile", icon: Layers3 },
  ];

  return (
    <div className="skill-app">
      <a className="skip-to-content" href="#main-content">Skip to content</a>
      {open && <button className="skill-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <aside className={`skill-sidebar ${open ? "open" : ""}`}>
        <Link className="skill-brand" to="/dashboard" onClick={() => setOpen(false)}>
          <span className="skill-brand-mark"><Orbit size={19} /></span>
          <span>VYORA</span>
        </Link>
        <p className="skill-nav-label">YOUR SPACE</p>
        <nav className="skill-nav" aria-label="Main navigation">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`skill-nav-item ${location.pathname === item.to ? "active" : ""}`}
                onClick={() => setOpen(false)}
              >
                <Icon size={19} strokeWidth={1.8} /><span>{item.label}</span>
                {item.to === "/create" && <span className="nav-shortcut">NEW</span>}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="note-orb"><Sparkles size={16} /></span>
            <div><strong>Stay curious.</strong><span>Your next idea is closer than you think.</span></div>
          </div>
          <button className="skill-signout" type="button" onClick={logout}><LogOut size={17} /><span>Sign out</span></button>
        </div>
      </aside>

      <div className="skill-main">
        <header className="skill-topbar">
          <button className="skill-menu-button" type="button" aria-label="Open navigation" onClick={() => setOpen(!open)}><Menu size={20} /></button>
          <div className="topbar-context"><span className="topbar-kicker">VYORA /</span><span>{title}</span></div>
          <div className="topbar-actions">
            <GlobalSearch token={token} />
            <span className="local-indicator"><span />LOCAL PREVIEW</span>
            <Link className="skill-avatar" to="/profile" aria-label="Open your profile">{initials(user?.name)}</Link>
          </div>
        </header>
        <main id="main-content" className="skill-content" tabIndex={-1}>{children}</main>
      </div>
      <nav className="mobile-tab-bar" aria-label="Mobile navigation">
        {mobileItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return <Link key={item.to} to={item.to} aria-current={active ? "page" : undefined} className={active ? "active" : ""}>
            <Icon size={19} strokeWidth={1.8} /><span>{item.label}</span>
          </Link>;
        })}
      </nav>
    </div>
  );
}

function GlobalSearch({ token }: { token: string | null }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GlobalSearchApiResponse["results"]>();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const searchTerm = query.trim();
    if (!open || !token || searchTerm.length < 2) {
      setResults(undefined);
      setLoading(false);
      setError("");
      return;
    }

    let active = true;
    const timeout = window.setTimeout(() => {
      setLoading(true);
      setError("");
      void apiRequest<GlobalSearchApiResponse>(`/api/search?q=${encodeURIComponent(searchTerm)}`, {}, token)
        .then(({ ok, data }) => {
          const response = data as GlobalSearchApiResponse;
          if (!ok || !response.results) throw new Error(response.message || "Search is unavailable.");
          if (active) setResults(response.results);
        })
        .catch((caught: unknown) => {
          if (active) setError(caught instanceof Error ? caught.message : "Search is unavailable.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [open, query, token]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const searchTerm = query.trim();
    if (searchTerm.length < 2) {
      setError("Enter at least two characters to search.");
      setOpen(true);
      return;
    }
    setOpen(false);
    navigate(`/search?q=${encodeURIComponent(searchTerm)}`);
  }

  function closeOnEscape(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") setOpen(false);
  }

  const hasResults = !!results && (results.people.length > 0 || results.posts.length > 0 || results.hashtags.length > 0);

  return (
    <div className="global-search">
      <form className="global-search-form" role="search" onSubmit={submit}>
        <Search size={16} aria-hidden="true" />
        <input
          aria-label="Search people, posts, and hashtags"
          aria-expanded={open}
          aria-controls="global-search-results"
          aria-autocomplete="list"
          placeholder="Search VYORA"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
          onKeyDown={closeOnEscape}
        />
        {query && <button className="global-search-clear" type="button" aria-label="Clear search" onClick={() => { setQuery(""); setOpen(true); }}><X size={14} /></button>}
      </form>
      {open && <div className="global-search-results" id="global-search-results" role="listbox" aria-label="Search suggestions">
        {query.trim().length < 2
          ? <p className="global-search-hint">Search people, posts, and hashtags.</p>
          : loading
            ? <p className="global-search-hint" role="status">Searching…</p>
            : error
              ? <p className="global-search-error" role="alert">{error}</p>
              : hasResults && results
                ? <>
                  {results.people.map((person) => <Link role="option" key={person.id} to={`/members/${person.id}`} onClick={() => setOpen(false)}><Layers3 size={15} /><span><b>{person.name}</b><small>Person</small></span></Link>)}
                  {results.posts.map((post) => <Link role="option" key={post.id} to={`/posts/${post.id}`} onClick={() => setOpen(false)}><FileText size={15} /><span><b>{post.title || post.excerpt}</b><small>Post by {post.authorName}</small></span></Link>)}
                  {results.hashtags.map((tag) => <Link role="option" key={tag} to={`/search?q=${encodeURIComponent(`#${tag}`)}`} onClick={() => setOpen(false)}><span className="global-search-hash">#</span><span><b>{tag}</b><small>Hashtag</small></span></Link>)}
                  <Link className="global-search-all" to={`/search?q=${encodeURIComponent(query.trim())}`} onClick={() => setOpen(false)}>View all results <span aria-hidden="true">→</span></Link>
                </>
                : <p className="global-search-hint">No matching people, posts, or hashtags.</p>}
      </div>}
    </div>
  );
}

function initials(name?: string): string {
  if (!name) return "ST";
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}
