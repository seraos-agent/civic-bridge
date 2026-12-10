// Admin view for the fictional physical-theft inbox. It has no login and no agency connection.
// Untrusted report text is always rendered with textContent, never innerHTML.

import { Inbox, MAX_NOTE } from "./inbox.js";
import { DESK, STATUSES, THEFT_TYPES } from "./desk-data.js";

const byId = (id) => document.getElementById(id);
const inbox = new Inbox(window.localStorage);
const theme = new URLSearchParams(location.search).get("theme");
document.documentElement.dataset.theme = theme === "light" ? "light" : "dark";
document.title = `${DESK.name}: physical-theft inbox`;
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
  counts.appendChild(el("span", { class: "count" }, `${items.length} physical-theft report${items.length === 1 ? "" : "s"}`));
  for (const status of STATUSES) {
    const count = items.filter((item) => item.status === status.id).length;
    if (count) counts.appendChild(el("span", { class: "count" }, `${status.label}: ${count}`));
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
    button.appendChild(el("span", { class: "meta" }, `${labelOf(THEFT_TYPES, item.report.theftType)} · ${item.report.incidentDate}`));
    button.appendChild(el("span", { class: "chip", "data-status": item.status }, labelOf(STATUSES, item.status)));
    button.addEventListener("click", () => {
      selected = item.reference;
      detailSignature = "";
      refresh(true);
    });
    list.appendChild(button);
  }
}

function row(dl, term, value, extraClass) {
  dl.append(el("dt", {}, term), el("dd", extraClass ? { class: extraClass } : {}, value));
}

function renderDetail(item) {
  byId("detail").hidden = !item;
  if (!item) return;
  const report = item.report;
  byId("d-ref").textContent = item.reference;
  byId("d-received").textContent = `Received ${when(item.receivedAt)} · demonstration only`;
  const dl = byId("d-fields");
  dl.textContent = "";
  row(dl, "Incident kind", "Physical theft");
  row(dl, "Stolen property", labelOf(THEFT_TYPES, report.theftType));
  row(dl, "Incident date", report.incidentDate);
  row(dl, "Incident location", report.incidentLocation);
  row(dl, "Property description", report.propertyDescription, "story");
  row(dl, "Identifiers", report.identifiers || "Not stated");
  row(dl, "Suspect or witness details", report.suspectOrWitness || "Not stated", "story");
  row(dl, "Estimated value", report.estimatedValueIdr === null ? "Not stated" : `IDR ${new Intl.NumberFormat("en-US").format(report.estimatedValueIdr)}`);
  row(dl, "Financial access at risk", report.financialAccessAtRisk ? "Yes" : "No");
  row(dl, "What happened", report.narrative, "story");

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
    message("Demo status saved. This does not update any police system.", false);
  } else {
    message(result.reason, true);
  }
});

byId("d-note").setAttribute("maxlength", String(MAX_NOTE));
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

window.addEventListener("storage", () => refresh());
document.addEventListener("visibilitychange", () => refresh());
setInterval(() => refresh(), 1500);
refresh(true);
