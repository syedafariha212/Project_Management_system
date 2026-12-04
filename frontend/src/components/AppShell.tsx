import { useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell, BookOpen, GraduationCap, LayoutDashboard, LogOut, Menu, UserRound } from "lucide-react";
import { useAuth } from "../AuthContext";

export default function AppShell({ children, title }: { children: ReactNode; title: string }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  const items = [
    { label: "Overview", to: "/dashboard", icon: LayoutDashboard },
    { label: "Academics", to: "/academics", icon: GraduationCap },
  ];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <Link className="brand" to="/dashboard"><span className="brand-mark">C</span><span>CampusFlow</span></Link>
        <nav className="sidebar-nav">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.to} to={item.to} className={`nav-item ${location.pathname === item.to ? "active" : ""}`} onClick={() => setOpen(false)}>
                <Icon size={20} /><span>{item.label}</span>
              </Link>
            );
          })}
          <button className="nav-item" type="button"><BookOpen size={20} /><span>Study Hub</span></button>
          <button className="nav-item" type="button"><UserRound size={20} /><span>My Profile</span></button>
        </nav>
        <button className="sidebar-footer" type="button" onClick={logout}><LogOut size={20} /><span>Sign out</span></button>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <button className="icon-button menu-toggle" type="button" aria-label="Open navigation" onClick={() => setOpen(!open)}><Menu size={20} /></button>
          <span className="topbar-title">{title}</span>
          <div className="topbar-actions">
            <button className="icon-button notification-button" type="button" aria-label="Notifications"><Bell size={19} /><span /></button>
            <div className="profile-avatar">{initials(user?.name)}</div>
          </div>
        </header>
        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}

function initials(name?: string): string {
  if (!name) return "ST";
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}
