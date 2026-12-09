// The reads this desk shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this desk's network, the bridge loads this module in a hidden frame on this origin.
//
// It shares one read, of public guidance only. Nothing here reads case data or the inbox,
// so it is safe to share with every site ("*"), as the owner confirmed.
import { SCAM_TYPES, filingGuide } from "../js/desk-data.js";

class BridgeActions {
  /** Every site on the web. Used only because the read returns public guidance. */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared read.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.guideAction());
  }

  /** The shared read of what to bring and how the desk works. */
  static guideAction() {
    return {
      // The page's own action has the same name and input, so the network's instructions fit both.
      name: "get_filing_requirements",
      description:
        "Read what a person should give this demo desk after a scam payment, the first-hour steps for money, how the desk's demo process works, the status labels it uses and where the guidance comes from. Pass scamType to add the extra items for that type. Public guidance only. Changes nothing. Call it before answering what to give the bank or what to do first.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          scamType: {
            type: "string",
            enum: SCAM_TYPES.map((type) => type.id),
            description: "Type of scam, to add the extra items for it. Leave out when unknown.",
          },
        },
      },
      execute: BridgeActions.guide,
    };
  }

  /** Return the guidance. */
  static guide(args) {
    return filingGuide(args && args.scamType);
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
