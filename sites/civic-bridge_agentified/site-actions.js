// Page-local assistant actions. The page methods remain authoritative for validation and routing.
import { App } from "./script.js";
import { INCIDENT_KINDS, SCAM_TYPES, THEFT_TYPES, PAYMENT_METHODS, CHANNELS, EVIDENCE } from "./data.js";
import { DESKS } from "./desks.js";
import { listPartners } from "./partners.js";
import { textIn } from "./i18n.js";
const ids = (list) => list.map((item) => item.id);

class SiteActions {
  static registerActions(actions) {
    for (const definition of [
      SiteActions.readStateAction(), SiteActions.updateDraftAction(), SiteActions.setEvidenceAction(),
      SiteActions.reportDraftAction(), SiteActions.listDesksAction(), SiteActions.listPartnersAction(), SiteActions.shareAction(), SiteActions.statusAction(),
    ]) actions.register(definition);
  }

  static readStateAction() {
    return {
      name: "get_case_state",
      description: "Read the current draft, missing/completed counts, conditional evidence and steps, emergency data, source date, version and prior shares. Call before using case data and again each turn because the page can change.",
      effect: "read", inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  static updateDraftAction() {
    return {
      name: "update_draft",
      description: "Call only when the visitor asks or gives report facts. When facts are given, call immediately in the same turn before asking them to repeat anything. Set incidentKind for an explicit or unambiguous case; ask when ambiguous. Switching kind clears the other path. Never ask for passwords, card details, PINs, OTPs or identity/contact data. Theft location may stay general. Sends nothing.",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          incidentKind: { type: "string", enum: ["", ...ids(INCIDENT_KINDS)], description: "Set online_scam or physical_theft when the visitor's case is explicit or unambiguous; ask if ambiguous." },
          scamType: { type: "string", enum: ["", ...ids(SCAM_TYPES)], description: "Online-scam subtype only." },
          theftType: { type: "string", enum: ["", ...ids(THEFT_TYPES)], description: "Physical-theft property type only." },
          incidentDate: { type: "string", format: "date", description: "Date it happened, YYYY-MM-DD, not after today." },
          amountIdr: { type: "integer", minimum: 0, maximum: 10000000000000, description: "Optional online-scam amount lost in whole rupiah." },
          paymentMethod: { type: "string", enum: ["", ...ids(PAYMENT_METHODS)], description: "Online-scam payment method, including none when no money was sent." },
          channel: { type: "string", enum: ["", ...ids(CHANNELS)], description: "Optional online-scam contact channel." },
          scammerIds: { type: "string", maxLength: 500, description: "Optional scammer account, phone or profile; no credentials." },
          incidentLocation: { type: "string", maxLength: 300, description: "Theft only; a general location is enough." },
          propertyDescription: { type: "string", maxLength: 1000, description: "Physical-theft property description." },
          identifiers: { type: "string", maxLength: 500, description: "Optional property plate, frame, engine, serial, IMEI or distinguishing features." },
          suspectOrWitness: { type: "string", maxLength: 500, description: "Optional suspect or witness details already offered by the visitor." },
          estimatedValueIdr: { type: "integer", minimum: 0, maximum: 10000000000000, description: "Optional estimated property value in whole rupiah. Omit it to leave the value null." },
          financialAccessAtRisk: { type: "boolean", description: "Whether stolen property may expose financial access; ask for no credentials." },
          narrative: { type: "string", maxLength: 2000, description: "What happened in chronological order, in the visitor's words." },
        },
      }, execute: (args) => App.page.updateDraft(args),
    };
  }

  static setEvidenceAction() {
    const properties = {};
    // The tool schema stays in English, like the agent's instructions, whatever the page shows.
    for (const item of EVIDENCE) properties[item.id] = { type: "boolean", description: textIn(item, "label", "en") };
    return {
      name: "set_evidence",
      description: "Call it only when the visitor asks, or says which applicable evidence they have. Marks items in the conditional preparation checklist; pass only changed items. For physical theft this is a non-official checklist and local requirements vary.",
      effect: "write",
      inputSchema: { type: "object", additionalProperties: false, required: ["have"], properties: { have: { type: "object", additionalProperties: false, properties } } },
      execute: (args) => App.page.setEvidence(args.have),
    };
  }

  static reportDraftAction() {
    return {
      name: "get_report_draft", description: "Read the current incident-specific report as plain text and list missing fields. It is a preparation draft, not an official report, and sends nothing.",
      effect: "read", inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ({ ok: true, text: App.page.generateReportText(), missingFields: App.page.missingFields() }),
    };
  }

  static listDesksAction() {
    return {
      name: "list_desks", description: "List all three demo desks with deterministic eligibility, reason, purpose, link and prior share. Call before offering a destination. Changes nothing.",
      effect: "read", inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ({ ok: true, desks: App.page.listDesks() }),
    };
  }

  static listPartnersAction() {
    return {
      name: "list_partners", description: "List independent partner sites with name, purpose, page link and independence statement. Call before linking or naming a partner. Changes nothing.",
      effect: "read", inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ({ ok: true, partners: listPartners() }),
    };
  }

  static shareAction() {
    return {
      name: "share_report",
      description: "Share with one eligible fictional desk only when asked or agreed. In the turn you call it, first call website_get_case_state and use its version. The browser shows every sent field for approval. Code refuses incomplete, stale, duplicate or wrong routes. Theft uses generalpolice only; bankfraud allows bank transfer, e-wallet, QRIS or card scams only. If outcome is unknown, do not retry.",
      effect: "irreversible",
      inputSchema: { type: "object", additionalProperties: false, required: ["desk", "expectedVersion"], properties: {
        desk: { type: "string", enum: DESKS.map((desk) => desk.id), description: "cybercrime, bankfraud, or generalpolice; page code enforces eligibility." },
        expectedVersion: { type: "integer", minimum: 0, description: "Current version returned by website_get_case_state in this turn." },
      } },
      execute: (args) => App.page.shareReport(args),
    };
  }

  static statusAction() {
    return {
      name: "check_report_status", description: "Ask any of the three demo desks for the status of a report previously shared there. Sends only the stored reference, no report content. Call when the visitor asks about receipt or status.",
      effect: "read",
      inputSchema: { type: "object", additionalProperties: false, required: ["desk"], properties: { desk: { type: "string", enum: DESKS.map((desk) => desk.id), description: "cybercrime, bankfraud, or generalpolice." } } },
      execute: (args) => App.page.checkShareStatus(args.desk),
    };
  }
}

export const registerActions = SiteActions.registerActions;
