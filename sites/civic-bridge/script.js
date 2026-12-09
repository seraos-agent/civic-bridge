// Civic Bridge page script.
//
// One App instance holds all page state. The page's own form and buttons call its
// methods, and the assistant calls the same methods through site-actions.js, so both
// follow one set of rules. Operations refuse bad input by returning {ok: false, reason,
// field} and change nothing; they throw only on unexpected failures.
//
// Privacy: the draft lives in memory in this tab. Nothing is written to storage and
// nothing is sent anywhere.

import {
  EMERGENCY,
  SCAM_TYPES,
  PAYMENT_METHODS,
  CHANNELS,
  EVIDENCE,
  RESOURCES,
  STEPS,
  LIMITS,
  LAST_CHECKED,
} from "./data.js";

const DRAFT_FIELDS = [
  "scamType",
  "incidentDate",
  "amountIdr",
  "paymentMethod",
  "channel",
  "scammerIds",
  "narrative",
];
const MAX_AMOUNT_IDR = 1e13;
const MAX_SCAMMER_IDS = 500;
const MAX_NARRATIVE = 2000;
const MIN_NARRATIVE = 30;

function emptyDraft() {
  return {
    scamType: "",
    incidentDate: "",
    amountIdr: null,
    paymentMethod: "",
    channel: "",
    scammerIds: "",
    narrative: "",
  };
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function isoDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function labelOf(list, id) {
  const found = list.find((item) => item.id === id);
  return found ? found.label : "";
}

function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

function refuse(reason, field) {
  return { ok: false, reason, field };
}

export class App {
  /** The single page instance, created when the page loads. */
  static page = null;

  constructor(doc) {
    this.doc = doc;
    this.draft = emptyDraft();
    this.evidence = new Set();
    this.version = 0;
    this.lastReceipt = null;
    this.submitCount = 0;
  }

  // ---- State -----------------------------------------------------------------

  /** Today's date from the clock, read each time so a tab left open past midnight stays correct. */
  today() {
    const now = new Date();
    return {
      date: isoDate(now),
      weekday: now.toLocaleDateString("en-US", { weekday: "short" }),
    };
  }

  /** Steps that apply to the current draft. */
  applicableSteps() {
    return STEPS.filter((step) => step.when(this.draft)).map((step, index) => ({
      number: index + 1,
      id: step.id,
      title: step.title,
      detail: step.detail,
      resources: step.resources.map((id) => RESOURCES.find((r) => r.id === id)).filter(Boolean),
    }));
  }

  /** Fields the report still needs before it can be submitted. */
  missingFields() {
    const missing = [];
    if (!this.draft.scamType) missing.push("scamType");
    if (!this.draft.incidentDate) missing.push("incidentDate");
    if (!this.draft.paymentMethod) missing.push("paymentMethod");
    if (this.draft.narrative.trim().length < MIN_NARRATIVE) missing.push("narrative");
    return missing;
  }

  /** A fresh plain-JSON copy of everything the page knows. Contains no one else's data. */
  getState() {
    const today = this.today();
    return {
      today: today.date,
      todayWeekday: today.weekday,
      version: this.version,
      draft: { ...this.draft },
      missingFields: this.missingFields(),
      evidence: EVIDENCE.map((item) => ({
        id: item.id,
        label: item.label,
        have: this.evidence.has(item.id),
      })),
      steps: this.applicableSteps(),
      emergency: EMERGENCY,
      resources: RESOURCES.map((r) => ({ ...r })),
      options: {
        scamTypes: SCAM_TYPES,
        paymentMethods: PAYMENT_METHODS.map(({ id, label }) => ({ id, label })),
        channels: CHANNELS,
      },
      limits: LIMITS,
      referenceLastChecked: LAST_CHECKED,
      lastReceipt: this.lastReceipt ? { ...this.lastReceipt } : null,
    };
  }

  // ---- Operations ------------------------------------------------------------

  /**
   * Change some draft fields. Checks every field before changing any.
   * Passing an empty string or null clears a field.
   */
  updateDraft(fields) {
    if (!fields || typeof fields !== "object") return refuse("Nothing to update.", "");
    const next = { ...this.draft };
    for (const [key, raw] of Object.entries(fields)) {
      if (!DRAFT_FIELDS.includes(key)) return refuse(`Unknown field: ${key}.`, key);
      const problem = this.#applyField(next, key, raw);
      if (problem) return problem;
    }
    const changed = DRAFT_FIELDS.some((key) => next[key] !== this.draft[key]);
    if (changed) {
      this.draft = next;
      this.#bump();
    }
    return { ok: true, version: this.version, missingFields: this.missingFields() };
  }

  #applyField(next, key, raw) {
    const blank = raw === "" || raw === null || raw === undefined;
    switch (key) {
      case "scamType":
        if (blank) { next.scamType = ""; return null; }
        if (!SCAM_TYPES.some((t) => t.id === raw)) return refuse("Choose one of the listed scam types.", key);
        next.scamType = raw;
        return null;
      case "paymentMethod":
        if (blank) { next.paymentMethod = ""; return null; }
        if (!PAYMENT_METHODS.some((m) => m.id === raw)) return refuse("Choose one of the listed payment methods.", key);
        next.paymentMethod = raw;
        return null;
      case "channel":
        if (blank) { next.channel = ""; return null; }
        if (!CHANNELS.some((c) => c.id === raw)) return refuse("Choose one of the listed channels.", key);
        next.channel = raw;
        return null;
      case "incidentDate": {
        if (blank) { next.incidentDate = ""; return null; }
        if (typeof raw !== "string" || !isRealDate(raw)) return refuse("Use a real date in YYYY-MM-DD form.", key);
        if (raw > this.today().date) return refuse("The date cannot be in the future.", key);
        next.incidentDate = raw;
        return null;
      }
      case "amountIdr": {
        if (blank) { next.amountIdr = null; return null; }
        const n = Number(raw);
        if (!Number.isInteger(n) || n < 0 || n > MAX_AMOUNT_IDR) return refuse("Enter a whole number of rupiah, zero or more.", key);
        next.amountIdr = n;
        return null;
      }
      case "scammerIds":
        if (typeof raw !== "string" && !blank) return refuse("Enter text.", key);
        if ((raw || "").length > MAX_SCAMMER_IDS) return refuse(`Keep this under ${MAX_SCAMMER_IDS} characters.`, key);
        next.scammerIds = raw || "";
        return null;
      case "narrative":
        if (typeof raw !== "string" && !blank) return refuse("Enter text.", key);
        if ((raw || "").length > MAX_NARRATIVE) return refuse(`Keep the account under ${MAX_NARRATIVE} characters.`, key);
        next.narrative = raw || "";
        return null;
      default:
        return refuse(`Unknown field: ${key}.`, key);
    }
  }

  /** Mark evidence items as held or not. `have` maps evidence id to true or false. */
  setEvidence(have) {
    if (!have || typeof have !== "object") return refuse("Nothing to update.", "");
    const ids = Object.keys(have);
    for (const id of ids) {
      if (!EVIDENCE.some((e) => e.id === id)) return refuse(`Unknown evidence item: ${id}.`, id);
      if (typeof have[id] !== "boolean") return refuse("Use true or false for each item.", id);
    }
    let changed = false;
    for (const id of ids) {
      const before = this.evidence.has(id);
      if (have[id] && !before) { this.evidence.add(id); changed = true; }
      if (!have[id] && before) { this.evidence.delete(id); changed = true; }
    }
    if (changed) this.#bump();
    return { ok: true, version: this.version };
  }

  /** Clear the draft, the evidence list and any receipt. */
  clearDraft() {
    this.draft = emptyDraft();
    this.evidence = new Set();
    this.lastReceipt = null;
    this.#bump();
    return { ok: true, version: this.version };
  }

  /** The report as plain text, ready to copy. Changes nothing. */
  generateReportText() {
    const d = this.draft;
    const amount =
      d.amountIdr === null ? "Not stated" : `IDR ${new Intl.NumberFormat("en-US").format(d.amountIdr)}`;
    const held = EVIDENCE.filter((e) => this.evidence.has(e.id)).map((e) => `- ${e.label}`);
    const lines = [
      "ONLINE SCAM REPORT (DRAFT)",
      `Prepared with Civic Bridge on ${this.today().date}. Independent tool, not an official form.`,
      "",
      `Type of scam: ${labelOf(SCAM_TYPES, d.scamType) || "Not stated"}`,
      `Date it happened: ${d.incidentDate || "Not stated"}`,
      `Amount lost: ${amount}`,
      `How I paid: ${labelOf(PAYMENT_METHODS, d.paymentMethod) || "Not stated"}`,
      `Where the scammer contacted me: ${labelOf(CHANNELS, d.channel) || "Not stated"}`,
      `Scammer's account, number or profile: ${d.scammerIds.trim() || "Not stated"}`,
      "",
      "What happened:",
      d.narrative.trim() || "Not stated",
      "",
      "Evidence I have:",
      ...(held.length ? held : ["- None marked yet"]),
    ];
    return lines.join("\n");
  }

  /** The read-only check that submitting runs first. Changes nothing. */
  checkSubmit() {
    const missing = this.missingFields();
    if (missing.length === 0) return { ok: true };
    const first = missing[0];
    const reasons = {
      scamType: "Choose the type of scam first.",
      incidentDate: "Add the date it happened first.",
      paymentMethod: "Say how you paid, or that you have not sent money.",
      narrative: `Describe what happened in at least ${MIN_NARRATIVE} characters.`,
    };
    return { ...refuse(reasons[first], first), missingFields: missing };
  }

  /**
   * Demonstration only: records a reference number in this tab. Nothing is sent.
   * Refuses when the draft changed since the visitor saw it.
   */
  submitDemoReport({ expectedVersion }) {
    const check = this.checkSubmit();
    if (!check.ok) return check;
    if (expectedVersion !== this.version) {
      return refuse("The draft changed since you reviewed it. Review it again.", "expectedVersion");
    }
    this.submitCount += 1;
    const reference = `CB-${this.today().date.replaceAll("-", "")}-${String(this.submitCount).padStart(3, "0")}`;
    this.lastReceipt = {
      ok: true,
      reference,
      demoOnly: true,
      notice: "Demonstration only. Nothing was sent to the police, a bank or any agency.",
      scamType: labelOf(SCAM_TYPES, this.draft.scamType),
      incidentDate: this.draft.incidentDate,
    };
    this.#bump();
    return { ...this.lastReceipt };
  }

  #bump() {
    this.version += 1;
    this.render();
  }

  // ---- Rendering -------------------------------------------------------------

  /** Build an element with text. Never uses innerHTML, so user text cannot inject markup. */
  #el(tag, props = {}, text = "") {
    const node = this.doc.createElement(tag);
    for (const [k, v] of Object.entries(props)) node.setAttribute(k, v);
    if (text) node.textContent = text;
    return node;
  }

  #fill(select, options, placeholder) {
    select.textContent = "";
    select.appendChild(this.#el("option", { value: "" }, placeholder));
    for (const opt of options) select.appendChild(this.#el("option", { value: opt.id }, opt.label));
  }

  /** Redraw everything that is derived from state. Form inputs keep the caret. */
  render() {
    const doc = this.doc;
    if (!doc) return;
    const byId = (id) => doc.getElementById(id);
    if (!byId("steps-list")) return;

    this.#syncInputs();

    const stepsList = byId("steps-list");
    stepsList.textContent = "";
    for (const step of this.applicableSteps()) {
      const li = this.#el("li", { class: "step" });
      li.appendChild(this.#el("strong", {}, step.title));
      li.appendChild(this.#el("p", {}, step.detail));
      if (step.resources.length) {
        const links = this.#el("p", { class: "step-links" });
        step.resources.forEach((r, i) => {
          if (i > 0) links.appendChild(this.#el("span", { class: "sep" }, " · "));
          if (r.url) {
            links.appendChild(this.#el("a", { href: r.url, target: "_blank", rel: "noopener noreferrer" }, r.name));
          } else {
            links.appendChild(this.#el("span", {}, r.name));
          }
          if (!r.confirmed) links.appendChild(this.#el("span", { class: "unconfirmed" }, " (confirm address)"));
        });
        li.appendChild(links);
      }
      stepsList.appendChild(li);
    }

    const evidenceList = byId("evidence-list");
    evidenceList.textContent = "";
    for (const item of EVIDENCE) {
      const id = `ev-${item.id}`;
      const row = this.#el("div", { class: "check" });
      const box = this.#el("input", { type: "checkbox", id, "data-evidence": item.id });
      if (this.evidence.has(item.id)) box.setAttribute("checked", "");
      box.checked = this.evidence.has(item.id);
      row.appendChild(box);
      row.appendChild(this.#el("label", { for: id }, item.label));
      evidenceList.appendChild(row);
    }

    byId("report-preview").textContent = this.generateReportText();

    const missing = this.missingFields();
    const note = byId("submit-note");
    note.textContent = missing.length === 0
      ? "Ready. Submitting is a demonstration: nothing is sent."
      : `Still needed: ${missing.map((m) => ({ scamType: "scam type", incidentDate: "date", paymentMethod: "payment method", narrative: "what happened" })[m]).join(", ")}.`;

    const receipt = byId("receipt");
    receipt.textContent = "";
    if (this.lastReceipt) {
      receipt.hidden = false;
      receipt.appendChild(this.#el("strong", {}, `Reference ${this.lastReceipt.reference}`));
      receipt.appendChild(this.#el("p", {}, this.lastReceipt.notice));
    } else {
      receipt.hidden = true;
    }
  }

  #syncInputs() {
    const set = (id, value) => {
      const node = this.doc.getElementById(id);
      if (node && node.value !== value) node.value = value;
    };
    set("scam-type", this.draft.scamType);
    set("incident-date", this.draft.incidentDate);
    set("amount", this.draft.amountIdr === null ? "" : String(this.draft.amountIdr));
    set("payment-method", this.draft.paymentMethod);
    set("channel", this.draft.channel);
    set("scammer-ids", this.draft.scammerIds);
    set("narrative", this.draft.narrative);
  }

  #status(message, isError = false) {
    const node = this.doc.getElementById("form-status");
    if (!node) return;
    node.textContent = message;
    node.setAttribute("data-error", isError ? "true" : "false");
  }

  // ---- Page wiring -----------------------------------------------------------

  /** Fill the selects, attach handlers and draw the page. Safe to call once. */
  mount() {
    const doc = this.doc;
    const byId = (id) => doc.getElementById(id);

    this.#fill(byId("scam-type"), SCAM_TYPES, "Choose…");
    this.#fill(byId("payment-method"), PAYMENT_METHODS, "Choose…");
    this.#fill(byId("channel"), CHANNELS, "Choose…");
    byId("incident-date").setAttribute("max", this.today().date);

    const bindField = (id, key, parse = (v) => v) => {
      const node = byId(id);
      const handler = () => {
        const result = this.updateDraft({ [key]: parse(node.value) });
        if (!result.ok) {
          this.#status(result.reason, true);
          node.setAttribute("aria-invalid", "true");
        } else {
          this.#status("");
          node.removeAttribute("aria-invalid");
        }
      };
      node.addEventListener("input", handler);
      node.addEventListener("change", handler);
    };
    bindField("scam-type", "scamType");
    bindField("incident-date", "incidentDate");
    bindField("amount", "amountIdr");
    bindField("payment-method", "paymentMethod");
    bindField("channel", "channel");
    bindField("scammer-ids", "scammerIds");
    bindField("narrative", "narrative");

    byId("evidence-list").addEventListener("change", (event) => {
      const id = event.target && event.target.getAttribute && event.target.getAttribute("data-evidence");
      if (id) this.setEvidence({ [id]: Boolean(event.target.checked) });
    });

    byId("copy-report").addEventListener("click", async () => {
      const text = this.generateReportText();
      try {
        await navigator.clipboard.writeText(text);
        this.#status("Report copied.");
      } catch {
        this.#status("Copy is blocked in this browser. Select the text and copy it by hand.", true);
      }
    });

    byId("clear-draft").addEventListener("click", () => {
      this.clearDraft();
      this.#status("Draft cleared.");
    });

    byId("submit-report").addEventListener("click", async () => {
      const check = this.checkSubmit();
      if (!check.ok) {
        this.#status(check.reason, true);
        return;
      }
      const version = this.version;
      const confirmed = await this.confirmSubmit();
      if (!confirmed) {
        this.#status("Nothing was submitted.");
        return;
      }
      const result = this.submitDemoReport({ expectedVersion: version });
      if (result.ok) this.#status(`Demo report recorded: ${result.reference}.`);
      else this.#status(result.reason, true);
    });

    this.render();
  }

  /** Ask the visitor to confirm the demo submission. Uses the page's dialog when the browser has one. */
  confirmSubmit() {
    const dialog = this.doc.getElementById("confirm-dialog");
    if (!dialog || typeof dialog.showModal !== "function") {
      return Promise.resolve(globalThis.confirm ? globalThis.confirm("Submit this demonstration report? Nothing will be sent.") : true);
    }
    return new Promise((resolve) => {
      const done = () => {
        dialog.removeEventListener("close", done);
        resolve(dialog.returnValue === "yes");
      };
      dialog.addEventListener("close", done);
      dialog.returnValue = "no";
      dialog.showModal();
    });
  }
}

if (typeof document !== "undefined" && document.getElementById("steps-list")) {
  App.page = new App(document);
  App.page.mount();
}
