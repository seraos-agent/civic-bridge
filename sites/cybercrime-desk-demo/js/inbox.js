// The desk's demo inbox. It keeps reports in the storage it is given, which in the browser
// is this site's own localStorage. Nothing is sent anywhere, and the data lives only in
// this browser.
//
// All checks happen here, on what a sender gives, because a message from another page is
// untrusted input even when it comes from an allowed site.

import { DESK, STATUSES, SCAM_TYPES, PAYMENT_METHODS, CHANNELS } from "./desk-data.js";

export const STORAGE_KEY = `${DESK.id}-inbox-v1`;
export const MAX_REPORTS = 100;
export const MIN_NARRATIVE = 30;
export const MAX_NARRATIVE = 2000;
export const MAX_SCAMMER_IDS = 500;
export const MAX_NOTE = 200;
const MAX_AMOUNT_IDR = 1e13;
const SUBMISSION_ID = /^[A-Za-z0-9-]{8,64}$/;

function pad(n) {
  return String(n).padStart(2, "0");
}

function isoDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function isRealDate(text) {
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

function refuse(reason, field) {
  return { ok: false, reason, field };
}

const known = (list, id) => list.some((item) => item.id === id);

export class Inbox {
  /**
   * :param storage: An object with getItem and setItem, such as localStorage.
   * :param now: A function that returns the current Date, so tests can fix the clock.
   */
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

  /**
   * Check a submission and return the cleaned report. Changes nothing.
   *
   * :param payload: What the sender gave: {submissionId, report: {...}}.
   * :return: {ok: true, submissionId, report} or {ok: false, reason, field}.
   */
  validate(payload) {
    if (!payload || typeof payload !== "object") return refuse("The submission is empty.", "payload");
    const { submissionId, report } = payload;
    if (typeof submissionId !== "string" || !SUBMISSION_ID.test(submissionId)) {
      return refuse("The submission has no valid id.", "submissionId");
    }
    if (!report || typeof report !== "object") return refuse("The report is missing.", "report");

    if (!known(SCAM_TYPES, report.scamType)) return refuse("Unknown type of scam.", "scamType");
    if (!isRealDate(report.incidentDate)) return refuse("The date is not a real date.", "incidentDate");
    if (report.incidentDate > isoDate(this.now())) return refuse("The date is in the future.", "incidentDate");
    if (!known(PAYMENT_METHODS, report.paymentMethod)) return refuse("Unknown payment method.", "paymentMethod");

    let amountIdr = null;
    if (report.amountIdr !== null && report.amountIdr !== undefined) {
      if (!Number.isInteger(report.amountIdr) || report.amountIdr < 0 || report.amountIdr > MAX_AMOUNT_IDR) {
        return refuse("The amount is not a valid number of rupiah.", "amountIdr");
      }
      amountIdr = report.amountIdr;
    }

    let channel = "";
    if (report.channel !== "" && report.channel !== undefined && report.channel !== null) {
      if (!known(CHANNELS, report.channel)) return refuse("Unknown channel.", "channel");
      channel = report.channel;
    }

    const scammerIds = report.scammerIds === undefined || report.scammerIds === null ? "" : report.scammerIds;
    if (typeof scammerIds !== "string" || scammerIds.length > MAX_SCAMMER_IDS) {
      return refuse("The scammer details are too long.", "scammerIds");
    }
    const narrative = typeof report.narrative === "string" ? report.narrative.trim() : "";
    if (narrative.length < MIN_NARRATIVE) return refuse(`The account of what happened is too short (at least ${MIN_NARRATIVE} characters).`, "narrative");
    if (narrative.length > MAX_NARRATIVE) return refuse("The account of what happened is too long.", "narrative");

    return {
      ok: true,
      submissionId,
      report: {
        scamType: report.scamType,
        incidentDate: report.incidentDate,
        amountIdr,
        paymentMethod: report.paymentMethod,
        channel,
        scammerIds: scammerIds.trim(),
        narrative,
      },
    };
  }

  /**
   * Add a report. Sending the same submission id twice returns the first receipt, so a retry
   * cannot create a duplicate.
   *
   * :return: {ok: true, reference, status, duplicate} or {ok: false, reason, field}.
   */
  submit(payload) {
    const checked = this.validate(payload);
    if (!checked.ok) return checked;
    const list = this.#read();
    const existing = list.find((item) => item.submissionId === checked.submissionId);
    if (existing) {
      return { ok: true, reference: existing.reference, status: existing.status, duplicate: true };
    }
    if (list.length >= MAX_REPORTS) {
      return refuse("This demo inbox is full. Clear the demo data and try again.", "inbox");
    }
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
    if (!this.#write([...list, item])) {
      return refuse("The desk could not store the report in this browser.", "storage");
    }
    return { ok: true, reference, status: item.status, duplicate: false };
  }

  /** All reports, newest first. */
  list() {
    return this.#read().slice().sort((a, b) => b.receivedAt.localeCompare(a.receivedAt) || b.reference.localeCompare(a.reference));
  }

  /** One report by reference, or null. */
  get(reference) {
    return this.#read().find((item) => item.reference === reference) || null;
  }

  /** The public status for a reference. It holds no report content. */
  status(reference) {
    if (typeof reference !== "string") return refuse("The reference is not valid.", "reference");
    const item = this.get(reference);
    if (!item) return refuse("This desk has no report with that reference.", "reference");
    const label = (STATUSES.find((s) => s.id === item.status) || {}).label || item.status;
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

  /** Set a report's status and a short note for the sender. */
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

  /** Remove every report. */
  clear() {
    return this.#write([]);
  }
}
