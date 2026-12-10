// Public read shared through the action bridge. It cannot read reports or the inbox.
import { THEFT_TYPES, filingGuide } from "../js/desk-data.js";
import { ALLOWED_CALLER_ORIGINS } from "../js/config.js";

class BridgeActions {
  static registerActions(actions) {
    actions.register(BridgeActions.guideAction());
  }

  static guideAction() {
    return {
      name: "get_filing_requirements",
      description:
        "Read public preparation guidance for a physical-theft report, including urgent steps, the fictional demo process, source links and a non-official checklist. Pass theftType for property-specific items. This desk is not the police and the read changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: [...ALLOWED_CALLER_ORIGINS],
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          theftType: {
            type: "string",
            enum: THEFT_TYPES.map((type) => type.id),
            description: "Type of stolen property. Leave out when unknown.",
          },
        },
      },
      execute: BridgeActions.guide,
    };
  }

  static guide(args) {
    return filingGuide(args && args.theftType);
  }
}

export const registerActions = BridgeActions.registerActions;
