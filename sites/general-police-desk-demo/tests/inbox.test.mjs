// Tests for the physical-theft inbox, strict protocol, public actions and source guidance.
// Run: node --test "sites/general-police-desk-demo/tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { Inbox, MAX_REPORTS, STORAGE_KEY } from "../js/inbox.js";
import { handleRequest } from "../js/protocol.js";
import { ALLOWED_CALLER_ORIGINS } from "../js/config.js";
import { DESK, STATUSES, THEFT_TYPES, filingGuide, requirementsFor } from "../js/desk-data.js";
import { registerActions as registerSiteActions } from "../site-actions.js";
import { registerActions as registerBridgeActions } from "../bridge/bridge-actions.js";

const NOW = new Date(2026, 11, 10, 10, 0, 0);
const EXPECTED_ORIGINS = ["https://civic-bridge-fawn.vercel.app", "http://127.0.0.1:8080"];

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
      incidentKind: "physical_theft",
      theftType: "motorcycle",
      incidentDate: "2026-12-09",
      incidentLocation: "Motorcycle parking area, Jalan Contoh 10, Jakarta",
      propertyDescription: "Black 2024 Example 150 motorcycle with a blue scratch on the left side.",
      identifiers: "Plate B 1234 DEMO; frame TESTFRAME001; engine TESTENGINE001",
      suspectOrWitness: "A nearby shopkeeper saw two people leave at about 18:20.",
      estimatedValueIdr: 25000000,
      financialAccessAtRisk: true,
      narrative: "I parked and locked the motorcycle at 17:45. It was missing when I returned at 18:30.",
      ...overrides,
    },
  };
}

function newInbox(storage = new MemoryStorage()) {
  return { inbox: new Inbox(storage, () => NOW), storage };
}

function registeredAction(registerActions) {
  let definition;
  registerActions({ register(value) { definition = value; } });
  return definition;
}

test("stable identity and storage key are derived from the desk id", () => {
  assert.equal(DESK.id, "generalpolice");
  assert.equal(DESK.referencePrefix, "GPD");
  assert.equal(STORAGE_KEY, "generalpolice-inbox-v1");
});

test("a valid physical-theft submission gets a GPD reference", () => {
  const { inbox } = newInbox();
  const result = inbox.submit(payload());
  assert.deepEqual(result, { ok: true, reference: "GPD-20261210-001", status: "received", duplicate: false });
  assert.equal(inbox.get(result.reference).report.theftType, "motorcycle");
});

test("references count up and duplicate submissions stay idempotent", () => {
  const { inbox } = newInbox();
  const first = inbox.submit(payload({}, "submission-0001"));
  assert.equal(inbox.submit(payload({}, "submission-0002")).reference, "GPD-20261210-002");
  const duplicate = inbox.submit(payload({ narrative: "This replacement account is long enough but must never overwrite the first." }, "submission-0001"));
  assert.equal(duplicate.duplicate, true);
  assert.equal(duplicate.reference, first.reference);
  assert.equal(inbox.list().length, 2);
  assert.match(inbox.get(first.reference).report.narrative, /^I parked/);
});

test("the report schema rejects every invalid field and writes nothing", () => {
  const { inbox, storage } = newInbox();
  const cases = [
    [null, "payload"],
    [{ report: payload().report }, "submissionId"],
    [payload({}, "short"), "submissionId"],
    [{ submissionId: "submission-0001" }, "report"],
    [payload({ incidentKind: "property_loss" }), "incidentKind"],
    [payload({ theftType: "boat" }), "theftType"],
    [payload({ incidentDate: "2026-02-31" }), "incidentDate"],
    [payload({ incidentDate: "2026-12-11" }), "incidentDate"],
    [payload({ incidentLocation: "" }), "incidentLocation"],
    [payload({ incidentLocation: "x".repeat(301) }), "incidentLocation"],
    [payload({ propertyDescription: "   " }), "propertyDescription"],
    [payload({ propertyDescription: "x".repeat(1001) }), "propertyDescription"],
    [payload({ identifiers: "x".repeat(501) }), "identifiers"],
    [payload({ identifiers: 42 }), "identifiers"],
    [payload({ suspectOrWitness: "x".repeat(501) }), "suspectOrWitness"],
    [payload({ estimatedValueIdr: -1 }), "estimatedValueIdr"],
    [payload({ estimatedValueIdr: 1.5 }), "estimatedValueIdr"],
    [payload({ estimatedValueIdr: 1e13 + 1 }), "estimatedValueIdr"],
    [payload({ financialAccessAtRisk: "yes" }), "financialAccessAtRisk"],
    [payload({ narrative: "too short" }), "narrative"],
    [payload({ narrative: "x".repeat(2001) }), "narrative"],
  ];
  for (const [input, field] of cases) {
    const result = inbox.submit(input);
    assert.equal(result.ok, false, `Expected refusal for ${field}.`);
    assert.equal(result.field, field);
  }
  assert.equal(storage.getItem(STORAGE_KEY), null);
});

test("nullable and optional fields normalize while unknown fields are dropped", () => {
  const { inbox } = newInbox();
  const input = payload({ identifiers: undefined, suspectOrWitness: null, estimatedValueIdr: null });
  input.report.extra = "must disappear";
  input.report.visitorName = "must disappear";
  input.unexpected = "must disappear";
  const stored = inbox.get(inbox.submit(input).reference).report;
  assert.deepEqual(Object.keys(stored), [
    "incidentKind",
    "theftType",
    "incidentDate",
    "incidentLocation",
    "propertyDescription",
    "identifiers",
    "suspectOrWitness",
    "estimatedValueIdr",
    "financialAccessAtRisk",
    "narrative",
  ]);
  assert.equal(stored.identifiers, "");
  assert.equal(stored.suspectOrWitness, "");
  assert.equal(stored.estimatedValueIdr, null);
});

test("every allowed theft type validates", () => {
  for (const [index, type] of THEFT_TYPES.entries()) {
    const { inbox } = newInbox();
    assert.equal(inbox.submit(payload({ theftType: type.id }, `submission-${String(index).padStart(4, "0")}`)).ok, true);
  }
});

test("status responses never expose report content", () => {
  const { inbox } = newInbox();
  const { reference } = inbox.submit(payload());
  assert.equal(inbox.setStatus(reference, "need_more_info", "Please confirm the frame number.").ok, true);
  const status = inbox.status(reference);
  assert.equal(status.statusLabel, "Needs more information");
  assert.ok(!JSON.stringify(status).includes("TESTFRAME001"));
  assert.equal(inbox.status("GPD-20261210-099").field, "reference");
  assert.equal(inbox.setStatus(reference, "invalid").field, "status");
  assert.equal(inbox.setStatus(reference, "closed", "x".repeat(201)).field, "note");
  for (const item of STATUSES) assert.equal(inbox.setStatus(reference, item.id).ok, true);
});

test("capacity, clear, damaged storage and storage failures are handled", () => {
  const { inbox } = newInbox();
  for (let index = 0; index < MAX_REPORTS; index += 1) {
    assert.equal(inbox.submit(payload({}, `submission-${String(index).padStart(4, "0")}`)).ok, true);
  }
  assert.equal(inbox.submit(payload({}, "submission-overflow")).field, "inbox");
  assert.equal(inbox.clear(), true);
  assert.equal(inbox.list().length, 0);

  const damaged = new MemoryStorage();
  damaged.setItem(STORAGE_KEY, "{not json");
  assert.deepEqual(newInbox(damaged).inbox.list(), []);

  const failed = new MemoryStorage();
  failed.setItem = () => { throw new Error("quota"); };
  assert.equal(newInbox(failed).inbox.submit(payload()).field, "storage");
});

test("the strict protocol ignores malformed messages and supports only known actions", () => {
  const { inbox } = newInbox();
  for (const message of [null, "hello", {}, { type: "other" }, { type: "desk-request" }, { type: "desk-request", id: "" }, { type: "desk-request", id: "x".repeat(65), action: "ping" }]) {
    assert.equal(handleRequest(inbox, message), null);
  }
  const ping = handleRequest(inbox, { type: "desk-request", id: "r1", action: "ping" });
  assert.equal(ping.desk, "generalpolice");
  const sent = handleRequest(inbox, { type: "desk-request", id: "r2", action: "submit", payload: payload() });
  assert.equal(sent.reference, "GPD-20261210-001");
  assert.equal(handleRequest(inbox, { type: "desk-request", id: "r3", action: "status", payload: { reference: sent.reference } }).ok, true);
  assert.equal(handleRequest(inbox, { type: "desk-request", id: "r4", action: "delete" }).field, "action");
  assert.equal(inbox.list().length, 1);
});

test("receiver and bridge origins are the exact non-wildcard allowlist", () => {
  assert.deepEqual(ALLOWED_CALLER_ORIGINS, EXPECTED_ORIGINS);
  assert.ok(!ALLOWED_CALLER_ORIGINS.includes("*"));
  assert.deepEqual(registeredAction(registerBridgeActions).callerOrigins, EXPECTED_ORIGINS);
});

test("site and bridge expose the same strict read action keyed by theftType", () => {
  for (const action of [registeredAction(registerSiteActions), registeredAction(registerBridgeActions)]) {
    assert.equal(action.name, "get_filing_requirements");
    assert.equal(action.effect, "read");
    assert.equal(action.inputSchema.additionalProperties, false);
    assert.deepEqual(action.inputSchema.properties.theftType.enum, THEFT_TYPES.map((type) => type.id));
    assert.equal(action.execute({ theftType: "motorcycle" }).theftType, "motorcycle");
  }
});

test("public guidance is sourced, non-official and explicit about real reporting", () => {
  const guide = filingGuide("motorcycle");
  assert.equal(guide.desk.demo, true);
  assert.match(guide.notice, /not the police/i);
  assert.match(guide.notice, /reaches a real agency/i);
  assert.equal(guide.nonOfficialChecklist, true);
  assert.equal(guide.lastChecked, "2026-12-10");
  assert.ok(guide.urgentGuidance.some((item) => item.includes("110/112")));
  assert.ok(guide.urgentGuidance.some((item) => item.includes("Polsek/Polres SPKT")));
  assert.equal(guide.sources.length, 3);
  assert.ok(guide.sources.every((source) => source.url.startsWith("https://")));
  assert.ok(guide.extraForThisType.some((item) => item.includes("frame number")));
  assert.equal(filingGuide().extraForThisType.length, 0);
  assert.equal(requirementsFor("unknown").theftType, null);
  assert.ok(!JSON.stringify(guide).includes("TESTFRAME001"));
});
