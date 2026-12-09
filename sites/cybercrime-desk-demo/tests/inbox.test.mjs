// Checks the desk's inbox and message protocol. They are pure logic, so no browser is needed.
// Run: node --test "sites/cybercrime-desk-demo/tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { Inbox, MAX_REPORTS, STORAGE_KEY } from "../js/inbox.js";
import { handleRequest } from "../js/protocol.js";
import { DESK, STATUSES, filingGuide, requirementsFor } from "../js/desk-data.js";

const NOW = new Date(2026, 11, 6, 10, 0, 0);

/** A stand-in for localStorage. */
class MemoryStorage {
  constructor() {
    this.data = new Map();
  }
  getItem(key) {
    return this.data.has(key) ? this.data.get(key) : null;
  }
  setItem(key, value) {
    this.data.set(key, String(value));
  }
}

function payload(overrides = {}, id = "submission-0001") {
  return {
    submissionId: id,
    report: {
      scamType: "fake_investment",
      incidentDate: "2026-12-01",
      amountIdr: 1500000,
      paymentMethod: "bank_transfer",
      channel: "whatsapp",
      scammerIds: "Account 1234567890, Test Seller",
      narrative: "A stranger on WhatsApp promised returns and I transferred money to an account.",
      ...overrides,
    },
  };
}

function newInbox(storage = new MemoryStorage()) {
  return { inbox: new Inbox(storage, () => NOW), storage };
}

test("a valid submission gets a reference and starts as received", () => {
  const { inbox } = newInbox();
  const result = inbox.submit(payload());
  assert.equal(result.ok, true);
  assert.equal(result.reference, "CCD-20261206-001");
  assert.equal(result.status, "received");
  assert.equal(result.duplicate, false);
  assert.equal(inbox.list().length, 1);
  assert.equal(inbox.get(result.reference).report.narrative.startsWith("A stranger"), true);
});

test("references count up within a day", () => {
  const { inbox } = newInbox();
  assert.equal(inbox.submit(payload({}, "submission-0001")).reference, "CCD-20261206-001");
  assert.equal(inbox.submit(payload({}, "submission-0002")).reference, "CCD-20261206-002");
  assert.equal(inbox.submit(payload({}, "submission-0003")).reference, "CCD-20261206-003");
});

test("sending the same submission id again returns the first receipt and adds nothing", () => {
  const { inbox } = newInbox();
  const first = inbox.submit(payload());
  const again = inbox.submit(payload({ narrative: "A different story that is long enough to pass the check." }));
  assert.equal(again.ok, true);
  assert.equal(again.duplicate, true);
  assert.equal(again.reference, first.reference);
  assert.equal(inbox.list().length, 1);
  assert.match(inbox.get(first.reference).report.narrative, /^A stranger/, "The first report must not be replaced.");
});

test("the inbox refuses a bad submission with the field and changes nothing", () => {
  const { inbox, storage } = newInbox();
  const cases = [
    [null, "payload"],
    [{ report: payload().report }, "submissionId"],
    [payload({}, "short"), "submissionId"],
    [payload({}, "has spaces in it"), "submissionId"],
    [{ submissionId: "submission-0001" }, "report"],
    [payload({ scamType: "nonsense" }), "scamType"],
    [payload({ incidentDate: "2026-02-31" }), "incidentDate"],
    [payload({ incidentDate: "2999-01-01" }), "incidentDate"],
    [payload({ paymentMethod: "barter" }), "paymentMethod"],
    [payload({ amountIdr: -1 }), "amountIdr"],
    [payload({ amountIdr: 1.5 }), "amountIdr"],
    [payload({ channel: "carrier-pigeon" }), "channel"],
    [payload({ scammerIds: "x".repeat(501) }), "scammerIds"],
    [payload({ narrative: "too short" }), "narrative"],
    [payload({ narrative: "x".repeat(2001) }), "narrative"],
    [payload({ narrative: 42 }), "narrative"],
  ];
  for (const [input, field] of cases) {
    const result = inbox.submit(input);
    assert.equal(result.ok, false, `Expected a refusal for ${field}.`);
    assert.equal(result.field, field);
    assert.ok(result.reason.length > 0);
  }
  assert.equal(storage.getItem(STORAGE_KEY), null, "A refused submission must not write anything.");
});

test("unknown extra fields are dropped, so a sender cannot smuggle data in", () => {
  const { inbox } = newInbox();
  const input = payload();
  input.report.extra = "<script>alert(1)</script>";
  input.report.visitorName = "Someone";
  const stored = inbox.get(inbox.submit(input).reference).report;
  assert.deepEqual(Object.keys(stored).sort(), ["amountIdr", "channel", "incidentDate", "narrative", "paymentMethod", "scamType", "scammerIds"]);
});

test("the public status shows the label and note but none of the report", () => {
  const { inbox } = newInbox();
  const { reference } = inbox.submit(payload());
  assert.equal(inbox.setStatus(reference, "need_more_info", "Please send the transfer slip.").ok, true);
  const status = inbox.status(reference);
  assert.equal(status.ok, true);
  assert.equal(status.statusLabel, "Needs more information");
  assert.equal(status.note, "Please send the transfer slip.");
  assert.ok(!JSON.stringify(status).includes("stranger"), "The status must not carry the report text.");
  assert.equal(inbox.status("CCD-20261206-099").field, "reference");
  assert.equal(inbox.status(42).ok, false);
});

test("setting a status checks the status, the note and the reference", () => {
  const { inbox } = newInbox();
  const { reference } = inbox.submit(payload());
  assert.equal(inbox.setStatus(reference, "teleported").field, "status");
  assert.equal(inbox.setStatus(reference, "closed", "x".repeat(201)).field, "note");
  assert.equal(inbox.setStatus("CCD-20261206-099", "closed").field, "reference");
  assert.equal(inbox.status(reference).status, "received", "A refused change must not stick.");
  for (const status of STATUSES) {
    assert.equal(inbox.setStatus(reference, status.id).ok, true);
  }
});

test("a full inbox refuses more reports, and clear empties it", () => {
  const { inbox } = newInbox();
  for (let i = 0; i < MAX_REPORTS; i += 1) {
    assert.equal(inbox.submit(payload({}, `submission-${String(i).padStart(4, "0")}`)).ok, true);
  }
  assert.equal(inbox.submit(payload({}, "submission-overflow")).field, "inbox");
  assert.equal(inbox.clear(), true);
  assert.equal(inbox.list().length, 0);
});

test("a storage failure is reported, not hidden", () => {
  const storage = new MemoryStorage();
  storage.setItem = () => {
    throw new Error("quota");
  };
  const { inbox } = newInbox(storage);
  const result = inbox.submit(payload());
  assert.equal(result.ok, false);
  assert.equal(result.field, "storage");
});

test("a damaged inbox reads as empty instead of crashing", () => {
  const storage = new MemoryStorage();
  storage.setItem(STORAGE_KEY, "{not json");
  const { inbox } = newInbox(storage);
  assert.deepEqual(inbox.list(), []);
  assert.equal(inbox.submit(payload()).ok, true);
});

test("the protocol ignores anything that is not a desk request", () => {
  const { inbox } = newInbox();
  for (const message of [null, undefined, "hello", 5, {}, { type: "other" }, { type: "desk-request" }, { type: "desk-request", id: "" }, { type: "desk-request", id: "x".repeat(65), action: "ping" }]) {
    assert.equal(handleRequest(inbox, message), null);
  }
});

test("the protocol answers ping, submit, status and unknown actions with the request id", () => {
  const { inbox } = newInbox();
  const ping = handleRequest(inbox, { type: "desk-request", id: "r1", action: "ping" });
  assert.deepEqual(ping, { type: "desk-response", id: "r1", ok: true, desk: DESK.id, name: DESK.name, role: DESK.role });

  const sent = handleRequest(inbox, { type: "desk-request", id: "r2", action: "submit", payload: payload() });
  assert.equal(sent.id, "r2");
  assert.equal(sent.ok, true);
  assert.equal(sent.reference, "CCD-20261206-001");

  const status = handleRequest(inbox, { type: "desk-request", id: "r3", action: "status", payload: { reference: sent.reference } });
  assert.equal(status.ok, true);
  assert.equal(status.statusLabel, "Received");

  const missing = handleRequest(inbox, { type: "desk-request", id: "r4", action: "status" });
  assert.equal(missing.ok, false);

  const unknown = handleRequest(inbox, { type: "desk-request", id: "r5", action: "delete-everything" });
  assert.equal(unknown.ok, false);
  assert.equal(unknown.field, "action");
  assert.equal(inbox.list().length, 1, "An unknown action must not change the inbox.");
});

test("the filing guide holds public guidance only and says it is a demonstration", () => {
  const guide = filingGuide("fake_investment");
  assert.equal(guide.desk.demo, true);
  assert.match(guide.notice, /not the police/i);
  assert.equal(guide.bringForAnyReport.length, 4);
  assert.ok(guide.extraForThisType.length > 0);
  assert.ok(guide.sources.every((source) => source.url.startsWith("https://")));
  assert.equal(filingGuide().extraForThisType.length, 0);
  assert.equal(requirementsFor("nonsense").scamType, null);
  assert.ok(!JSON.stringify(guide).includes("1234567890"), "The guide must not hold case data.");
});
