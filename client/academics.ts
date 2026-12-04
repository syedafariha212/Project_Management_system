import type { AcademicOverviewResponse, PublicUser } from "../shared/types";

function getEl<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Element #${id} not found`);
  return element as T;
}

const loadingState = getEl<HTMLElement>("loadingState");
const academicState = getEl<HTMLElement>("academicState");
const errorState = getEl<HTMLElement>("errorState");
const errorMessage = getEl<HTMLElement>("errorMessage");
const savedUser = localStorage.getItem("vvUser");
const token = localStorage.getItem("vvToken");
let user: PublicUser | null = null;

try {
  user = savedUser ? (JSON.parse(savedUser) as PublicUser) : null;
} catch {
  localStorage.removeItem("vvUser");
}

if (!user || !token) {
  localStorage.removeItem("vvUser");
  localStorage.removeItem("vvToken");
  window.location.href = "index.html";
} else {
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "ST";
  getEl<HTMLElement>("avatarInitials").textContent = initials;
  void loadOverview();
}

async function loadOverview(): Promise<void> {
  if (!user || !token) return;
  loadingState.classList.remove("hidden");
  academicState.classList.add("hidden");
  errorState.classList.add("hidden");

  try {
    const response = await fetch(`/api/academics/overview/${encodeURIComponent(user.id)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const result = (await response.json()) as AcademicOverviewResponse | { message: string };
    if (!response.ok) throw new Error(result.message);

    renderOverview(result as AcademicOverviewResponse);
    loadingState.classList.add("hidden");
    academicState.classList.remove("hidden");
  } catch (error) {
    loadingState.classList.add("hidden");
    errorState.classList.remove("hidden");
    errorMessage.textContent = error instanceof Error
      ? error.message
      : "Please check your connection and try again.";
  }
}

function formatValue(value: number | null, suffix = ""): string {
  return value === null ? "Not published" : `${value.toFixed(value % 1 === 0 ? 0 : 2)}${suffix}`;
}

function renderOverview(data: AcademicOverviewResponse): void {
  const summary = data.summary;
  const cards = [
    { label: "Current Semester", value: summary.currentSemester === null ? "Not set" : `Semester ${summary.currentSemester}`, icon: "calendar", tone: "indigo" },
    { label: "Total Subjects", value: String(summary.totalSubjects), icon: "book", tone: "blue" },
    { label: "Current SGPA", value: formatValue(summary.sgpa), icon: "chart", tone: "violet" },
    { label: "Overall CGPA", value: formatValue(summary.cgpa), icon: "award", tone: "cyan" },
    { label: "Completed Credits", value: String(summary.completedCredits), icon: "check", tone: "green" },
    { label: "Pending Credits", value: String(summary.pendingCredits), icon: "clock", tone: "amber" },
  ];

  getEl<HTMLElement>("summaryGrid").innerHTML = cards.map((card) => `
    <article class="academic-stat-card">
      <div class="academic-stat-icon ${card.tone}">${summaryIcon(card.icon)}</div>
      <div><p>${card.label}</p><strong>${escapeHtml(card.value)}</strong></div>
    </article>
  `).join("");

  getEl<HTMLElement>("completedCredits").textContent = String(summary.completedCredits);
  getEl<HTMLElement>("pendingCredits").textContent = String(summary.pendingCredits);
  const totalCredits = summary.completedCredits + summary.pendingCredits;
  const percent = totalCredits > 0
    ? Math.round((summary.completedCredits / totalCredits) * 100)
    : 0;
  getEl<HTMLElement>("progressPercent").textContent = `${percent}%`;
  getEl<HTMLElement>("progressBar").style.width = `${percent}%`;

  renderPerformance(data.subjectPerformance);
  renderMarks(data.recentMarks);
  renderExams(data.upcomingExaminations);
}

function summaryIcon(icon: string): string {
  const icons: Record<string, string> = {
    calendar: '<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></svg>',
    book: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/></svg>',
    chart: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    award: '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="8" r="5"/><path d="m8 12-2 9 6-3 6 3-2-9"/></svg>',
    check: '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>',
    clock: '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/></svg>',
  };
  return icons[icon] || "";
}

function renderPerformance(items: AcademicOverviewResponse["subjectPerformance"]): void {
  const container = getEl<HTMLElement>("performanceList");
  if (!items.length) {
    container.innerHTML = emptyBlock("No subject records", "Published academic records will appear here.");
    return;
  }
  container.innerHTML = items.map((item) => `
    <div class="performance-item">
      <div class="subject-mark">${escapeHtml(item.code.slice(0, 2))}</div>
      <div class="performance-details">
        <div><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.code)}</span></div>
        <div class="performance-meta">
          <span>${item.credits} credits</span>
          <b class="${item.status === "CLEARED" || item.status === "COMPLETED" ? "status-good" : ""}">
            ${item.grade || item.status}
          </b>
        </div>
      </div>
    </div>
  `).join("");
}

function renderMarks(items: AcademicOverviewResponse["recentMarks"]): void {
  const table = getEl<HTMLTableSectionElement>("marksTable");
  if (!items.length) {
    table.innerHTML = `<tr><td colspan="5">${emptyTableHtml("No marks published")}</td></tr>`;
    return;
  }
  table.innerHTML = items.map((item) => `
    <tr>
      <td><strong>${escapeHtml(item.subjectName)}</strong><span class="table-subtitle">${escapeHtml(item.subjectCode)}</span></td>
      <td>${markValue(item.ia1)}</td>
      <td>${markValue(item.ia2)}</td>
      <td>${markValue(item.assignment)}</td>
      <td>${markValue(item.practical)}</td>
    </tr>
  `).join("");
}

function markValue(value: number | null): string {
  return value === null ? '<span class="muted-value">—</span>' : String(value);
}

function renderExams(items: AcademicOverviewResponse["upcomingExaminations"]): void {
  const container = getEl<HTMLElement>("examList");
  if (!items.length) {
    container.innerHTML = emptyBlock("No upcoming examinations", "Your schedule will appear after it is published.");
    return;
  }
  container.innerHTML = items.map((item) => {
    const date = new Date(item.date);
    return `
      <div class="exam-item">
        <div class="exam-date">
          <strong>${date.toLocaleDateString(undefined, { day: "2-digit" })}</strong>
          <span>${date.toLocaleDateString(undefined, { month: "short" }).toUpperCase()}</span>
        </div>
        <div class="exam-details">
          <strong>${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(item.subjectName)} · ${escapeHtml(item.subjectCode)}</span>
          <small>${escapeHtml(item.startTime)} · ${item.durationMinutes} min${item.venue ? ` · ${escapeHtml(item.venue)}` : ""}</small>
        </div>
        <span class="exam-type">${item.type === "SEMESTER" ? "Semester" : "Internal"}</span>
      </div>
    `;
  }).join("");
}

function emptyBlock(title: string, text: string): string {
  return `<div class="empty-state"><div class="empty-icon">—</div><h3>${escapeHtml(title)}</h3><p>${escapeHtml(text)}</p></div>`;
}

function emptyTableHtml(text: string): string {
  return `<div class="table-empty">${escapeHtml(text)}</div>`;
}

function escapeHtml(value: string): string {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML;
}

getEl<HTMLButtonElement>("refreshBtn").addEventListener("click", () => void loadOverview());
getEl<HTMLButtonElement>("retryBtn").addEventListener("click", () => void loadOverview());

const sidebar = getEl<HTMLElement>("sidebar");
getEl<HTMLButtonElement>("menuToggle").addEventListener("click", () => sidebar.classList.toggle("open"));
getEl<HTMLButtonElement>("sidebarLogoutBtn").addEventListener("click", () => {
  localStorage.removeItem("vvUser");
  localStorage.removeItem("vvToken");
  window.location.href = "index.html";
});

document.querySelectorAll<HTMLButtonElement>("[data-academic-placeholder]").forEach((button) => {
  button.addEventListener("click", () => {
    const toast = getEl<HTMLElement>("toast");
    toast.textContent = `${button.dataset.academicPlaceholder} will be available in the next academic phase.`;
    toast.classList.remove("hidden");
    window.setTimeout(() => toast.classList.add("hidden"), 3200);
  });
});
