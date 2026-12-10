// App shell behavior: theme, pages in the main area, the AI settings page, prompt chips and
// the "case updated" notice. It touches only layout. The case data and the assistant live in
// script.js and site.js, so the pages work the same if this file fails to load.

const THEME_KEY = "civic-bridge-theme";
const root = document.documentElement;
const byId = (id) => document.getElementById(id);

// ---- Theme -------------------------------------------------------------------

function savedTheme() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function applyTheme(theme, remember) {
  root.dataset.theme = theme;
  const toLight = theme === "dark";
  byId("theme-label").textContent = toLight ? "Light mode" : "Dark mode";
  byId("theme-icon").setAttribute("href", toLight ? "#i-sun" : "#i-moon");
  byId("theme-toggle").setAttribute("aria-pressed", String(theme === "light"));
  for (const frame of document.querySelectorAll(".role-frame[src]")) {
    frame.setAttribute("src", roleFrameSrc(frame));
  }
  if (remember) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // A browser that blocks storage keeps the choice for this visit only.
    }
  }
}

byId("theme-toggle").addEventListener("click", () => {
  applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
});
applyTheme(savedTheme() || "dark", false);

// ---- Pages in the main area ----------------------------------------------------
// Each sidebar item swaps the main area, like a page. The chat is the home page.

const VIEWS = {
  chat: { label: "Assistant", id: "assistant", mode: "chat" },
  details: { label: "Details", id: "view-details" },
  steps: { label: "Next steps", id: "view-steps" },
  evidence: { label: "Evidence", id: "view-evidence" },
  report: { label: "Report", id: "view-report" },
  send: { label: "Send to desks", id: "view-send" },
  "role-cybercrime": { label: "Police admin (demo)", id: "view-role-cybercrime" },
  "role-bankfraud": { label: "Bank admin (demo)", id: "view-role-bankfraud" },
  "role-generalpolice": { label: "General police admin (demo)", id: "view-role-generalpolice" },
  settings: { label: "AI settings", id: "assistant", mode: "settings" },
};

let current = "chat";

// A desk's admin page is embedded here because its inbox is stored for the page that embeds it.
// script.js puts the address in data-src. The frame loads only when the visitor opens that role,
// so nothing contacts a desk before they choose to.
function roleFrameSrc(frame) {
  const joiner = frame.dataset.src.includes("?") ? "&" : "?";
  return `${frame.dataset.src}${joiner}theme=${root.dataset.theme}`;
}

function loadRoleFrame(deskId) {
  const frame = byId(`role-frame-${deskId}`);
  if (frame && frame.dataset.src && !frame.getAttribute("src")) {
    frame.setAttribute("src", roleFrameSrc(frame));
  }
}

function closeSidebar() {
  document.body.classList.remove("sidebar-open");
  byId("scrim").hidden = true;
}

function caseReady() {
  const bar = byId("progress-bar");
  return Number(bar.getAttribute("value")) >= Number(bar.getAttribute("max"));
}

function showView(name, options = {}) {
  if (name === "send" && !caseReady()) name = "details";
  if (!VIEWS[name]) name = "chat";
  current = name;
  const visible = VIEWS[name].id;
  for (const id of new Set(Object.values(VIEWS).map((view) => view.id))) {
    byId(id).hidden = id !== visible;
  }
  byId("assistant").dataset.mode = VIEWS[name].mode || "chat";
  if (name.startsWith("role-")) loadRoleFrame(name.slice(5));
  if (name === "settings") {
    // The runtime's settings panel is a <details>; the page shows it open.
    const details = byId("settings-page").querySelector("details");
    if (details) details.open = true;
  }
  for (const item of document.querySelectorAll(".nav-item[data-nav]")) {
    if (item.dataset.nav === name) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }
  byId("view-title").textContent = VIEWS[name].label;
  byId("toast").hidden = true;
  closeSidebar();
  try {
    history.replaceState(null, "", name === "chat" ? location.pathname + location.search : `#${name}`);
  } catch {
    // Some sandboxes block history changes. The page still switches.
  }
  if (options.focus === false) return;
  if (name === "chat") {
    const input = byId("ns-input");
    if (input) input.focus();
  } else {
    byId(VIEWS[name].id).scrollTop = 0;
    const settingsPage = byId("settings-page");
    if (settingsPage) settingsPage.scrollTop = 0;
    byId("view-title").focus();
  }
}

for (const item of document.querySelectorAll(".nav-item[data-nav]")) {
  item.addEventListener("click", () => showView(item.dataset.nav));
}
for (const button of document.querySelectorAll("[data-goto]")) {
  button.addEventListener("click", () => showView(button.dataset.goto));
}

// The progress chip opens the Details page, or the Report once the required details are in.
function caseView() {
  return caseReady() ? "report" : "details";
}
byId("case-chip").addEventListener("click", () => showView(caseView()));

byId("open-sidebar").addEventListener("click", () => {
  document.body.classList.add("sidebar-open");
  byId("scrim").hidden = false;
});
byId("scrim").addEventListener("click", closeSidebar);

// ---- "Case updated" notice -------------------------------------------------------
// When the assistant (or the page) changes the case while the chat is showing, say so,
// because the case itself is on another page.

let toastTimer = null;
document.addEventListener("case-updated", () => {
  if (current !== "chat") return;
  const target = caseView();
  byId("toast-text").textContent = target === "report" ? "Your report is ready." : "Your case was updated.";
  byId("toast-view").textContent = target === "report" ? "View report" : "View details";
  byId("toast-view").dataset.goto = target;
  byId("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { byId("toast").hidden = true; }, 8000);
});
byId("toast-view").addEventListener("click", () => showView(byId("toast-view").dataset.goto || "details"));
byId("toast-close").addEventListener("click", () => { byId("toast").hidden = true; });

// ---- Incomplete report -------------------------------------------------------------
// Submit refuses a report with missing details. The reason is written on the Details page, so
// open it and put the cursor in the first field that is missing.

const FIELD_IDS = {
  incidentKind: "incident-kind", scamType: "scam-type", theftType: "theft-type",
  incidentDate: "incident-date", paymentMethod: "payment-method",
  incidentLocation: "incident-location", propertyDescription: "property-description",
  narrative: "narrative",
};
document.addEventListener("case-incomplete", (event) => {
  showView("details", { focus: false });
  const field = byId(FIELD_IDS[event.detail && event.detail.field] || "incident-kind");
  if (field) field.focus();
});
// ---- AI key status -----------------------------------------------------------------
// The runtime keeps a status badge ("API key required") in a header that this page hides.
// The sidebar's AI settings item mirrors it with a dot: red without a key, green with one.

const keyDot = byId("nav-key-dot");
const KEY_LABELS = { missing: "No AI key yet", ready: "AI key set", pending: "Checking the AI key" };

function syncKeyDot() {
  const badge = document.querySelector("#agent-app .ns-llmbadge");
  let state = "missing";
  if (badge && badge.classList.contains("real")) state = "ready";
  else if (badge && badge.classList.contains("pending")) state = "pending";
  keyDot.dataset.state = state;
  keyDot.setAttribute("aria-label", KEY_LABELS[state]);
}

new MutationObserver(syncKeyDot).observe(byId("agent-app"), { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
syncKeyDot();

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeSidebar();
});

// ---- Prompt chips ---------------------------------------------------------------
// A chip fills the chat input and leaves sending to the visitor, so nothing costs money
// or goes to the AI provider until they press Send.

byId("suggestions").addEventListener("click", (event) => {
  const chip = event.target.closest ? event.target.closest("[data-prompt]") : null;
  if (!chip) return;
  const input = byId("ns-input");
  if (!input) return;
  input.value = chip.dataset.prompt;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.focus();
});

// Open the page named in the address, such as #report. Otherwise start in the chat.
const start = location.hash.slice(1);
showView(VIEWS[start] ? start : "chat", { focus: false });
