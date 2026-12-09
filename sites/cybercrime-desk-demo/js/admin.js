// The desk's demo admin inbox. It reads the stored reports and lets the demo admin set a
// status and a short note. There is no login: this is a role in a demonstration.
//
// All text is written with textContent, never innerHTML, because a report holds text from
// someone else.

import { Inbox, MAX_NOTE } from "./inbox.js";
import { DESK, STATUSES, SCAM_TYPES, PAYMENT_METHODS, CHANNELS } from "./desk-data.js";

const byId = (id) => document.getElementById(id);
const inbox = new Inbox(window.localStorage);

// Match the page that embeds this one.
const theme = new URLSearchParams(location.search).get("theme");
document.documentElement.dataset.theme = theme === "light" ? "light" : "dark";
document.title = `${DESK.name}: admin inbox`;
byId("desk-name").textContent = DESK.name;
if (window.top === window) byId("direct-note").hidden = false;

const labelOf = (list, id) => (list.find((item) => item.id === id) || {}).label || id || "Not stated";
const when = (iso) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

function el(tag, props = {}, text = "") {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
  if (text) node.textContent = text;
  return node;
}

let selected = null;
let listSignature = "";
let detailSignature = "";
let clearArmed = null;

const signature = (item) => `${item.reference}|${item.status}|${item.updatedAt}`;

function renderCounts(items) {
  const counts = byId("counts");
  counts.textContent = "";
  counts.appendChild(el("span", { class: "count" }, `${items.length} report${items.length === 1 ? "" : "s"}`));
  for (const status of STATUSES) {
    const n = items.filter((item) => item.status === status.id).length;
    if (n) counts.appendChild(el("span", { class: "count" }, `${status.label}: ${n}`));
  }
}

function renderList(items) {
  const list = byId("list");
  list.textContent = "";
  byId("empty").hidden = items.length > 0;
  for (const item of items) {
    const button = el("button", { type: "button", class: "item", "data-ref": item.reference });
    button.setAttribute("aria-current", String(item.reference === selected));
    button.appendChild(el("span", { class: "ref" }, item.reference));
    button.appendChild(el("span", { class: "meta" }, `${labelOf(SCAM_TYPES, item.report.scamType)} · ${item.report.incidentDate}`));
    const chip = el("span", { class: "chip", "data-status": item.status }, labelOf(STATUSES, item.status));
    button.appendChild(chip);
    button.addEventListener("click", () => {
      selected = item.reference;
      detailSignature = "";
      refresh(true);
    });
    list.appendChild(button);
  }
}

function row(dl, term, value, extraClass) {
  const dt = el("dt", {}, term);
  const dd = el("dd", extraClass ? { class: extraClass } : {}, value);
  dl.append(dt, dd);
}

function renderDetail(item) {
  byId("detail").hidden = !item;
  if (!item) return;
  const r = item.report;
  byId("d-ref").textContent = item.reference;
  byId("d-received").textContent = `Received ${when(item.receivedAt)}`;
  const dl = byId("d-fields");
  dl.textContent = "";
  row(dl, "Type of scam", labelOf(SCAM_TYPES, r.scamType));
  row(dl, "Date it happened", r.incidentDate);
  row(dl, "Amount lost", r.amountIdr === null ? "Not stated" : `IDR ${new Intl.NumberFormat("en-US").format(r.amountIdr)}`);
  row(dl, "How they paid", labelOf(PAYMENT_METHODS, r.paymentMethod));
  row(dl, "Where the scammer made contact", r.channel ? labelOf(CHANNELS, r.channel) : "Not stated");
  row(dl, "Scammer's account, number or profile", r.scammerIds || "Not stated");
  row(dl, "What happened", r.narrative, "story");

  const select = byId("d-status");
  select.textContent = "";
  for (const status of STATUSES) {
    const option = el("option", { value: status.id }, status.label);
    if (status.id === item.status) option.selected = true;
    select.appendChild(option);
  }
  select.value = item.status;
  byId("d-note").value = item.note || "";
  message("", false);
}

function message(text, isError) {
  const node = byId("d-msg");
  node.textContent = text;
  node.setAttribute("data-error", String(isError));
}

/** Redraw what changed. Unsaved edits in the review form survive a refresh that changed nothing. */
function refresh(force = false) {
  const items = inbox.list();
  if (!items.some((item) => item.reference === selected)) selected = items.length ? items[0].reference : null;
  const nextList = items.map(signature).join(";") + `#${selected}`;
  if (force || nextList !== listSignature) {
    listSignature = nextList;
    renderCounts(items);
    renderList(items);
  }
  const item = items.find((entry) => entry.reference === selected) || null;
  const nextDetail = item ? signature(item) : "";
  if (force || nextDetail !== detailSignature) {
    detailSignature = nextDetail;
    renderDetail(item);
  }
}

byId("d-save").addEventListener("click", () => {
  if (!selected) return;
  const result = inbox.setStatus(selected, byId("d-status").value, byId("d-note").value);
  if (result.ok) {
    detailSignature = "";
    refresh();
    // Redrawing the detail clears its message, so say it after the redraw.
    message("Status saved. The sender can see it when they check.", false);
  } else {
    message(result.reason, true);
  }
});

byId("d-note").setAttribute("maxlength", String(MAX_NOTE));

// Clearing needs a second click, because the browser may not show a confirm box in a frame.
byId("clear").addEventListener("click", () => {
  const button = byId("clear");
  if (!clearArmed) {
    button.textContent = "Click again to clear all demo reports";
    clearArmed = setTimeout(() => {
      clearArmed = null;
      button.textContent = "Clear demo data";
    }, 4000);
    return;
  }
  clearTimeout(clearArmed);
  clearArmed = null;
  button.textContent = "Clear demo data";
  inbox.clear();
  selected = null;
  byId("clear-msg").textContent = "Demo data cleared.";
  refresh(true);
});

// The receiver, in another frame of the same site, writes new reports. Pick them up at once
// when the browser says storage changed, and by checking now and then as a fallback.
window.addEventListener("storage", () => refresh());
document.addEventListener("visibilitychange", () => refresh());
setInterval(() => refresh(), 1500);
refresh(true);
