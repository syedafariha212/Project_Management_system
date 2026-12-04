// ------------------------------------------------------------
// client/login.ts
// Browser code for index.html. It:
//   - switches between the Login and Signup forms
//   - sends the form data to our server using fetch()
//   - shows the server's reply on the page
// The server turns this file into JavaScript at /js/login.js
// ------------------------------------------------------------

import type { ApiResponse, LoginBody, SignupBody } from "../shared/types";

// ---------- Helper: find an element by id, with the right type ----------
// e.g. getEl<HTMLInputElement>("loginEmail") gives us an input,
// so TypeScript knows it has a .value property.
function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Element #${id} not found in the HTML`);
  return el as T;
}

const loginTab = getEl<HTMLButtonElement>("loginTab");
const signupTab = getEl<HTMLButtonElement>("signupTab");
const loginForm = getEl<HTMLFormElement>("loginForm");
const signupForm = getEl<HTMLFormElement>("signupForm");
const message = getEl<HTMLParagraphElement>("message");
const authTitle = getEl<HTMLHeadingElement>("authTitle");

// ---------- Show a message (green = success, red = error) ----------
function showMessage(text: string, isSuccess: boolean): void {
  message.textContent = text;
  message.className = isSuccess ? "success" : "error";
}

function setLoading(form: HTMLFormElement, isLoading: boolean, label: string): void {
  const button = form.querySelector<HTMLButtonElement>("button[type='submit']");
  if (!button) return;
  button.disabled = isLoading;
  const text = button.querySelector("span");
  if (text) text.textContent = isLoading ? label : form === loginForm ? "Sign in" : "Create account";
}

// ---------- Switch tabs ----------
function showLogin(): void {
  loginForm.classList.remove("hidden");
  signupForm.classList.add("hidden");
  loginTab.classList.add("active");
  signupTab.classList.remove("active");
  loginTab.setAttribute("aria-selected", "true");
  signupTab.setAttribute("aria-selected", "false");
  authTitle.textContent = "Sign in to your account";
  message.textContent = "";
  message.className = "form-message";
}

function showSignup(): void {
  signupForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
  signupTab.classList.add("active");
  loginTab.classList.remove("active");
  signupTab.setAttribute("aria-selected", "true");
  loginTab.setAttribute("aria-selected", "false");
  authTitle.textContent = "Create your student account";
  message.textContent = "";
  message.className = "form-message";
}

loginTab.addEventListener("click", showLogin);
signupTab.addEventListener("click", showSignup);

// ---------- Helper: send data to the server ----------
async function postData(
  url: string,
  data: SignupBody | LoginBody
): Promise<{ ok: boolean; result: ApiResponse }> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = (await response.json()) as ApiResponse;
  return { ok: response.ok, result };
}

// ---------- SIGNUP ----------
signupForm.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault(); // stop the page from reloading
  setLoading(signupForm, true, "Creating account...");

  const data: SignupBody = {
    name: getEl<HTMLInputElement>("signupName").value,
    email: getEl<HTMLInputElement>("signupEmail").value,
    dept: getEl<HTMLInputElement>("signupDept").value,
    password: getEl<HTMLInputElement>("signupPassword").value,
  };

  try {
    const { ok, result } = await postData("/api/signup", data);
    showMessage(result.message, ok);
    if (ok) {
      signupForm.reset();
      // After 1.5 seconds, switch to the login form
      setTimeout(() => {
        showLogin();
        showMessage("Account created. Please login.", true);
      }, 1500);
    }
    setLoading(signupForm, false, "");
  } catch {
    showMessage("Cannot reach the server. Is it running?", false);
    setLoading(signupForm, false, "");
  }
});

// ---------- LOGIN ----------
loginForm.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault();
  setLoading(loginForm, true, "Signing in...");

  const data: LoginBody = {
    email: getEl<HTMLInputElement>("loginEmail").value,
    password: getEl<HTMLInputElement>("loginPassword").value,
  };

  try {
    const { ok, result } = await postData("/api/login", data);
    showMessage(result.message, ok);
    if (ok && result.user) {
      // Remember the user in the browser, then go to the dashboard
      localStorage.setItem("vvUser", JSON.stringify(result.user));
      if (result.token) localStorage.setItem("vvToken", result.token);
      setTimeout(() => (window.location.href = "dashboard.html"), 800);
    }
    setLoading(loginForm, false, "");
  } catch {
    showMessage("Cannot reach the server. Is it running?", false);
    setLoading(loginForm, false, "");
  }
});
