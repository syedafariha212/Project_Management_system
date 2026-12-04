import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays, GraduationCap, Megaphone, Pencil, UserRound } from "lucide-react";
import AppShell from "../components/AppShell";
import { apiRequest } from "../api";
import { useAuth } from "../AuthContext";
import type { ApiResponse, PublicUser } from "../types";

export default function DashboardPage() {
  const { user, token, updateUser } = useAuth();
  const [account, setAccount] = useState<PublicUser | null>(user);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");

  async function loadAccount() {
    if (!user || !token) return;
    setLoading(true);
    setError("");
    const response = await apiRequest<ApiResponse>(`/api/account/${user.id}`, {}, token);
    const data = response.data as ApiResponse;
    if (response.ok && data.user) {
      setAccount(data.user);
      updateUser(data.user);
    } else {
      setError(data.message);
    }
    setLoading(false);
  }

  useEffect(() => { void loadAccount(); }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !token) return;
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    const response = await apiRequest<ApiResponse>("/api/account", {
      method: "PUT",
      body: JSON.stringify({ id: user.id, ...body }),
    }, token);
    const data = response.data as ApiResponse;
    if (response.ok && data.user) {
      setAccount(data.user);
      updateUser(data.user);
      setEditing(false);
      setMessage("");
    } else {
      setMessage(data.message);
    }
  }

  if (loading) return <AppShell title="Overview"><div className="loading-state"><span className="spinner" /><p>Loading your campus profile...</p></div></AppShell>;
  if (error) return <AppShell title="Overview"><div className="error-state"><h2>Could not load your account</h2><p>{error}</p><button className="primary-button compact" onClick={() => void loadAccount()}>Try again</button></div></AppShell>;

  return (
    <AppShell title="Overview">
      <div className="page-heading">
        <div><p className="eyebrow">Student portal</p><h1>Good to see you, {account?.name.split(" ")[0]}</h1></div>
        <button className="secondary-button" type="button" onClick={() => setEditing(true)}><Pencil size={17} />Edit profile</button>
      </div>
      <section className="profile-summary">
        <div className="student-avatar">{initials(account?.name)}</div>
        <div><h2>{account?.name}</h2><p>{account?.email}</p></div>
        <dl className="student-facts">
          <div><dt>Department</dt><dd>{account?.dept}</dd></div>
          <div><dt>Account created</dt><dd>{account?.createdAt ? new Date(account.createdAt).toLocaleDateString() : "Not available"}</dd></div>
        </dl>
      </section>
      <section className="stats-grid">
        <article className="stat-card"><div className="stat-icon indigo"><CalendarDays /></div><div><p>Attendance</p><strong>Not available</strong><span>Waiting for attendance data</span></div></article>
        <article className="stat-card"><div className="stat-icon blue"><GraduationCap /></div><div><p>Academic record</p><strong>Not available</strong><span>Waiting for academic data</span></div></article>
        <article className="stat-card"><div className="stat-icon violet"><Megaphone /></div><div><p>Announcements</p><strong>All caught up</strong><span>No unread announcements</span></div></article>
      </section>
      <section className="content-grid">
        <article className="panel-card"><div className="panel-heading"><div><p className="eyebrow">Campus update</p><h2>Recent announcements</h2></div></div><div className="empty-state"><h3>No announcements yet</h3><p>College and department updates will appear here.</p></div></article>
        <article className="panel-card"><div className="panel-heading"><div><p className="eyebrow">Quick actions</p><h2>Campus services</h2></div></div><div className="quick-grid"><button type="button" onClick={() => setEditing(true)}><UserRound />My Profile</button><button type="button"><CalendarDays />Attendance</button><button type="button"><GraduationCap />Academics</button><button type="button"><Megaphone />Updates</button></div></article>
      </section>
      {editing && (
        <div className="dialog-backdrop" role="presentation">
          <form className="profile-dialog" onSubmit={saveProfile}>
            <h2>Edit profile</h2>
            <label>Email address<input name="email" type="email" defaultValue={account?.email} required /></label>
            <label>Department<input name="dept" defaultValue={account?.dept} required /></label>
            <label>Current password<input name="currentPassword" type="password" required /></label>
            {message && <p className="form-message">{message}</p>}
            <div className="dialog-actions"><button type="button" className="secondary-button" onClick={() => setEditing(false)}>Cancel</button><button type="submit" className="primary-button compact">Save changes</button></div>
          </form>
        </div>
      )}
    </AppShell>
  );
}

function initials(name?: string) {
  return name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "ST";
}
