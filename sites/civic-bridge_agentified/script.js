// Civic Bridge page state, validation, rendering and report sharing.
// Draft data stays in this tab. Only reportForDesk() output leaves after approval.
import {
  EMERGENCY, INCIDENT_KINDS, SCAM_TYPES, THEFT_TYPES, PAYMENT_METHODS, CHANNELS,
  EVIDENCE, evidenceForDraft, RESOURCES, STEPS, LAST_CHECKED,
} from "./data.js";
import { DESKS, deskById, deskEligibility } from "./desks.js";
import { IframeChannel } from "./desk-transport.js";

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
        page: "Next steps",
        input: "city or district only",
        privacy: "Civic Bridge does not read coordinates or send the area to the AI or a demo desk. A map search leaves the site only after the visitor clicks.",
        warning: "Map results are approximate; verify the office, service and reporting location through official Polri channels.",
      },
      sharedWith: this.sharesSummary(),
    };
  }

  updateDraft(fields) {
    if (!fields || typeof fields !== "object" || Array.isArray(fields)) return refuse("Nothing to update.", "");
    const next = { ...this.draft };
    const entries = Object.entries(fields);
    for (const [key] of entries) if (!DRAFT_FIELDS.includes(key)) return refuse(`Unknown field: ${key}.`, key);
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
      if (!known(INCIDENT_KINDS)) return refuse("Choose online scam or physical theft.", key);
      next.incidentKind = raw; return null;
    }
    if (key === "scamType") {
      if (blank) { next.scamType = ""; return null; }
      if (!known(SCAM_TYPES)) return refuse("Choose one of the listed scam types.", key);
      next.scamType = raw; return null;
    }
    if (key === "theftType") {
      if (blank) { next.theftType = ""; return null; }
      if (!known(THEFT_TYPES)) return refuse("Choose one of the listed stolen-property types.", key);
      next.theftType = raw; return null;
    }
    if (key === "paymentMethod") {
      if (blank) { next.paymentMethod = ""; return null; }
      if (!known(PAYMENT_METHODS)) return refuse("Choose one of the listed payment methods.", key);
      next.paymentMethod = raw; return null;
    }
    if (key === "channel") {
      if (blank) { next.channel = ""; return null; }
      if (!known(CHANNELS)) return refuse("Choose one of the listed channels.", key);
      next.channel = raw; return null;
    }
    if (key === "incidentDate") {
      if (blank) { next.incidentDate = ""; return null; }
      if (!isRealDate(raw)) return refuse("Use a real date in YYYY-MM-DD form.", key);
      if (raw > this.today().date) return refuse("The date cannot be in the future.", key);
      next.incidentDate = raw; return null;
    }
    if (key === "amountIdr" || key === "estimatedValueIdr") {
      if (blank) { next[key] = null; return null; }
      const value = Number(raw);
      if (!Number.isInteger(value) || value < 0 || value > MAX_IDR) return refuse("Enter a whole number of rupiah from 0 to 10,000,000,000,000.", key);
      next[key] = value; return null;
    }
    if (key === "financialAccessAtRisk") {
      if (typeof raw !== "boolean") return refuse("Use true or false.", key);
      next.financialAccessAtRisk = raw; return null;
    }
    if (key === "narrative") {
      if (typeof raw !== "string" && !blank) return refuse("Enter text.", key);
      if ((raw || "").length > MAX_NARRATIVE) return refuse(`Keep the account under ${MAX_NARRATIVE} characters.`, key);
      next.narrative = raw || ""; return null;
    }
    if (Object.hasOwn(TEXT_LIMITS, key)) {
      if (typeof raw !== "string" && !blank) return refuse("Enter text.", key);
      if ((raw || "").length > TEXT_LIMITS[key]) return refuse(`Keep this under ${TEXT_LIMITS[key]} characters.`, key);
      next[key] = raw || ""; return null;
    }
    return refuse(`Unknown field: ${key}.`, key);
  }

  setEvidence(have) {
    if (!have || typeof have !== "object" || Array.isArray(have)) return refuse("Nothing to update.", "");
    const active = evidenceForDraft(this.draft);
    for (const [id, value] of Object.entries(have)) {
      if (!EVIDENCE.some((item) => item.id === id)) return refuse(`Unknown evidence item: ${id}.`, id);
      if (!active.some((item) => item.id === id)) return refuse("That evidence item does not apply to this incident kind.", id);
      if (typeof value !== "boolean") return refuse("Use true or false for each item.", id);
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
    const held = evidenceForDraft(d).filter((item) => this.evidence.has(item.id)).map((item) => `- ${item.label}`);
    const base = [`Prepared with Civic Bridge on ${this.today().date}. Independent tool, not an official form.`, ""];
    if (d.incidentKind === "physical_theft") {
      const value = d.estimatedValueIdr === null ? "Not stated" : `IDR ${new Intl.NumberFormat("en-US").format(d.estimatedValueIdr)}`;
      return ["PHYSICAL THEFT REPORT (DRAFT)", ...base,
        `Type of stolen property: ${labelOf(THEFT_TYPES, d.theftType) || "Not stated"}`,
        `Date it happened: ${d.incidentDate || "Not stated"}`,
        `Incident location: ${d.incidentLocation.trim() || "Not stated"}`,
        `Property description: ${d.propertyDescription.trim() || "Not stated"}`,
        `Identifying numbers or features: ${d.identifiers.trim() || "Not stated"}`,
        `Suspect or witness details: ${d.suspectOrWitness.trim() || "Not stated"}`,
        `Estimated value: ${value}`,
        `Financial access at risk: ${d.financialAccessAtRisk ? "Yes" : "No"}`,
        "", "What happened:", d.narrative.trim() || "Not stated", "",
        "Preparation evidence I have (non-official checklist; local requirements vary):", ...(held.length ? held : ["- None marked yet"]),
      ].join("\n");
    }
    const amount = d.amountIdr === null ? "Not stated" : `IDR ${new Intl.NumberFormat("en-US").format(d.amountIdr)}`;
    return ["ONLINE SCAM REPORT (DRAFT)", ...base,
      `Type of scam: ${labelOf(SCAM_TYPES, d.scamType) || "Not stated"}`,
      `Date it happened: ${d.incidentDate || "Not stated"}`, `Amount lost: ${amount}`,
      `How I paid: ${labelOf(PAYMENT_METHODS, d.paymentMethod) || "Not stated"}`,
      `Where the scammer contacted me: ${labelOf(CHANNELS, d.channel) || "Not stated"}`,
      `Scammer's account, number or profile: ${d.scammerIds.trim() || "Not stated"}`,
      "", "What happened:", d.narrative.trim() || "Not stated", "", "Evidence I have:",
      ...(held.length ? held : ["- None marked yet"]),
    ].join("\n");
  }

  checkSubmit() {
    const missing = this.missingFields();
    if (!missing.length) return { ok: true };
    const reasons = {
      incidentKind: "Choose whether this is an online scam or physical theft first.",
      scamType: "Choose the type of scam first.", theftType: "Choose the type of stolen property first.",
      incidentDate: "Add the date it happened first.", paymentMethod: "Say how you paid, or that you have not sent money.",
      incidentLocation: "Add a general incident location first; do not disclose more than needed.",
      propertyDescription: "Describe the stolen property first.",
      narrative: `Describe what happened in at least ${MIN_NARRATIVE} characters.`,
    };
    return { ...refuse(reasons[missing[0]], missing[0]), missingFields: missing };
  }

  sharesSummary() {
    return Object.entries(this.shares).map(([id, share]) => ({
      desk: id, deskName: (deskById(id) || {}).name || id, reference: share.reference,
      sharedAt: share.sentAt, statusLabel: share.statusLabel || "Received", note: share.note || "",
    }));
  }

  listDesks() {
    return DESKS.map((desk) => {
      const share = this.shares[desk.id];
      const route = deskEligibility(desk.id, this.draft);
      return { id: desk.id, name: desk.name, role: desk.role, purpose: desk.purpose, pageUrl: desk.pageUrl,
        eligible: route.eligible, ineligibleReason: route.ineligibleReason,
        shared: share ? { reference: share.reference, sharedAt: share.sentAt, statusLabel: share.statusLabel || "Received", note: share.note || "" } : null };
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
    if (!desk) return refuse("That desk is not one Civic Bridge can share with.", "desk");
    const route = deskEligibility(deskId, this.draft);
    if (!route.eligible) return refuse(route.ineligibleReason, "desk");
    const complete = this.checkSubmit();
    if (!complete.ok) return complete;
    if (expectedVersion !== this.version) return refuse("The draft changed since you reviewed it. Review it again.", "expectedVersion");
    const prior = this.shares[deskId];
    if (prior && prior.draftVersion === this.version) return refuse(`This report was already shared with ${desk.name} (reference ${prior.reference}).`, "desk");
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
      const failure = { ok: false, reason: (reply && reply.reason) || `${target.name} did not accept the report.`, field: (reply && reply.field) || "desk" };
      if (reply && reply.unknown) failure.unknown = true;
      this.#deskMessage(failure.reason, true); return failure;
    }
    this.shares[target.id] = { reference: reply.reference, sentAt: new Date().toISOString(), draftVersion: versionAtSend, statusLabel: "Received", note: "" };
    this.render(); this.#announce("case-shared", { desk: target.id, reference: reply.reference });
    this.#deskMessage(`Shared with ${target.name}. Reference ${reply.reference}.`, false);
    return { ok: true, desk: target.id, deskName: target.name, reference: reply.reference, statusLabel: "Received", duplicate: Boolean(reply.duplicate), notice: `Shared with ${target.name}, a fictional demonstration desk. No real agency or bank received it.` };
  }

  async checkShareStatus(deskId) {
    const target = deskById(deskId);
    if (!target) return refuse("That desk is not one Civic Bridge can share with.", "desk");
    const share = this.shares[deskId];
    if (!share) return refuse(`Nothing has been shared with ${target.name} yet.`, "desk");
    const reply = await this.#channelFor().request(target, "status", { reference: share.reference });
    if (!reply || !reply.ok) {
      const reason = (reply && reply.reason) || `${target.name} did not answer.`;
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
    select.textContent = ""; select.appendChild(this.#el("option", { value: "" }, placeholder));
    for (const option of options) select.appendChild(this.#el("option", { value: option.id }, option.label));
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
          if (!resource.confirmed) links.appendChild(this.#el("span", { class: "unconfirmed" }, " (unconfirmed; verify address)"));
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
    byId("evidence-note").textContent = this.draft.incidentKind === "physical_theft"
      ? "Non-official preparation checklist. Requirements vary locally; confirm them with the nearest Polsek/Polres SPKT."
      : "Tick what you already have. Do not delete anything.";
    byId("report-preview").textContent = this.generateReportText();

    const required = this.requiredFields(); const missing = this.missingFields(); const done = required.length - missing.length;
    const ready = done === required.length;
    const bar = byId("progress-bar"); bar.setAttribute("max", String(required.length)); bar.setAttribute("value", String(done));
    byId("progress-label").textContent = ready ? "Case ready" : `${done}/${required.length} details`;
    byId("nav-count").textContent = `${done}/${required.length}`;
    byId("nav-report-dot").setAttribute("data-ready", String(ready));
    const labels = { incidentKind: "incident kind", scamType: "scam type", theftType: "stolen property type", incidentDate: "date", paymentMethod: "payment method", incidentLocation: "incident location", propertyDescription: "property description", narrative: "what happened" };
    byId("submit-note").textContent = missing.length ? `Still needed: ${missing.map((field) => labels[field]).join(", ")}. Add them on the Details page, or tell the assistant.` : "Ready. Share it with an eligible desk, or copy it.";
    const reportShare = byId("report-share");
    reportShare.disabled = !ready;
    reportShare.setAttribute("aria-disabled", String(!ready));
    const sendNav = byId("nav-send");
    sendNav.disabled = !ready;
    sendNav.setAttribute("aria-disabled", String(!ready));
    const shareNote = byId("report-share-note");
    shareNote.hidden = ready;
    shareNote.textContent = missing.length
      ? `Complete these required details before opening Send to desks: ${missing.map((field) => labels[field]).join(", ")}.`
      : "";
    this.#renderDesks(byId("desk-list"), ready);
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
        line.appendChild(this.#el("strong", {}, `Reference ${desk.shared.reference}`)); line.appendChild(this.#el("span", {}, ` · ${desk.shared.statusLabel}`)); card.appendChild(line);
        if (desk.shared.note) card.appendChild(this.#el("p", { class: "desk-note" }, `Note from the desk: ${desk.shared.note}`));
      } else {
        const message = !desk.eligible ? desk.ineligibleReason : complete ? "Not shared yet." : "Complete your details to share.";
        card.appendChild(this.#el("p", { class: "desk-state", "data-shared": "false" }, message));
      }
      const actions = this.#el("div", { class: "actions" });
      const button = this.#el("button", { type: "button", class: "button primary", "data-share": desk.id }, desk.shared ? "Share again…" : "Share report…");
      button.disabled = !desk.eligible || !complete;
      if (button.disabled) button.setAttribute("disabled", "");
      actions.appendChild(button);
      if (desk.shared) actions.appendChild(this.#el("button", { type: "button", class: "button", "data-status": desk.id }, "Check status"));
      actions.appendChild(this.#el("a", { class: "button quiet", href: desk.pageUrl, target: "_blank", rel: "noopener noreferrer" }, "Open the desk's page"));
      card.appendChild(actions); container.appendChild(card);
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
    this.#fill(byId("incident-kind"), INCIDENT_KINDS, "Choose…"); this.#fill(byId("scam-type"), SCAM_TYPES, "Choose…");
    this.#fill(byId("theft-type"), THEFT_TYPES, "Choose…"); this.#fill(byId("payment-method"), PAYMENT_METHODS, "Choose…"); this.#fill(byId("channel"), CHANNELS, "Choose…");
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
      try { await navigator.clipboard.writeText(this.generateReportText()); this.#status("Report copied."); }
      catch { this.#status("Copy is blocked in this browser. Select the text and copy it by hand.", true); }
    });
    byId("clear-draft").addEventListener("click", () => { this.clearDraft(); this.#status("Draft cleared."); });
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
    this.render();
  }
}

if (typeof document !== "undefined" && document.getElementById("steps-list")) {
  App.page = new App(document); App.page.mount();
}
