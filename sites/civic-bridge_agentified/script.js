// Civic Bridge page script.
//
// One App instance holds all page state. The page's own form and buttons call its
// methods, and the assistant calls the same methods through site-actions.js, so both
// follow one set of rules. Operations refuse bad input by returning {ok: false, reason,
// field} and change nothing; they throw only on unexpected failures.
//
// Privacy: the draft lives in memory in this tab. Nothing is written to storage. A report
// leaves this page only when the visitor approves sharing it with one of the demo desks in
// desks.js, and then only the fields in reportForDesk() go, to that desk and no other.

import {
  EMERGENCY,
  SCAM_TYPES,
  PAYMENT_METHODS,
  CHANNELS,
  EVIDENCE,
  RESOURCES,
  STEPS,
  LAST_CHECKED,
} from "./data.js";
import { DESKS, deskById } from "./desks.js";
import { IframeChannel } from "./desk-transport.js";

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
    // What was shared with each desk: {desk id: {reference, sentAt, draftVersion, statusLabel, note}}.
    this.shares = {};
    this.channel = null;
    // Makes a submission id that is stable for one draft version in this tab, so a retry after an
    // unknown outcome cannot create a duplicate at the desk.
    this.nonce = Math.random().toString(36).slice(2, 10).padEnd(8, "0");
  }

  /** Use another way to reach the desks. Tests pass a fake here. */
  setChannel(channel) {
    this.channel = channel;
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
      resources: step.resources
        .map((id) => RESOURCES.find((r) => r.id === id))
        .filter(Boolean)
        .map(({ name, url, confirmed }) => ({ name, url, confirmed })),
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
      referenceLastChecked: LAST_CHECKED,
      sharedWith: this.sharesSummary(),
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

  /** Clear the draft, the evidence list and the record of what was shared. */
  clearDraft() {
    this.draft = emptyDraft();
    this.evidence = new Set();
    this.shares = {};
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

  /** The read-only check that sharing runs first: is the report complete? Changes nothing. */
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

  // ---- Sharing with the demo desks -------------------------------------------

  /** A summary of what was shared, for the state and the assistant. Holds no report text. */
  sharesSummary() {
    return Object.entries(this.shares).map(([id, share]) => ({
      desk: id,
      deskName: (deskById(id) || {}).name || id,
      reference: share.reference,
      sharedAt: share.sentAt,
      statusLabel: share.statusLabel || "Received",
      note: share.note || "",
    }));
  }

  /** The desks the visitor can share with, and what was already shared. Changes nothing. */
  listDesks() {
    return DESKS.map((desk) => {
      const share = this.shares[desk.id];
      return {
        id: desk.id,
        name: desk.name,
        role: desk.role,
        purpose: desk.purpose,
        pageUrl: desk.pageUrl,
        shared: share
          ? { reference: share.reference, sharedAt: share.sentAt, statusLabel: share.statusLabel || "Received", note: share.note || "" }
          : null,
      };
    });
  }

  /** The fields a desk receives. Nothing else leaves this page. */
  reportForDesk() {
    const d = this.draft;
    return {
      scamType: d.scamType,
      incidentDate: d.incidentDate,
      amountIdr: d.amountIdr,
      paymentMethod: d.paymentMethod,
      channel: d.channel,
      scammerIds: d.scammerIds.trim(),
      narrative: d.narrative.trim(),
    };
  }

  /**
   * The read-only check that sharing runs first. Changes nothing and contacts no one.
   * Refuses an unknown desk, a report with missing details, a draft that changed since the visitor
   * reviewed it, and a version that was already shared with that desk.
   */
  checkShare(deskId, expectedVersion) {
    const desk = deskById(deskId);
    if (!desk) return refuse("That desk is not one Civic Bridge can share with.", "desk");
    const complete = this.checkSubmit();
    if (!complete.ok) return complete;
    if (expectedVersion !== this.version) {
      return refuse("The draft changed since you reviewed it. Review it again.", "expectedVersion");
    }
    const prior = this.shares[deskId];
    if (prior && prior.draftVersion === this.version) {
      return refuse(`This report was already shared with ${desk.name} (reference ${prior.reference}).`, "desk");
    }
    return { ok: true, desk };
  }

  #channelFor() {
    if (!this.channel) this.channel = new IframeChannel(this.doc);
    return this.channel;
  }

  /**
   * Share the report with one desk. The visitor has approved this exact content before it runs.
   * A request that gets no answer is reported as an unknown outcome and is not repeated here.
   */
  async shareReport({ desk, expectedVersion }) {
    const check = this.checkShare(desk, expectedVersion);
    if (!check.ok) return check;
    const target = check.desk;
    const versionAtSend = this.version;
    const submissionId = `cb-${target.id}-v${versionAtSend}-${this.nonce}`;
    const reply = await this.#channelFor().request(target, "submit", {
      submissionId,
      report: this.reportForDesk(),
    });
    if (!reply || !reply.ok) {
      const failure = {
        ok: false,
        reason: (reply && reply.reason) || `${target.name} did not accept the report.`,
        field: (reply && reply.field) || "desk",
      };
      if (reply && reply.unknown) failure.unknown = true;
      this.#deskMessage(failure.reason, true);
      return failure;
    }
    this.shares[target.id] = {
      reference: reply.reference,
      sentAt: new Date().toISOString(),
      draftVersion: versionAtSend,
      statusLabel: "Received",
      note: "",
    };
    this.render();
    this.#announce("case-shared", { desk: target.id, reference: reply.reference });
    this.#deskMessage(`Shared with ${target.name}. Reference ${reply.reference}.`, false);
    return {
      ok: true,
      desk: target.id,
      deskName: target.name,
      reference: reply.reference,
      statusLabel: "Received",
      duplicate: Boolean(reply.duplicate),
      notice: `Shared with ${target.name}, a fictional demonstration desk. No real agency or bank received it.`,
    };
  }

  /** Ask a desk for the current status of the report shared with it. Sends no report content. */
  async checkShareStatus(deskId) {
    const target = deskById(deskId);
    if (!target) return refuse("That desk is not one Civic Bridge can share with.", "desk");
    const share = this.shares[deskId];
    if (!share) return refuse(`Nothing has been shared with ${target.name} yet.`, "desk");
    const reply = await this.#channelFor().request(target, "status", { reference: share.reference });
    if (!reply || !reply.ok) {
      const reason = (reply && reply.reason) || `${target.name} did not answer.`;
      this.#deskMessage(reason, true);
      return { ok: false, reason, field: (reply && reply.field) || "desk" };
    }
    share.statusLabel = reply.statusLabel;
    share.note = reply.note || "";
    share.updatedAt = reply.updatedAt;
    this.render();
    this.#deskMessage(`${target.name}: ${reply.statusLabel}.`, false);
    return {
      ok: true,
      desk: target.id,
      deskName: target.name,
      reference: share.reference,
      statusLabel: reply.statusLabel,
      note: reply.note || "",
      updatedAt: reply.updatedAt,
    };
  }

  #deskMessage(text, isError) {
    const node = this.doc && this.doc.getElementById ? this.doc.getElementById("desk-msg") : null;
    if (!node) return;
    node.textContent = text;
    node.setAttribute("data-error", String(isError));
  }
  #bump() {
    this.version += 1;
    this.render();
    // Tell the page shell, so it can say the case changed while another page is showing.
    this.#announce("case-updated", { version: this.version });
  }

  /** Send an event to the page shell. Does nothing where there is no real document, as in tests. */
  #announce(name, detail) {
    if (this.doc && typeof this.doc.dispatchEvent === "function" && typeof CustomEvent === "function") {
      this.doc.dispatchEvent(new CustomEvent(name, { detail }));
    }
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
    const done = 4 - missing.length;
    const bar = byId("progress-bar");
    if (bar) bar.setAttribute("value", String(done));
    const barLabel = byId("progress-label");
    if (barLabel) {
      barLabel.textContent = done === 4 ? "Case ready" : `${done}/4 details`;
    }
    const navCount = byId("nav-count");
    if (navCount) navCount.textContent = `${done}/4`;
    const navDot = byId("nav-report-dot");
    if (navDot) navDot.setAttribute("data-ready", String(done === 4));
    const note = byId("submit-note");
    note.textContent = missing.length === 0
      ? "Ready. Share it with a desk, or copy it."
      : `Still needed: ${missing.map((m) => ({ scamType: "scam type", incidentDate: "date", paymentMethod: "payment method", narrative: "what happened" })[m]).join(", ")}. Add them on the Details page, or tell the assistant.`;

    this.#renderDesks(byId("desk-list"), missing.length === 0);
  }

  /** Draw one card per desk on the Send page. */
  #renderDesks(container, complete) {
    if (!container) return;
    container.replaceChildren();
    for (const desk of DESKS) {
      const share = this.shares[desk.id];
      const card = this.#el("div", { class: "desk-card", "data-desk": desk.id });
      const head = this.#el("div", { class: "desk-head" });
      head.appendChild(this.#el("strong", {}, desk.name));
      head.appendChild(this.#el("span", { class: "desk-role" }, desk.role));
      card.appendChild(head);
      card.appendChild(this.#el("p", { class: "desk-purpose" }, desk.purpose));
      if (share) {
        const line = this.#el("p", { class: "desk-state", "data-shared": "true" });
        line.appendChild(this.#el("strong", {}, `Reference ${share.reference}`));
        line.appendChild(this.#el("span", {}, ` · ${share.statusLabel || "Received"}`));
        card.appendChild(line);
        if (share.note) card.appendChild(this.#el("p", { class: "desk-note" }, `Note from the desk: ${share.note}`));
      } else {
        card.appendChild(this.#el("p", { class: "desk-state", "data-shared": "false" }, complete ? "Not shared yet." : "Complete your details to share."));
      }
      const actions = this.#el("div", { class: "actions" });
      const shareBtn = this.#el("button", { type: "button", class: "button primary", "data-share": desk.id }, share ? "Share again…" : "Share report…");
      actions.appendChild(shareBtn);
      if (share) actions.appendChild(this.#el("button", { type: "button", class: "button", "data-status": desk.id }, "Check status"));
      actions.appendChild(this.#el("a", { class: "button quiet", href: desk.pageUrl, target: "_blank", rel: "noopener noreferrer" }, "Open the desk's page"));
      card.appendChild(actions);
      container.appendChild(card);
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

    // The desk cards: "Share report" asks the shell to show the approval card, which lives in
    // site.js with the assistant's own, so both use the same words. "Check status" asks the desk.
    byId("desk-list").addEventListener("click", async (event) => {
      const button = event.target && event.target.closest ? event.target.closest("button") : null;
      if (!button) return;
      const shareId = button.getAttribute("data-share");
      const statusId = button.getAttribute("data-status");
      if (shareId) {
        const check = this.checkSubmit();
        if (!check.ok) {
          this.#status(check.reason, true);
          this.#announce("case-incomplete", { field: check.field, reason: check.reason });
          return;
        }
        this.#announce("share-requested", { desk: shareId });
      } else if (statusId) {
        button.disabled = true;
        await this.checkShareStatus(statusId);
        button.disabled = false;
      }
    });
    // The role pages embed each desk's admin page. Only the address is set here: the shell loads
    // a frame when the visitor opens that role, so nothing contacts a desk before they choose to.
    for (const desk of DESKS) {
      const frame = byId(`role-frame-${desk.id}`);
      if (frame) frame.setAttribute("data-src", desk.adminUrl);
    }

    this.render();
  }
}

if (typeof document !== "undefined" && document.getElementById("steps-list")) {
  App.page = new App(document);
  App.page.mount();
}

