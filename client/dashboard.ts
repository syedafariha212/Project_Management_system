import type { ApiResponse, PublicUser, UpdateAccountBody } from "../shared/types";

function getEl<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Element #${id} not found`);
  return element as T;
}

const loadingState = getEl<HTMLElement>("loadingState");
const dashboardState = getEl<HTMLElement>("dashboardState");
const errorState = getEl<HTMLElement>("errorState");
const errorMessage = getEl<HTMLElement>("errorMessage");

const saved = localStorage.getItem("vvUser");
const token = localStorage.getItem("vvToken");
let user: PublicUser | null = null;

try {
  user = saved ? (JSON.parse(saved) as PublicUser) : null;
} catch {
  localStorage.removeItem("vvUser");
  localStorage.removeItem("vvToken");
}

if (!user || !token) {
  localStorage.removeItem("vvUser");
  localStorage.removeItem("vvToken");
  localStorage.removeItem("vvToken");
  window.location.href = "index.html";
} else {
  void loadAccount(user.id);
}

async function loadAccount(id: string): Promise<void> {
  loadingState.classList.remove("hidden");
  dashboardState.classList.add("hidden");
  errorState.classList.add("hidden");

  try {
    const response = await fetch(`/api/account/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const result = (await response.json()) as ApiResponse;
    if (!response.ok || !result.user) {
      throw new Error(result.message || "Your account could not be loaded.");
    }

    user = result.user;
    localStorage.setItem("vvUser", JSON.stringify(user));
    renderAccount(user);
    loadingState.classList.add("hidden");
    dashboardState.classList.remove("hidden");
  } catch (error) {
    loadingState.classList.add("hidden");
    errorState.classList.remove("hidden");
    errorMessage.textContent = error instanceof Error
      ? error.message
      : "Please check your connection and try again.";
  }
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "ST";
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}

function renderAccount(account: PublicUser): void {
  const firstName = account.name.trim().split(/\s+/)[0] || "Student";
  const initialsText = initials(account.name);

  getEl<HTMLElement>("welcomeName").textContent = firstName;
  getEl<HTMLElement>("studentName").textContent = account.name;
  getEl<HTMLElement>("studentEmail").textContent = account.email;
  getEl<HTMLElement>("studentDept").textContent = account.dept || "Not set";
  getEl<HTMLElement>("summaryInitials").textContent = initialsText;
  getEl<HTMLElement>("avatarInitials").textContent = initialsText;
  getEl<HTMLElement>("menuUserName").textContent = account.name;
  getEl<HTMLElement>("menuUserEmail").textContent = account.email;
  getEl<HTMLElement>("accountCreated").textContent = account.createdAt
    ? new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" })
        .format(new Date(account.createdAt))
    : "Not available";
}

function logout(): void {
  localStorage.removeItem("vvUser");
  localStorage.removeItem("vvToken");
  window.location.href = "index.html";
}

getEl<HTMLButtonElement>("menuLogoutBtn").addEventListener("click", logout);
getEl<HTMLButtonElement>("sidebarLogoutBtn").addEventListener("click", logout);
getEl<HTMLButtonElement>("retryBtn").addEventListener("click", () => {
  if (user) void loadAccount(user.id);
});

const sidebar = getEl<HTMLElement>("sidebar");
getEl<HTMLButtonElement>("menuToggle").addEventListener("click", () => {
  sidebar.classList.toggle("open");
});

const viewLabel = getEl<HTMLElement>("viewLabel");
document.querySelectorAll<HTMLButtonElement>(".nav-item").forEach((item) => {
  item.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((navItem) => navItem.classList.remove("active"));
    item.classList.add("active");
    viewLabel.textContent = item.dataset.view || "Overview";
    sidebar.classList.remove("open");
    if (item.dataset.view === "Academics") {
      window.location.href = "academics.html";
    }
  });
});

const profileMenuBtn = getEl<HTMLButtonElement>("profileMenuBtn");
const profileMenu = getEl<HTMLElement>("profileMenu");
profileMenuBtn.addEventListener("click", () => {
  const isOpen = profileMenu.classList.toggle("hidden") === false;
  profileMenuBtn.setAttribute("aria-expanded", String(isOpen));
});

document.addEventListener("click", (event: MouseEvent) => {
  if (!(event.target instanceof Node)) return;
  if (profileMenu.contains(event.target) || profileMenuBtn.contains(event.target)) return;
  profileMenu.classList.add("hidden");
  profileMenuBtn.setAttribute("aria-expanded", "false");
});

const editProfileDialog = getEl<HTMLDialogElement>("editProfileDialog");
const editProfileForm = getEl<HTMLFormElement>("editProfileForm");
const profileMessage = getEl<HTMLElement>("profileMessage");
const saveProfileBtn = getEl<HTMLButtonElement>("saveProfileBtn");

function openProfileEditor(): void {
  if (!user) return;
  profileMenu.classList.add("hidden");
  profileMenuBtn.setAttribute("aria-expanded", "false");
  getEl<HTMLInputElement>("editEmail").value = user.email;
  getEl<HTMLInputElement>("editDept").value = user.dept;
  getEl<HTMLInputElement>("currentPassword").value = "";
  profileMessage.textContent = "";
  profileMessage.className = "form-message";
  editProfileDialog.showModal();
}

getEl<HTMLButtonElement>("editProfileBtn").addEventListener("click", openProfileEditor);
getEl<HTMLButtonElement>("quickEditBtn").addEventListener("click", openProfileEditor);
getEl<HTMLButtonElement>("profileQuickAction").addEventListener("click", openProfileEditor);
getEl<HTMLButtonElement>("cancelEditBtn").addEventListener("click", () => editProfileDialog.close());
getEl<HTMLButtonElement>("closeEditBtn").addEventListener("click", () => editProfileDialog.close());

editProfileForm.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault();
  if (!user) return;

  const email = getEl<HTMLInputElement>("editEmail").value.trim();
  const dept = getEl<HTMLInputElement>("editDept").value.trim();
  const currentPassword = getEl<HTMLInputElement>("currentPassword").value;
  if (!email || !dept || !currentPassword) {
    profileMessage.textContent = "Complete all fields before saving.";
    profileMessage.className = "form-message error";
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    profileMessage.textContent = "Please enter a valid email address.";
    profileMessage.className = "form-message error";
    return;
  }

  const data: UpdateAccountBody = {
    id: user.id,
    email,
    dept,
    currentPassword,
  };

  saveProfileBtn.disabled = true;
  saveProfileBtn.textContent = "Saving...";
  try {
    const response = await fetch("/api/account", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    const result = (await response.json()) as ApiResponse;
    if (!response.ok || !result.user) {
      profileMessage.textContent = result.message;
      profileMessage.className = "form-message error";
      return;
    }

    user = result.user;
    localStorage.setItem("vvUser", JSON.stringify(user));
    renderAccount(user);
    editProfileDialog.close();
    showToast("Your profile was updated.");
  } catch {
    profileMessage.textContent = "Cannot reach the server. Your profile was not updated.";
    profileMessage.className = "form-message error";
  } finally {
    saveProfileBtn.disabled = false;
    saveProfileBtn.textContent = "Save changes";
  }
});

document.querySelectorAll<HTMLButtonElement>("[data-unavailable]").forEach((button) => {
  button.addEventListener("click", () => {
    showToast(`${button.dataset.unavailable} will be available in the next portal phase.`);
  });
});

function showToast(text: string): void {
  const toast = getEl<HTMLElement>("toast");
  toast.textContent = text;
  toast.classList.remove("hidden");
  window.setTimeout(() => toast.classList.add("hidden"), 3200);
}

getEl<HTMLButtonElement>("menuDeleteBtn").addEventListener("click", deleteAccount);

async function deleteAccount(): Promise<void> {
  if (!user) return;
  profileMenu.classList.add("hidden");
  profileMenuBtn.setAttribute("aria-expanded", "false");
  if (!window.confirm("Are you sure you want to permanently delete your account?")) return;
  const password = window.prompt("Enter your password to confirm account deletion:");
  if (password === null) return;

  try {
    const response = await fetch("/api/account", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ id: user.id, password }),
    });
    const result = (await response.json()) as ApiResponse;
    if (!response.ok) {
      window.alert(result.message);
      return;
    }
    localStorage.removeItem("vvUser");
    window.alert(result.message);
    window.location.href = "index.html";
  } catch {
    window.alert("Cannot reach the server. Your account was not deleted.");
  }
}
