// Civic Bridge page state, validation, rendering and report sharing.
// Draft data stays in this tab. Only reportForDesk() output leaves after approval.
// Every visitor-facing string comes from i18n.js in the active language. Ids, payload field
// names and enum ids never change with the language.
import {
  EMERGENCY, INCIDENT_KINDS, SCAM_TYPES, THEFT_TYPES, PAYMENT_METHODS, CHANNELS,
  EVIDENCE, evidenceForDraft, RESOURCES, STEPS, LAST_CHECKED,
} from "./data.js";
import { DESKS, deskById, deskEligibility } from "./desks.js";
import { listPartners } from "./partners.js";
import { IframeChannel } from "./desk-transport.js";
import { t, getLanguage, formatIdr, formatDate } from "./i18n.js";

const DRAFT_FIELDS = [
  "incidentKind", "scamType", "incidentDate", "amountIdr", "paymentMethod", "channel",
  "scammerIds", "theftType", "incidentLocation", "propertyDescription", "identifiers",
  "suspectOrWitness", "estimatedValueIdr", "financialAccessAtRisk", "narrative",
];
const SCAM_FIELDS = ["scamType", "amountIdr", "paymentMethod", "channel", "scammerIds"];
const THEFT_FIELDS = ["theftType", "incidentLocation", "propertyDescription", "identifiers", "suspectOrWitness", "estimatedValueIdr", "financialAccessAtRisk"];
const MAX_IDR = 1e13;
const MIN_NARRATIVE = 30;
const MAX_NARRATIVE = 2000;
const TEXT_LIMITS = { scammerIds: 500, incidentLocation: 300, propertyDescription: 1000, identifiers: 500, suspectOrWitness: 500 };
// The case summary on the chat page shows a value only for these fields. Everything else the
// visitor typed (narrative, location, identifiers) stays off the chat page, which may be on
// a shared screen.
const SUMMARY_VALUE_FIELDS = new Set(["incidentKind", "scamType", "theftType", "incidentDate"]);

function emptyDraft() {
  return {
    incidentKind: "", scamType: "", incidentDate: "", amountIdr: null,
    paymentMethod: "", channel: "", scammerIds: "", theftType: "",
    incidentLocation: "", propertyDescription: "", identifiers: "",
    suspectOrWitness: "", estimatedValueIdr: null, financialAccessAtRisk: false,
    narrative: "",
  };
}
const pad = (n) => String(n).padStart(2, "0");
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const labelOf = (list, id) => (list.find((item) => item.id === id) || {}).label || "";
const sentenceCase = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const fieldNames = (fields) => fields.map((field) => t(`field.${field}`)).join(", ");
function isRealDate(text) {
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}
const refuse = (reason, field) => ({ ok: false, reason, field });

export class App {
  static page = null;

  constructor(doc) {
    this.doc = doc;
    this.draft = emptyDraft();
    this.evidence = new Set();
    this.version = 0;
    this.shares = {};
    this.channel = null;
    this.summarySignature = "";
    this.nonce = Math.random().toString(36).slice(2, 10).padEnd(8, "0");
  }

  setChannel(channel) { this.channel = channel; }
  today() {
    const now = new Date();
    return { date: isoDate(now), weekday: now.toLocaleDateString("en-US", { weekday: "short" }) };
  }

  applicableSteps() {
    return STEPS.filter((step) => step.when(this.draft)).map((step, index) => ({
      number: index + 1, id: step.id, title: step.title, detail: step.detail,
      resources: step.resources.map((id) => RESOURCES.find((r) => r.id === id)).filter(Boolean)
        .map(({ name, url, confirmed }) => ({ name, url, confirmed })),
    }));
  }

  requiredFields() {
    if (this.draft.incidentKind === "online_scam") {
      return ["incidentKind", "scamType", "incidentDate", "paymentMethod", "narrative"];
    }
    if (this.draft.incidentKind === "physical_theft") {
      return ["incidentKind", "theftType", "incidentDate", "incidentLocation", "propertyDescription", "narrative"];
    }
    return ["incidentKind"];
  }

  missingFields() {
    return this.requiredFields().filter((field) => {
      if (field === "narrative") return this.draft.narrative.trim().length < MIN_NARRATIVE;
      return typeof this.draft[field] === "string" ? !this.draft[field].trim() : this.draft[field] === null;
    });
  }

  getState() {
    const today = this.today();
    const required = this.requiredFields();
    const missing = this.missingFields();
    return {
      today: today.date, todayWeekday: today.weekday, version: this.version,
      draft: { ...this.draft }, missingFields: missing,
      requiredFieldCount: required.length, completedFieldCount: required.length - missing.length,
      evidence: evidenceForDraft(this.draft).map((item) => ({ ...item, have: this.evidence.has(item.id) })),
      steps: this.applicableSteps(), emergency: EMERGENCY, referenceLastChecked: LAST_CHECKED,
      stationFinder: {
        // The page name as the visitor sees it in the sidebar, so the assistant can point there.
        page: t("view.steps"),
        input: "city or district only",
        privacy: "Civic Bridge does not read coordinates or send the area to the AI or a demo desk. A map search leaves the site only after the visitor clicks.",
        warning: "Map results are approximate; verify the office, service and reporting location through official Polri channels.",
      },
      sharedWith: this.sharesSummary(),
    };
  }

  updateDraft(fields) {
    if (!fields || typeof fields !== "object" || Array.isArray(fields)) return refuse(t("refuse.nothing"), "");
    const next = { ...this.draft };
    const entries = Object.entries(fields);
    for (const [key] of entries) if (!DRAFT_FIELDS.includes(key)) return refuse(t("refuse.unknownField", { field: key }), key);
    const ordered = entries.sort(([a], [b]) => (a === "incidentKind" ? -1 : b === "incidentKind" ? 1 : 0));
    for (const [key, raw] of ordered) {
      const problem = this.#applyField(next, key, raw);
      if (problem) return problem;
    }
    const switchedKind = next.incidentKind !== this.draft.incidentKind;
    this.#clearIncompatible(next);
    const changed = DRAFT_FIELDS.some((key) => next[key] !== this.draft[key]);
    if (changed) {
      this.draft = next;
      if (switchedKind) this.evidence = new Set();
      this.#bump();
    }
    return { ok: true, version: this.version, missingFields: this.missingFields() };
  }

  #clearIncompatible(next) {
    if (next.incidentKind === "online_scam") {
      for (const field of THEFT_FIELDS) next[field] = field === "financialAccessAtRisk" ? false : field === "estimatedValueIdr" ? null : "";
    } else if (next.incidentKind === "physical_theft") {
      for (const field of SCAM_FIELDS) next[field] = field === "amountIdr" ? null : "";
    } else {
      for (const field of [...SCAM_FIELDS, ...THEFT_FIELDS]) next[field] = ["amountIdr", "estimatedValueIdr"].includes(field) ? null : field === "financialAccessAtRisk" ? false : "";
    }
  }

  #applyField(next, key, raw) {
    const blank = raw === "" || raw === null || raw === undefined;
    const known = (list) => list.some((item) => item.id === raw);
    if (key === "incidentKind") {
      if (blank) { next.incidentKind = ""; return null; }
      if (!known(INCIDENT_KINDS)) return refuse(t("refuse.kind"), key);
      next.incidentKind = raw; return null;
    }
    if (key === "scamType") {
      if (blank) { next.scamType = ""; return null; }
      if (!known(SCAM_TYPES)) return refuse(t("refuse.scamType"), key);
      next.scamType = raw; return null;
    }
    if (key === "theftType") {
      if (blank) { next.theftType = ""; return null; }
      if (!known(THEFT_TYPES)) return refuse(t("refuse.theftType"), key);
      next.theftType = raw; return null;
    }
    if (key === "paymentMethod") {
      if (blank) { next.paymentMethod = ""; return null; }
      if (!known(PAYMENT_METHODS)) return refuse(t("refuse.payment"), key);
      next.paymentMethod = raw; return null;
    }
    if (key === "channel") {
      if (blank) { next.channel = ""; return null; }
      if (!known(CHANNELS)) return refuse(t("refuse.channel"), key);
      next.channel = raw; return null;
    }
    if (key === "incidentDate") {
      if (blank) { next.incidentDate = ""; return null; }
      if (!isRealDate(raw)) return refuse(t("refuse.date"), key);
      if (raw > this.today().date) return refuse(t("refuse.future"), key);
      next.incidentDate = raw; return null;
    }
    if (key === "amountIdr" || key === "estimatedValueIdr") {
      if (blank) { next[key] = null; return null; }
      const value = Number(raw);
      if (!Number.isInteger(value) || value < 0 || value > MAX_IDR) return refuse(t("refuse.amount"), key);
      next[key] = value; return null;
    }
    if (key === "financialAccessAtRisk") {
      if (typeof raw !== "boolean") return refuse(t("refuse.boolean"), key);
      next.financialAccessAtRisk = raw; return null;
    }
    if (key === "narrative") {
      if (typeof raw !== "string" && !blank) return refuse(t("refuse.text"), key);
      if ((raw || "").length > MAX_NARRATIVE) return refuse(t("refuse.narrativeLength", { max: MAX_NARRATIVE }), key);
      next.narrative = raw || ""; return null;
    }
    if (Object.hasOwn(TEXT_LIMITS, key)) {
      if (typeof raw !== "string" && !blank) return refuse(t("refuse.text"), key);
      if ((raw || "").length > TEXT_LIMITS[key]) return refuse(t("refuse.textLength", { max: TEXT_LIMITS[key] }), key);
      next[key] = raw || ""; return null;
    }
    return refuse(t("refuse.unknownField", { field: key }), key);
  }

  setEvidence(have) {
    if (!have || typeof have !== "object" || Array.isArray(have)) return refuse(t("refuse.nothing"), "");
    const active = evidenceForDraft(this.draft);
    for (const [id, value] of Object.entries(have)) {
      if (!EVIDENCE.some((item) => item.id === id)) return refuse(t("refuse.unknownEvidence", { id }), id);
      if (!active.some((item) => item.id === id)) return refuse(t("refuse.evidenceKind"), id);
      if (typeof value !== "boolean") return refuse(t("refuse.evidenceBoolean"), id);
    }
    let changed = false;
    for (const [id, value] of Object.entries(have)) {
      if (value && !this.evidence.has(id)) { this.evidence.add(id); changed = true; }
      if (!value && this.evidence.has(id)) { this.evidence.delete(id); changed = true; }
    }
    if (changed) this.#bump();
    return { ok: true, version: this.version };
  }

  clearDraft() {
    this.draft = emptyDraft(); this.evidence = new Set(); this.shares = {}; this.#bump();
    return { ok: true, version: this.version };
  }

  generateReportText() {
    const d = this.draft;
    const none = t("text.notStated");
    const line = (key, value) => `${t(key)}: ${value || none}`;
    const held = evidenceForDraft(d).filter((item) => this.evidence.has(item.id)).map((item) => `- ${item.label}`);
    const base = [t("text.prepared", { date: this.today().date }), ""];
    if (d.incidentKind === "physical_theft") {
      const value = d.estimatedValueIdr === null ? none : formatIdr(d.estimatedValueIdr);
      return [t("text.theftTitle"), ...base,
        line("text.theftType", labelOf(THEFT_TYPES, d.theftType)),
        line("text.date", d.incidentDate),
        line("text.location", d.incidentLocation.trim()),
        line("text.property", d.propertyDescription.trim()),
        line("text.identifiers", d.identifiers.trim()),
        line("text.suspect", d.suspectOrWitness.trim()),
        line("text.value", value),
        line("text.financialRisk", d.financialAccessAtRisk ? t("text.yes") : t("text.no")),
        "", t("text.whatHappened"), d.narrative.trim() || none, "",
        t("text.theftEvidence"), ...(held.length ? held : [t("text.noneMarked")]),
      ].join("\n");
    }
    const amount = d.amountIdr === null ? none : formatIdr(d.amountIdr);
    return [t("text.scamTitle"), ...base,
      line("text.scamType", labelOf(SCAM_TYPES, d.scamType)),
      line("text.date", d.incidentDate), line("text.amount", amount),
      line("text.howPaid", labelOf(PAYMENT_METHODS, d.paymentMethod)),
      line("text.channel", labelOf(CHANNELS, d.channel)),
      line("text.scammerIds", d.scammerIds.trim()),
      "", t("text.whatHappened"), d.narrative.trim() || none, "", t("text.scamEvidence"),
      ...(held.length ? held : [t("text.noneMarked")]),
    ].join("\n");
  }

  checkSubmit() {
    const missing = this.missingFields();
    if (!missing.length) return { ok: true };
    const reason = t(`missing.${missing[0]}`, { min: MIN_NARRATIVE });
    return { ...refuse(reason, missing[0]), missingFields: missing };
  }

  sharesSummary() {
    return Object.entries(this.shares).map(([id, share]) => ({
      desk: id, deskName: (deskById(id) || {}).name || id, reference: share.reference,
      sharedAt: share.sentAt, statusLabel: share.statusLabel || t("desk.received"), note: share.note || "",
    }));
  }

  listDesks() {
    return DESKS.map((desk) => {
      const share = this.shares[desk.id];
      const route = deskEligibility(desk.id, this.draft);
      return { id: desk.id, name: desk.name, role: desk.role, purpose: desk.purpose, pageUrl: desk.pageUrl,
        eligible: route.eligible, ineligibleReason: route.ineligibleReason,
        shared: share ? { reference: share.reference, sharedAt: share.sentAt, statusLabel: share.statusLabel || t("desk.received"), note: share.note || "" } : null };
    });
  }

  reportForDesk(deskId) {
    const d = this.draft;
    if (deskId === "generalpolice") {
      return {
        incidentKind: d.incidentKind, theftType: d.theftType, incidentDate: d.incidentDate,
        incidentLocation: d.incidentLocation.trim(), propertyDescription: d.propertyDescription.trim(),
        identifiers: d.identifiers.trim(), suspectOrWitness: d.suspectOrWitness.trim(),
        estimatedValueIdr: d.estimatedValueIdr, financialAccessAtRisk: d.financialAccessAtRisk,
        narrative: d.narrative.trim(),
      };
    }
    return {
      scamType: d.scamType, incidentDate: d.incidentDate, amountIdr: d.amountIdr,
      paymentMethod: d.paymentMethod, channel: d.channel, scammerIds: d.scammerIds.trim(),
      narrative: d.narrative.trim(),
    };
  }

  checkShare(deskId, expectedVersion) {
    const desk = deskById(deskId);
    if (!desk) return refuse(t("desk.unknownTarget"), "desk");
    const route = deskEligibility(deskId, this.draft);
    if (!route.eligible) return refuse(route.ineligibleReason, "desk");
    const complete = this.checkSubmit();
    if (!complete.ok) return complete;
    if (expectedVersion !== this.version) return refuse(t("desk.stale"), "expectedVersion");
    const prior = this.shares[deskId];
    if (prior && prior.draftVersion === this.version) return refuse(t("desk.alreadyShared", { desk: desk.name, reference: prior.reference }), "desk");
    return { ok: true, desk };
  }

  #channelFor() { if (!this.channel) this.channel = new IframeChannel(this.doc); return this.channel; }

  async shareReport({ desk, expectedVersion }) {
    const check = this.checkShare(desk, expectedVersion);
    if (!check.ok) return check;
    const target = check.desk;
    const versionAtSend = this.version;
    const submissionId = `cb-${target.id}-v${versionAtSend}-${this.nonce}`;
    const reply = await this.#channelFor().request(target, "submit", { submissionId, report: this.reportForDesk(target.id) });
    if (!reply || !reply.ok) {
      const failure = { ok: false, reason: (reply && reply.reason) || t("desk.notAccepted", { desk: target.name }), field: (reply && reply.field) || "desk" };
      if (reply && reply.unknown) failure.unknown = true;
      this.#deskMessage(failure.reason, true); return failure;
    }
    // An empty status label reads as "Received" in whichever language is active when shown.
    this.shares[target.id] = { reference: reply.reference, sentAt: new Date().toISOString(), draftVersion: versionAtSend, statusLabel: "", note: "" };
    this.render(); this.#announce("case-shared", { desk: target.id, reference: reply.reference });
    this.#deskMessage(t("desk.shared", { desk: target.name, reference: reply.reference }), false);
    return { ok: true, desk: target.id, deskName: target.name, reference: reply.reference, statusLabel: t("desk.received"), duplicate: Boolean(reply.duplicate), notice: t("desk.sharedNotice", { desk: target.name }) };
  }

  async checkShareStatus(deskId) {
    const target = deskById(deskId);
    if (!target) return refuse(t("desk.unknownTarget"), "desk");
    const share = this.shares[deskId];
    if (!share) return refuse(t("desk.nothingShared", { desk: target.name }), "desk");
    const reply = await this.#channelFor().request(target, "status", { reference: share.reference });
    if (!reply || !reply.ok) {
      const reason = (reply && reply.reason) || t("desk.noAnswer", { desk: target.name });
      this.#deskMessage(reason, true); return { ok: false, reason, field: (reply && reply.field) || "desk" };
    }
    Object.assign(share, { statusLabel: reply.statusLabel, note: reply.note || "", updatedAt: reply.updatedAt });
    this.render(); this.#deskMessage(`${target.name}: ${reply.statusLabel}.`, false);
    return { ok: true, desk: target.id, deskName: target.name, reference: share.reference, statusLabel: reply.statusLabel, note: reply.note || "", updatedAt: reply.updatedAt };
  }

  #deskMessage(text, isError) {
    const node = this.doc && this.doc.getElementById ? this.doc.getElementById("desk-msg") : null;
    if (node) { node.textContent = text; node.setAttribute("data-error", String(isError)); }
  }
  #bump() { this.version += 1; this.render(); this.#announce("case-updated", { version: this.version }); }
  #announce(name, detail) {
    if (this.doc && typeof this.doc.dispatchEvent === "function" && typeof CustomEvent === "function") this.doc.dispatchEvent(new CustomEvent(name, { detail }));
  }
  #el(tag, props = {}, text = "") {
    const node = this.doc.createElement(tag);
    for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
    if (text) node.textContent = text;
    return node;
  }
  #fill(select, options, placeholder) {
    if (!select) return;
    select.textContent = ""; select.appendChild(this.#el("option", { value: "" }, placeholder));
    for (const option of options) select.appendChild(this.#el("option", { value: option.id }, option.label));
  }
  #fillSelects() {
    const byId = (id) => this.doc.getElementById(id);
    const choose = t("select.choose");
    this.#fill(byId("incident-kind"), INCIDENT_KINDS, choose); this.#fill(byId("scam-type"), SCAM_TYPES, choose);
    this.#fill(byId("theft-type"), THEFT_TYPES, choose); this.#fill(byId("payment-method"), PAYMENT_METHODS, choose); this.#fill(byId("channel"), CHANNELS, choose);
  }

  /**
   * Show the page in the active language: the select options, then everything render() writes.
   * Rebuilding an option list clears its selection, and render() puts the draft's value back.
   */
  applyLanguage() {
    if (!this.doc || !this.doc.getElementById("steps-list")) return;
    this.#fillSelects();
    this.render();
  }

  render() {
    const doc = this.doc;
    if (!doc) return;
    const byId = (id) => doc.getElementById(id);
    if (!byId("steps-list")) return;
    this.#syncInputs();
    byId("scam-fields").hidden = this.draft.incidentKind !== "online_scam";
    byId("theft-fields").hidden = this.draft.incidentKind !== "physical_theft";

    const steps = byId("steps-list"); steps.textContent = "";
    for (const step of this.applicableSteps()) {
      const li = this.#el("li", { class: "step" });
      li.appendChild(this.#el("strong", {}, step.title)); li.appendChild(this.#el("p", {}, step.detail));
      if (step.resources.length) {
        const links = this.#el("p", { class: "step-links" });
        step.resources.forEach((resource, index) => {
          if (index) links.appendChild(this.#el("span", { class: "sep" }, " · "));
          links.appendChild(resource.url ? this.#el("a", { href: resource.url, target: "_blank", rel: "noopener noreferrer" }, resource.name) : this.#el("span", {}, resource.name));
          if (!resource.confirmed) links.appendChild(this.#el("span", { class: "unconfirmed" }, t("steps.unconfirmed")));
        });
        li.appendChild(links);
      }
      steps.appendChild(li);
    }

    const evidence = byId("evidence-list"); evidence.textContent = "";
    for (const item of evidenceForDraft(this.draft)) {
      const id = `ev-${item.id}`; const row = this.#el("div", { class: "check" });
      const box = this.#el("input", { type: "checkbox", id, "data-evidence": item.id });
      box.checked = this.evidence.has(item.id);
      row.appendChild(box); row.appendChild(this.#el("label", { for: id }, item.label)); evidence.appendChild(row);
    }
    byId("evidence-note").textContent = this.draft.incidentKind === "physical_theft" ? t("evidence.theftNote") : t("evidence.note");
    byId("report-preview").textContent = this.generateReportText();

    const required = this.requiredFields(); const missing = this.missingFields(); const done = required.length - missing.length;
    const ready = done === required.length;
    const bar = byId("progress-bar"); bar.setAttribute("max", String(required.length)); bar.setAttribute("value", String(done));
    byId("progress-label").textContent = ready ? t("progress.ready") : t("progress.count", { done, total: required.length });
    // Before the visitor says what happened, "0/1" means nothing, so the counters stay hidden.
    const started = Boolean(this.draft.incidentKind);
    byId("case-chip").hidden = !started;
    byId("nav-count").textContent = started ? `${done}/${required.length}` : "";
    byId("nav-report-dot").setAttribute("data-ready", String(ready));
    byId("submit-note").textContent = missing.length ? t("report.stillNeeded", { fields: fieldNames(missing) }) : t("report.ready");
    const reportShare = byId("report-share");
    reportShare.disabled = !ready;
    reportShare.setAttribute("aria-disabled", String(!ready));
    const sendNav = byId("nav-send");
    sendNav.disabled = !ready;
    sendNav.setAttribute("aria-disabled", String(!ready));
    const shareNote = byId("report-share-note");
    shareNote.hidden = ready;
    shareNote.textContent = missing.length ? t("report.shareNote", { fields: fieldNames(missing) }) : "";
    this.#renderDesks(byId("desk-list"), ready);
    this.#renderPartnerNotice(byId("partner-notice"), byId("partner-notice-list"));
    this.#renderCaseSummary(required, missing);
  }

  /** The value the case summary may show for a saved field, or "" to show its name only. */
  #summaryValue(field) {
    if (!SUMMARY_VALUE_FIELDS.has(field)) return "";
    if (field === "incidentKind") return labelOf(INCIDENT_KINDS, this.draft.incidentKind);
    if (field === "scamType") return labelOf(SCAM_TYPES, this.draft.scamType);
    if (field === "theftType") return labelOf(THEFT_TYPES, this.draft.theftType);
    return formatDate(this.draft.incidentDate);
  }

  /**
   * The live case summary above the chat: the case kind, each required field as saved or
   * missing, and the way to the Details and Send pages. The region is aria-live, so it is
   * rebuilt only when what it shows changes, not on every keystroke in the Details form.
   */
  #renderCaseSummary(required, missing) {
    const byId = (id) => this.doc.getElementById(id);
    const region = byId("case-summary");
    if (!region) return;
    const d = this.draft;
    const signature = JSON.stringify([getLanguage(), d.incidentKind, d.scamType, d.theftType, d.incidentDate, required, missing]);
    if (signature === this.summarySignature) return;
    this.summarySignature = signature;
    const title = byId("case-summary-title");
    const progress = byId("case-summary-progress");
    const body = byId("case-summary-body");
    const empty = !d.incidentKind;
    const ready = !empty && !missing.length;
    region.setAttribute("data-empty", String(empty));
    region.setAttribute("data-ready", String(ready));
    body.replaceChildren();
    if (empty) {
      title.textContent = t("summary.empty");
      progress.hidden = true;
      progress.textContent = "";
      const actions = this.#el("div", { class: "cs-actions" });
      actions.appendChild(this.#el("button", { type: "button", class: "button", "data-goto": "details" }, t("summary.fillDetails")));
      body.appendChild(actions);
      return;
    }
    const subtype = d.incidentKind === "online_scam" ? labelOf(SCAM_TYPES, d.scamType) : labelOf(THEFT_TYPES, d.theftType);
    title.textContent = [labelOf(INCIDENT_KINDS, d.incidentKind), subtype].filter(Boolean).join(" · ");
    const done = required.length - missing.length;
    progress.hidden = false;
    progress.textContent = `${done}/${required.length}`;
    progress.setAttribute("aria-label", t("summary.progress", { done, total: required.length }));

    const list = this.#el("ul", { class: "cs-fields" });
    for (const field of required) {
      const saved = !missing.includes(field);
      const chip = this.#el("li", { class: "cs-field", "data-field": field, "data-state": saved ? "saved" : "missing" });
      chip.appendChild(this.#el("span", { class: "cs-mark", "aria-hidden": "true" }, saved ? "✓" : "○"));
      const name = sentenceCase(t(`field.${field}`));
      const value = saved ? this.#summaryValue(field) : "";
      chip.appendChild(this.#el("span", { class: "cs-name" }, value ? `${name}: ${value}` : name));
      chip.appendChild(this.#el("span", { class: "visually-hidden" }, `, ${t(saved ? "summary.saved" : "summary.missing")}`));
      list.appendChild(chip);
    }
    body.appendChild(list);
    body.appendChild(this.#el("p", { class: "cs-hint" }, missing.length ? t("summary.stillNeeded", { fields: fieldNames(missing) }) : t("summary.ready")));

    const actions = this.#el("div", { class: "cs-actions" });
    actions.appendChild(this.#el("button", { type: "button", class: "button", "data-goto": "details" }, t("summary.viewDetails")));
    const send = this.#el("button", { type: "button", class: "button primary", "data-goto": "send", "aria-disabled": String(!ready) }, t("summary.send"));
    send.disabled = !ready;
    if (!ready) send.setAttribute("disabled", "");
    actions.appendChild(send);
    body.appendChild(actions);
  }

  #renderDesks(container, complete) {
    if (!container) return;
    container.replaceChildren();
    for (const desk of this.listDesks()) {
      const card = this.#el("div", { class: "desk-card", "data-desk": desk.id });
      const head = this.#el("div", { class: "desk-head" });
      head.appendChild(this.#el("strong", {}, desk.name)); head.appendChild(this.#el("span", { class: "desk-role" }, desk.role)); card.appendChild(head);
      card.appendChild(this.#el("p", { class: "desk-purpose" }, desk.purpose));
      if (desk.shared) {
        const line = this.#el("p", { class: "desk-state", "data-shared": "true" });
        line.appendChild(this.#el("strong", {}, t("desk.reference", { reference: desk.shared.reference }))); line.appendChild(this.#el("span", {}, ` · ${desk.shared.statusLabel}`)); card.appendChild(line);
        if (desk.shared.note) card.appendChild(this.#el("p", { class: "desk-note" }, t("desk.note", { note: desk.shared.note })));
      } else {
        const message = !desk.eligible ? desk.ineligibleReason : complete ? t("desk.notShared") : t("desk.complete");
        card.appendChild(this.#el("p", { class: "desk-state", "data-shared": "false" }, message));
      }
      const actions = this.#el("div", { class: "actions" });
      const button = this.#el("button", { type: "button", class: "button primary", "data-share": desk.id }, desk.shared ? t("desk.shareAgain") : t("desk.shareReport"));
      button.disabled = !desk.eligible || !complete;
      if (button.disabled) button.setAttribute("disabled", "");
      actions.appendChild(button);
      if (desk.shared) actions.appendChild(this.#el("button", { type: "button", class: "button", "data-status": desk.id }, t("desk.checkStatus")));
      actions.appendChild(this.#el("a", { class: "button quiet", href: desk.pageUrl, target: "_blank", rel: "noopener noreferrer" }, t("desk.openPage")));
      card.appendChild(actions); container.appendChild(card);
    }
  }

  #renderPartnerNotice(section, list) {
    if (!section || !list) return;
    const partners = listPartners();
    section.hidden = !partners.length;
    list.replaceChildren();
    for (const partner of partners) {
      const card = this.#el("div", { class: "partner-card", "data-partner": partner.id });
      card.appendChild(this.#el("strong", {}, partner.name));
      card.appendChild(this.#el("p", { class: "partner-purpose" }, partner.purpose));
      card.appendChild(this.#el("p", { class: "partner-independence" }, partner.independence));
      const actions = this.#el("div", { class: "actions" });
      actions.appendChild(this.#el("a", { class: "button quiet", href: partner.pageUrl, target: "_blank", rel: "noopener noreferrer" }, t("partner.openPage", { name: partner.name })));
      card.appendChild(actions);
      list.appendChild(card);
    }
  }

  #syncInputs() {
    const set = (id, value) => { const node = this.doc.getElementById(id); if (node && node.value !== value) node.value = value; };
    set("incident-kind", this.draft.incidentKind); set("scam-type", this.draft.scamType); set("theft-type", this.draft.theftType);
    set("incident-date", this.draft.incidentDate); set("amount", this.draft.amountIdr === null ? "" : String(this.draft.amountIdr));
    set("payment-method", this.draft.paymentMethod); set("channel", this.draft.channel); set("scammer-ids", this.draft.scammerIds);
    set("incident-location", this.draft.incidentLocation); set("property-description", this.draft.propertyDescription);
    set("identifiers", this.draft.identifiers); set("suspect-witness", this.draft.suspectOrWitness);
    set("estimated-value", this.draft.estimatedValueIdr === null ? "" : String(this.draft.estimatedValueIdr));
    const risk = this.doc.getElementById("financial-risk"); if (risk) risk.checked = this.draft.financialAccessAtRisk;
    set("narrative", this.draft.narrative);
  }

  #status(message, isError = false) {
    const node = this.doc.getElementById("form-status");
    if (node) { node.textContent = message; node.setAttribute("data-error", String(isError)); }
  }

  mount() {
    const byId = (id) => this.doc.getElementById(id);
    this.#fillSelects();
    byId("incident-date").setAttribute("max", this.today().date);
    const bind = (id, key, read = (node) => node.value) => {
      const node = byId(id); const handler = () => {
        const result = this.updateDraft({ [key]: read(node) });
        if (!result.ok) { this.#status(result.reason, true); node.setAttribute("aria-invalid", "true"); }
        else { this.#status(""); node.removeAttribute("aria-invalid"); }
      };
      node.addEventListener("input", handler); node.addEventListener("change", handler);
    };
    bind("incident-kind", "incidentKind"); bind("scam-type", "scamType"); bind("theft-type", "theftType"); bind("incident-date", "incidentDate");
    bind("amount", "amountIdr"); bind("payment-method", "paymentMethod"); bind("channel", "channel"); bind("scammer-ids", "scammerIds");
    bind("incident-location", "incidentLocation"); bind("property-description", "propertyDescription"); bind("identifiers", "identifiers");
    bind("suspect-witness", "suspectOrWitness"); bind("estimated-value", "estimatedValueIdr"); bind("financial-risk", "financialAccessAtRisk", (node) => Boolean(node.checked)); bind("narrative", "narrative");
    byId("evidence-list").addEventListener("change", (event) => {
      const id = event.target && event.target.getAttribute && event.target.getAttribute("data-evidence");
      if (id) this.setEvidence({ [id]: Boolean(event.target.checked) });
    });
    byId("copy-report").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(this.generateReportText()); this.#status(t("report.copied")); }
      catch { this.#status(t("report.copyBlocked"), true); }
    });
    byId("clear-draft").addEventListener("click", () => { this.clearDraft(); this.#status(t("report.cleared")); });
    byId("desk-list").addEventListener("click", async (event) => {
      const button = event.target && event.target.closest ? event.target.closest("button") : null;
      if (!button || button.disabled) return;
      const shareId = button.getAttribute("data-share"); const statusId = button.getAttribute("data-status");
      if (shareId) {
        const check = this.checkShare(shareId, this.version);
        if (!check.ok) { this.#status(check.reason, true); this.#announce("case-incomplete", { field: check.field, reason: check.reason }); return; }
        this.#announce("share-requested", { desk: shareId });
      } else if (statusId) { button.disabled = true; await this.checkShareStatus(statusId); button.disabled = false; }
    });
    for (const desk of DESKS) { const frame = byId(`role-frame-${desk.id}`); if (frame) frame.setAttribute("data-src", desk.adminUrl); }
    // The language toggle (shell.js) announces a switch; everything this page wrote follows it.
    this.doc.addEventListener("language-changed", () => this.applyLanguage());
    this.render();
  }
}

if (typeof document !== "undefined" && document.getElementById("steps-list")) {
  App.page = new App(document); App.page.mount();
}
