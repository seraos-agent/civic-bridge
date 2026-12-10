// The fictional desk's demo inbox. Reports stay in this browser's localStorage. Nothing is
// sent to the police or any real agency. Every cross-page message is treated as untrusted input.

import { DESK, STATUSES, THEFT_TYPES } from "./desk-data.js";

export const STORAGE_KEY = `${DESK.id}-inbox-v1`;
export const MAX_REPORTS = 100;
export const MIN_NARRATIVE = 30;
export const MAX_NARRATIVE = 2000;
export const MAX_INCIDENT_LOCATION = 300;
export const MAX_PROPERTY_DESCRIPTION = 1000;
export const MAX_IDENTIFIERS = 500;
export const MAX_SUSPECT_OR_WITNESS = 500;
export const MAX_NOTE = 200;
const MAX_ESTIMATED_VALUE_IDR = 1e13;
const SUBMISSION_ID = /^[A-Za-z0-9-]{8,64}$/;

function pad(n) {
  return String(n).padStart(2, "0");
}

function isoDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function isRealDate(text) {
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [year, month, day] = text.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function refuse(reason, field) {
  return { ok: false, reason, field };
}

const known = (list, id) => list.some((item) => item.id === id);

function requiredText(value, field, label, max) {
  if (typeof value !== "string" || value.trim().length === 0) {
    return refuse(`${label} is required.`, field);
  }
  if (value.length > max) return refuse(`${label} is too long.`, field);
  return { ok: true, value: value.trim() };
}

function optionalText(value, field, label, max) {
  const text = value === undefined || value === null ? "" : value;
  if (typeof text !== "string" || text.length > max) return refuse(`${label} is too long.`, field);
  return { ok: true, value: text.trim() };
}

export class Inbox {
  constructor(storage, now = () => new Date()) {
    this.storage = storage;
    this.now = now;
  }

  #read() {
    try {
      const parsed = JSON.parse(this.storage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  #write(list) {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch {
      return false;
    }
  }

  /** Validate and reconstruct the exact stored schema, dropping every unknown input field. */
  validate(payload) {
    if (!payload || typeof payload !== "object") return refuse("The submission is empty.", "payload");
    const { submissionId, report } = payload;
    if (typeof submissionId !== "string" || !SUBMISSION_ID.test(submissionId)) {
      return refuse("The submission has no valid id.", "submissionId");
    }
    if (!report || typeof report !== "object" || Array.isArray(report)) {
      return refuse("The report is missing.", "report");
    }
    if (report.incidentKind !== "physical_theft") {
      return refuse("The incident kind must be physical theft.", "incidentKind");
    }
    if (!known(THEFT_TYPES, report.theftType)) return refuse("Unknown type of stolen property.", "theftType");
    if (!isRealDate(report.incidentDate)) return refuse("The date is not a real date.", "incidentDate");
    if (report.incidentDate > isoDate(this.now())) return refuse("The date is in the future.", "incidentDate");

    const incidentLocation = requiredText(report.incidentLocation, "incidentLocation", "The incident location", MAX_INCIDENT_LOCATION);
    if (!incidentLocation.ok) return incidentLocation;
    const propertyDescription = requiredText(report.propertyDescription, "propertyDescription", "The property description", MAX_PROPERTY_DESCRIPTION);
    if (!propertyDescription.ok) return propertyDescription;
    const identifiers = optionalText(report.identifiers, "identifiers", "The identifying details", MAX_IDENTIFIERS);
    if (!identifiers.ok) return identifiers;
    const suspectOrWitness = optionalText(report.suspectOrWitness, "suspectOrWitness", "The suspect or witness details", MAX_SUSPECT_OR_WITNESS);
    if (!suspectOrWitness.ok) return suspectOrWitness;

    let estimatedValueIdr = null;
    if (report.estimatedValueIdr !== null && report.estimatedValueIdr !== undefined) {
      if (!Number.isInteger(report.estimatedValueIdr) || report.estimatedValueIdr < 0 || report.estimatedValueIdr > MAX_ESTIMATED_VALUE_IDR) {
        return refuse("The estimated value is not a valid number of rupiah.", "estimatedValueIdr");
      }
      estimatedValueIdr = report.estimatedValueIdr;
    }
    if (typeof report.financialAccessAtRisk !== "boolean") {
      return refuse("The financial-access risk must be true or false.", "financialAccessAtRisk");
    }

    const narrative = typeof report.narrative === "string" ? report.narrative.trim() : "";
    if (narrative.length < MIN_NARRATIVE) {
      return refuse(`The account of what happened is too short (at least ${MIN_NARRATIVE} characters).`, "narrative");
    }
    if (narrative.length > MAX_NARRATIVE) return refuse("The account of what happened is too long.", "narrative");

    return {
      ok: true,
      submissionId,
      report: {
        incidentKind: "physical_theft",
        theftType: report.theftType,
        incidentDate: report.incidentDate,
        incidentLocation: incidentLocation.value,
        propertyDescription: propertyDescription.value,
        identifiers: identifiers.value,
        suspectOrWitness: suspectOrWitness.value,
        estimatedValueIdr,
        financialAccessAtRisk: report.financialAccessAtRisk,
        narrative,
      },
    };
  }

  submit(payload) {
    const checked = this.validate(payload);
    if (!checked.ok) return checked;
    const list = this.#read();
    const existing = list.find((item) => item.submissionId === checked.submissionId);
    if (existing) return { ok: true, reference: existing.reference, status: existing.status, duplicate: true };
    if (list.length >= MAX_REPORTS) return refuse("This demo inbox is full. Clear the demo data and try again.", "inbox");

    const when = this.now();
    const day = isoDate(when).replaceAll("-", "");
    const sameDay = list.filter((item) => item.reference.startsWith(`${DESK.referencePrefix}-${day}-`)).length;
    const reference = `${DESK.referencePrefix}-${day}-${String(sameDay + 1).padStart(3, "0")}`;
    const item = {
      reference,
      submissionId: checked.submissionId,
      receivedAt: when.toISOString(),
      updatedAt: when.toISOString(),
      status: "received",
      note: "",
      report: checked.report,
    };
    if (!this.#write([...list, item])) return refuse("The desk could not store the report in this browser.", "storage");
    return { ok: true, reference, status: item.status, duplicate: false };
  }

  list() {
    return this.#read().slice().sort((a, b) => b.receivedAt.localeCompare(a.receivedAt) || b.reference.localeCompare(a.reference));
  }

  get(reference) {
    return this.#read().find((item) => item.reference === reference) || null;
  }

  status(reference) {
    if (typeof reference !== "string") return refuse("The reference is not valid.", "reference");
    const item = this.get(reference);
    if (!item) return refuse("This desk has no report with that reference.", "reference");
    const label = (STATUSES.find((status) => status.id === item.status) || {}).label || item.status;
    return {
      ok: true,
      reference: item.reference,
      status: item.status,
      statusLabel: label,
      note: item.note,
      receivedAt: item.receivedAt,
      updatedAt: item.updatedAt,
    };
  }

  setStatus(reference, status, note = "") {
    if (!known(STATUSES, status)) return refuse("Unknown status.", "status");
    if (typeof note !== "string" || note.length > MAX_NOTE) return refuse(`The note is too long (at most ${MAX_NOTE} characters).`, "note");
    const list = this.#read();
    const item = list.find((entry) => entry.reference === reference);
    if (!item) return refuse("This desk has no report with that reference.", "reference");
    item.status = status;
    item.note = note.trim();
    item.updatedAt = this.now().toISOString();
    if (!this.#write(list)) return refuse("The desk could not store the change in this browser.", "storage");
    return { ok: true, reference, status };
  }

  clear() {
    return this.#write([]);
  }
}
