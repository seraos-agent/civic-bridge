// Registers Civic Bridge's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Every action wraps a method of the page object, so the assistant and the page's own
// form follow the same rules. Operations return {ok: false, reason, field} when they
// refuse input, before changing anything, and throw only on unexpected failures.
// The page script is imported by the same URL the page uses (no ?v= query), or the
// actions would get a second copy of the page state.
import { App } from "./script.js";
import { SCAM_TYPES, PAYMENT_METHODS, CHANNELS, EVIDENCE } from "./data.js";
import { DESKS } from "./desks.js";

const ids = (list) => list.map((item) => item.id);

/**
 * Describes the site's operations as actions the agents can call.
 *
 * The runtime validates arguments against inputSchema before execute runs, and asks the
 * visitor to confirm "irreversible" actions first.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.updateDraftAction());
    actions.register(SiteActions.setEvidenceAction());
    actions.register(SiteActions.reportDraftAction());
    actions.register(SiteActions.listDesksAction());
    actions.register(SiteActions.shareAction());
    actions.register(SiteActions.statusAction());
  }

  /** The read action that returns the visitor's case and the steps that apply. */
  static readStateAction() {
    return {
      name: "get_case_state",
      description:
        "Read the visitor's draft report, the fields still missing, their evidence checklist, the first-hour steps that apply to them with official links (confirmed false means the address still needs checking), the emergency numbers, today's date and the draft's version. Call it before answering about their case or next steps, and again in each turn that needs it: the visitor can also edit the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  /** Return a fresh copy of the page state. */
  static readState() {
    return App.page.getState();
  }

  /** The write that saves what the visitor told the assistant into the draft. */
  static updateDraftAction() {
    return {
      name: "update_draft",
      description:
        "Call it only when the visitor asks, or gives details to put in the report. Saves them in the draft shown on the page; only the fields you pass change, and an empty string clears one. Never ask for the visitor's own name, ID number, address or phone: the report does not need them. Returns the new version and the fields still missing. Does not send anything.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          scamType: { type: "string", enum: ["", ...ids(SCAM_TYPES)], description: "Type of scam, as the visitor described it." },
          incidentDate: { type: "string", format: "date", description: "Date it happened, YYYY-MM-DD, not after today." },
          amountIdr: { type: "integer", minimum: 0, maximum: 10000000000000, description: "Amount lost in rupiah, whole number." },
          paymentMethod: { type: "string", enum: ["", ...ids(PAYMENT_METHODS)], description: "How the visitor paid, or none if no money was sent." },
          channel: { type: "string", enum: ["", ...ids(CHANNELS)], description: "Where the scammer contacted the visitor." },
          scammerIds: { type: "string", maxLength: 500, description: "The scammer's account number, phone number or profile, as given." },
          narrative: { type: "string", maxLength: 2000, description: "What happened, in order, in the visitor's own words." },
        },
      },
      execute: SiteActions.updateDraft,
    };
  }

  /** Save draft fields through the page's own function. */
  static updateDraft(args) {
    return App.page.updateDraft(args);
  }

  /** The write that ticks off evidence the visitor holds. */
  static setEvidenceAction() {
    const properties = {};
    for (const item of EVIDENCE) {
      properties[item.id] = { type: "boolean", description: item.label };
    }
    return {
      name: "set_evidence",
      description:
        "Call it only when the visitor asks, or says which evidence they have. Marks evidence items as held (true) or not (false) in the checklist on the page. Pass only the items that change. Returns the new version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["have"],
        properties: {
          have: {
            type: "object",
            additionalProperties: false,
            description: "Evidence item to true or false.",
            properties,
          },
        },
      },
      execute: SiteActions.setEvidence,
    };
  }

  /** Save the checklist through the page's own function. */
  static setEvidence(args) {
    return App.page.setEvidence(args.have);
  }

  /** The read that returns the report as plain text. */
  static reportDraftAction() {
    return {
      name: "get_report_draft",
      description:
        "Read the report as plain text, built from the current draft, with the fields still missing. Call it when the visitor wants to see or copy their report. Does not send anything.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.reportDraft,
    };
  }

  /** Build the report text through the page's own function. */
  static reportDraft() {
    return {
      ok: true,
      text: App.page.generateReportText(),
      missingFields: App.page.missingFields(),
    };
  }

  /** The read that lists the demo desks and what was already shared with each. */
  static listDesksAction() {
    return {
      name: "list_desks",
      description:
        "List the two fictional demo desks the visitor can share their report with (a mock police cyber unit and a mock bank fraud unit), what each is for, a link to its page, and what was already shared with it. Call it before you offer to share, and when you give the visitor a desk's link. Changes nothing and contacts no desk.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.listDesks,
    };
  }

  /** Read the desks through the page's own function. */
  static listDesks() {
    return { ok: true, desks: App.page.listDesks() };
  }

  /** The irreversible action: share the report with one demo desk. */
  static shareAction() {
    return {
      name: "share_report",
      description:
        "Share the report with one demo desk. Call it only when the visitor asks or agrees to share with that desk. In the turn you call it, first call website_get_case_state and wait for its result: this needs its current version, and results from earlier turns are not kept. The browser shows the visitor exactly what will be shared and asks them to approve. The site refuses when details are missing, the version is stale, or this version was already shared with that desk. Both desks are fictional demonstrations: nothing reaches a real agency or bank. If the result says unknown, do not retry: tell the visitor it is not known whether it arrived and let them decide.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["desk", "expectedVersion"],
        properties: {
          desk: {
            type: "string",
            enum: DESKS.map((desk) => desk.id),
            description: "Which desk: cybercrime for the mock police cyber unit, bankfraud for the mock bank fraud unit.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "The latest draft version in this turn: from website_get_case_state, or from a draft change made after that read.",
          },
        },
      },
      execute: SiteActions.share,
    };
  }

  /**
   * Share through the same function the page's own button uses.
   *
   * :return: The receipt, or {ok: false, reason} when the site or the desk refuses it.
   */
  static share(args) {
    return App.page.shareReport(args);
  }

  /** The read that asks a desk for the status of a report already shared with it. */
  static statusAction() {
    return {
      name: "check_report_status",
      description:
        "Ask one demo desk for the status of the report already shared with it, and any note its admin left. Sends no report content and needs no reference from you: the page keeps it. Call it when the visitor asks whether a desk received or handled their report.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["desk"],
        properties: {
          desk: {
            type: "string",
            enum: DESKS.map((desk) => desk.id),
            description: "Which desk: cybercrime or bankfraud.",
          },
        },
      },
      execute: SiteActions.status,
    };
  }

  /** Ask the desk through the page's own function. */
  static status(args) {
    return App.page.checkShareStatus(args.desk);
  }
}
// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
