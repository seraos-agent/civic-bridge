// This site's actions for its own page. The desk's page does not host an assistant, but the
// manifest names this module because the build checks that the actions the network may use
// are registered. It wraps the same data the shared read in bridge/bridge-actions.js returns.
import { SCAM_TYPES, filingGuide } from "./js/desk-data.js";

class SiteActions {
  /**
   * Register the desk's read of public guidance.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.guideAction());
  }

  /** The read that returns what to bring and how the desk works. */
  static guideAction() {
    return {
      name: "get_filing_requirements",
      description:
        "Read what a person should give this demo desk after a scam payment, the first-hour steps for money, how the desk's demo process works, the status labels it uses and where the guidance comes from. Pass scamType to add the extra items for that type. Public guidance only. Changes nothing. Call it before answering what to give the bank or what to do first.",
      effect: "read",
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
      execute: SiteActions.guide,
    };
  }

  /** Return the guidance. */
  static guide(args) {
    return filingGuide(args && args.scamType);
  }
}

export const registerActions = SiteActions.registerActions;
