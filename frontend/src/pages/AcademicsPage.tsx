import { useEffect, useState } from "react";
import { Award, BookOpen, CalendarDays, CheckCircle2, Clock3, RefreshCw, TrendingUp } from "lucide-react";
import AppShell from "../components/AppShell";
import { apiRequest } from "../api";
import { useAuth } from "../AuthContext";
import type { AcademicOverview, ApiResponse } from "../types";

export default function AcademicsPage() {
  const { user, token } = useAuth();
  const [data, setData] = useState<AcademicOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    if (!user || !token) return;
    setLoading(true);
    setError("");
    const response = await apiRequest<AcademicOverview>(`/api/academics/overview/${user.id}`, {}, token);
    if (response.ok) setData(response.data as AcademicOverview);
    else setError((response.data as ApiResponse).message || "Could not load academic information.");
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);

  return (
    <AppShell title="Academics">
      {loading ? (
        <div className="loading-state"><span className="spinner" /><p>Loading academic information...</p></div>
      ) : error ? (
        <div className="error-state"><h2>Academic data unavailable</h2><p>{error}</p><button className="primary-button compact" onClick={() => void load()}>Try again</button></div>
      ) : data ? (
        <>
          <div className="academic-heading">
            <div><p className="eyebrow">Academic workspace</p><h1>Academic Overview</h1><p>Monitor your semester, performance and upcoming academic activity.</p></div>
            <button className="secondary-button" type="button" onClick={() => void load()}><RefreshCw size={17} />Refresh</button>
          </div>
          <SummaryGrid data={data.summary} />
          <section className="academic-grid">
            <article className="panel-card">
              <div className="panel-heading"><div><p className="eyebrow">Progress</p><h2>Academic progress overview</h2></div></div>
              <Progress summary={data.summary} />
            </article>
            <article className="panel-card">
              <div className="panel-heading"><div><p className="eyebrow">Performance</p><h2>Subject-wise performance</h2></div></div>
              <SubjectPerformance items={data.subjectPerformance} />
            </article>
          </section>
          <section className="academic-grid academic-grid-large">
            <article className="panel-card">
              <div className="panel-heading"><div><p className="eyebrow">Assessments</p><h2>Recent internal marks</h2></div></div>
              <MarksTable items={data.recentMarks} />
            </article>
            <article className="panel-card">
              <div className="panel-heading"><div><p className="eyebrow">Schedule</p><h2>Upcoming examinations</h2></div></div>
              <ExamList items={data.upcomingExaminations} />
            </article>
          </section>
        </>
      ) : null}
    </AppShell>
  );
}

function SummaryGrid({ data }: { data: AcademicOverview["summary"] }) {
  const cards = [
    { label: "Current Semester", value: data.currentSemester === null ? "Not set" : `Semester ${data.currentSemester}`, icon: CalendarDays, tone: "indigo" },
    { label: "Total Subjects", value: String(data.totalSubjects), icon: BookOpen, tone: "blue" },
    { label: "Current SGPA", value: data.sgpa === null ? "Not published" : data.sgpa.toFixed(2), icon: TrendingUp, tone: "violet" },
    { label: "Overall CGPA", value: data.cgpa === null ? "Not published" : data.cgpa.toFixed(2), icon: Award, tone: "cyan" },
    { label: "Completed Credits", value: String(data.completedCredits), icon: CheckCircle2, tone: "green" },
    { label: "Pending Credits", value: String(data.pendingCredits), icon: Clock3, tone: "amber" },
  ];
  return <section className="academic-summary-grid">{cards.map((card) => { const Icon = card.icon; return <article className="academic-stat-card" key={card.label}><div className={`academic-stat-icon ${card.tone}`}><Icon size={21} /></div><div><p>{card.label}</p><strong>{card.value}</strong></div></article>; })}</section>;
}

function Progress({ summary }: { summary: AcademicOverview["summary"] }) {
  const total = summary.completedCredits + summary.pendingCredits;
  const percent = total ? Math.round(summary.completedCredits / total * 100) : 0;
  return <div className="progress-content"><div className="progress-track"><span style={{ width: `${percent}%` }} /></div><dl className="credit-details"><div><dt>Completed credits</dt><dd>{summary.completedCredits}</dd></div><div><dt>Pending credits</dt><dd>{summary.pendingCredits}</dd></div></dl></div>;
}

function SubjectPerformance({ items }: { items: AcademicOverview["subjectPerformance"] }) {
  if (!items.length) return <div className="empty-state"><h3>No subject records</h3><p>Published academic records will appear here.</p></div>;
  return <div className="performance-list">{items.map((item) => <div className="performance-item" key={item.subjectId}><div className="subject-mark">{item.code.slice(0, 2)}</div><div className="performance-details"><div><strong>{item.name}</strong><span>{item.code}</span></div><div className="performance-meta"><span>{item.credits} credits</span><b>{item.grade || item.status}</b></div></div></div>)}</div>;
}

function MarksTable({ items }: { items: AcademicOverview["recentMarks"] }) {
  if (!items.length) return <div className="table-empty">No marks published</div>;
  return <div className="table-wrap"><table><thead><tr><th>Subject</th><th>IA1</th><th>IA2</th><th>Assignment</th><th>Practical</th></tr></thead><tbody>{items.map((item) => <tr key={item.subjectCode}><td><strong>{item.subjectName}</strong><span className="table-subtitle">{item.subjectCode}</span></td><td>{item.ia1 ?? "—"}</td><td>{item.ia2 ?? "—"}</td><td>{item.assignment ?? "—"}</td><td>{item.practical ?? "—"}</td></tr>)}</tbody></table></div>;
}

function ExamList({ items }: { items: AcademicOverview["upcomingExaminations"] }) {
  if (!items.length) return <div className="empty-state"><h3>No upcoming examinations</h3><p>Your schedule will appear after it is published.</p></div>;
  return <div className="exam-list">{items.map((item) => { const date = new Date(item.date); return <div className="exam-item" key={item.id}><div className="exam-date"><strong>{date.toLocaleDateString(undefined, { day: "2-digit" })}</strong><span>{date.toLocaleDateString(undefined, { month: "short" }).toUpperCase()}</span></div><div className="exam-details"><strong>{item.title}</strong><span>{item.subjectName} · {item.subjectCode}</span><small>{item.startTime} · {item.durationMinutes} min{item.venue ? ` · ${item.venue}` : ""}</small></div><span className="exam-type">{item.type === "SEMESTER" ? "Semester" : "Internal"}</span></div>; })}</div>;
}
