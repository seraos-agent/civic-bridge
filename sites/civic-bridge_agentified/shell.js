// App shell behavior: theme, language, pages in the main area, the AI settings page, prompt
// chips, the case summary's toggle and the "case updated" notice. It touches only layout. The
// case data and the assistant live in script.js and site.js, so the pages work the same if
// this file fails to load.
//
// This file has no static import, so the tests can parse it as a plain script. It loads the
// translations with import() below; script.js has loaded them already, so that is immediate.

const THEME_KEY = "civic-bridge-theme";
const root = document.documentElement;
const byId = (id) => document.getElementById(id);
let i18n = null;
// Until the translations are in, a label shows its key. Nothing calls t() before then.
const t = (key, vars) => (i18n ? i18n.t(key, vars) : key);

// ---- Theme -------------------------------------------------------------------

function savedTheme() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function themeLabel() {
  byId("theme-label").textContent = root.dataset.theme === "dark" ? t("theme.toLight") : t("theme.toDark");
}

function applyTheme(theme, remember) {
  root.dataset.theme = theme;
  const toLight = theme === "dark";
  themeLabel();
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

// ---- Language ------------------------------------------------------------------
// The toggle names the other language, written in that language, so a visitor who cannot read
// the current one still finds it. i18n.setLanguage() saves the choice and announces it.

function languageToggleLabel() {
  const next = i18n.getLanguage() === "id" ? "en" : "id";
  const label = byId("lang-label");
  label.textContent = t(next === "en" ? "lang.english" : "lang.indonesian");
  label.setAttribute("lang", next);
  byId("lang-toggle").setAttribute("aria-label", t(`lang.switchTo.${next}`));
}

byId("lang-toggle").addEventListener("click", () => {
  if (i18n) i18n.setLanguage(i18n.getLanguage() === "id" ? "en" : "id");
});

// Everything this file wrote follows a switch. script.js and site.js update their own parts.
document.addEventListener("language-changed", () => {
  i18n.applyTranslations(document);
  root.lang = i18n.getLanguage();
  languageToggleLabel();
  themeLabel();
  byId("view-title").textContent = t(`view.${current}`);
  syncAiStatus();
  setSummaryExpanded(byId("case-summary").dataset.expanded === "true");
  if (!byId("toast").hidden) showToast();
});

// ---- Pages in the main area ----------------------------------------------------
// Each sidebar item swaps the main area, like a page. The chat is the home page. Each page's
// title is the dictionary entry view.<name>.

const VIEWS = {
  chat: { id: "assistant", mode: "chat" },
  details: { id: "view-details" },
  steps: { id: "view-steps" },
  evidence: { id: "view-evidence" },
  report: { id: "view-report" },
  send: { id: "view-send" },
  "role-cybercrime": { id: "view-role-cybercrime" },
  "role-bankfraud": { id: "view-role-bankfraud" },
  "role-generalpolice": { id: "view-role-generalpolice" },
  settings: { id: "assistant", mode: "settings" },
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
  byId("view-title").textContent = t(`view.${name}`);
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
// The case summary's buttons are rebuilt by script.js, so the delegation below handles them.
for (const button of document.querySelectorAll("[data-goto]")) {
  if (button.closest("#case-summary")) continue;
  button.addEventListener("click", () => showView(button.dataset.goto));
}

/**
 * Open pages from [data-goto] buttons that are added after load: script.js rebuilds the case
 * summary on each change, and ai-help.js adds help under chat errors. One listener on their
 * container covers every button it will hold. showView() still applies the send lock.
 */
function delegateGoto(container, selector) {
  container.addEventListener("click", (event) => {
    const button = event.target && event.target.closest ? event.target.closest(selector) : null;
    if (!button || !container.contains(button) || button.disabled || button.getAttribute("aria-disabled") === "true") return;
    showView(button.dataset.goto);
  });
}
delegateGoto(byId("case-summary"), "[data-goto]");
delegateGoto(byId("agent-app"), ".cb-error-help [data-goto]");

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

// ---- Case summary --------------------------------------------------------------------
// On a narrow screen the summary folds to its title line, so the chat keeps its room. It starts
// folded there and open on a wide screen, where the stylesheet always shows it.

const narrowScreen = window.matchMedia("(max-width: 820px)");

function setSummaryExpanded(expanded) {
  byId("case-summary").dataset.expanded = String(expanded);
  const toggle = byId("case-summary-toggle");
  toggle.setAttribute("aria-expanded", String(expanded));
  toggle.setAttribute("aria-label", t(expanded ? "summary.hideLabel" : "summary.showLabel"));
  byId("case-summary-toggle-label").textContent = t(expanded ? "summary.hide" : "summary.show");
}

byId("case-summary-toggle").addEventListener("click", () => {
  setSummaryExpanded(byId("case-summary").dataset.expanded !== "true");
});
narrowScreen.addEventListener("change", (event) => setSummaryExpanded(!event.matches));

// ---- "Case updated" notice -------------------------------------------------------
// When the assistant (or the page) changes the case while the chat is showing, say so,
// because the case itself is on another page.

let toastTimer = null;
function showToast() {
  const target = caseView();
  byId("toast-text").textContent = target === "report" ? t("toast.ready") : t("toast.updated");
  byId("toast-view").textContent = target === "report" ? t("toast.viewReport") : t("toast.viewDetails");
  byId("toast-view").dataset.goto = target;
  byId("toast").hidden = false;
}
document.addEventListener("case-updated", () => {
  if (current !== "chat") return;
  showToast();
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
// Under the item, a line repeats the runtime's "In use" line (provider · model · key ending),
// which the runtime already masks to the key's last four characters.

const keyDot = byId("nav-key-dot");
const KEY_LABELS = { missing: "key.missing", ready: "key.ready", pending: "key.pending" };
// The runtime's words for "nothing set up yet", which the sidebar says in the visitor's language.
const NO_PROVIDER = new Set(["", "no key yet"]);

function syncKeyDot() {
  const badge = document.querySelector("#agent-app .ns-llmbadge");
  let state = "missing";
  if (badge && badge.classList.contains("real")) state = "ready";
  else if (badge && badge.classList.contains("pending")) state = "pending";
  keyDot.dataset.state = state;
  keyDot.setAttribute("aria-label", t(KEY_LABELS[state]));
}

function syncProviderLine() {
  const inUse = byId("ns-in-use");
  const text = inUse ? inUse.textContent.trim().replace(/^In use:\s*/, "") : "";
  const line = byId("nav-ai-provider");
  const shown = NO_PROVIDER.has(text) ? t("nav.noAi") : text;
  if (line.textContent !== shown) line.textContent = shown;
}

function syncAiStatus() {
  syncKeyDot();
  syncProviderLine();
}

new MutationObserver(syncAiStatus).observe(byId("agent-app"), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class"] });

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

// ---- Start -----------------------------------------------------------------------
// Write the static text in the visitor's language, then open the page named in the address,
// such as #report. Otherwise start in the chat.

function start() {
  if (i18n) {
    i18n.applyTranslations(document);
    root.lang = i18n.getLanguage();
    languageToggleLabel();
  }
  applyTheme(savedTheme() || "dark", false);
  setSummaryExpanded(!narrowScreen.matches);
  syncAiStatus();
  const first = location.hash.slice(1);
  showView(VIEWS[first] ? first : "chat", { focus: false });
}

import("./i18n.js").then(
  (module) => { i18n = module; },
  (error) => console.error("Civic Bridge could not load its translations", error),
).then(start);
