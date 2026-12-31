// Mounts the assistant inside the existing page. Load it with:
//   <script type="module" src="site.js"></script>
// The page needs the mount markup from assistant-section.html.
// reviewDetails() below reads the page object through the same URL index.html loads.
import { App } from "./script.js";
import { INCIDENT_KINDS, SCAM_TYPES, THEFT_TYPES, PAYMENT_METHODS, CHANNELS } from "./data.js";
import { LANGUAGES, t, tIn, formatIdr } from "./i18n.js";
import { watchProviderErrors } from "./ai-help.js";
import { polishChat } from "./chat-chrome.js";

/**
 * Boots the browser runtime in the page's assistant section.
 *
 * It points the runtime at this folder, so the manifest, network and actions load from
 * the same place as the page. Before each irreversible action, it shows its own
 * confirmation dialog, written for the visitor.
 */
export class AssistantMount {
  static PARTNER_WAIT_MS = 60_000;
  static partnerWaiters = new Map();
  static slowPartner = null;

  /**
   * The first chat message once the visitor has a key: what the assistant can do here, in
   * the active language.
   */
  static get GREETING() {
    return t("greeting");
  }

  /**
   * The confirmation dialog's words for each irreversible action, in the active language.
   * Name each button after what it does, so that "Cancel" never has two meanings. With no
   * irreversible action, leave this empty.
   */
  static get DIALOGS() {
    return {
      share_report: {
        title: t("dialog.share.title"),
        sentence: t("dialog.share.sentence"),
        confirm: t("dialog.share.confirm"),
        decline: t("dialog.share.decline"),
      },
    };
  }

  /**
   * Show the assistant's status by its dictionary key. The key stays on the element as
   * data-i18n, so a language switch rewrites the status that is showing now.
   *
   * :param key: The dictionary key of the status.
   */
  static showStatus(key) {
    const status = document.querySelector("#assistant-status");
    status.setAttribute("data-i18n", key);
    status.textContent = t(key);
  }

  /**
   * Boot the runtime and report the result in the status line.
   *
   * :return: The runtime engine, or null when boot failed.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      // Load the runtime here, so a missing or broken runtime is reported too.
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      booted.engine.trace?.addEventListener("event", AssistantMount.onTraceEvent);
      // A real provider needs the visitor's key unless this site pays through its
      // publisher-funded server proxy. Mock mode also needs no visitor key.
      const needsKey = !booted.engine.mockLLM
        && !booted.engine.publisherFundedLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      AssistantMount.showStatus(needsKey ? "status.needsKey" : "status.connected");
      AssistantMount.greet(needsKey ? "greeting.needsKey" : "greeting");
      polishChat(document);
      return booted.engine;
    } catch (error) {
      // The page must keep working without the assistant.
      AssistantMount.showStatus("status.failed");
      status.dataset.state = "error";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Replace the runtime's general first chat message with GREETING. "New chat" keeps the
   * first message, so the greeting stays for the whole visit.
   */
  static greet(key = "greeting") {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = t(key);
      // Remember which greeting this is, so a language switch can rewrite it.
      first.dataset.cbGreeting = key;
    }
  }

  /**
   * After a language switch, show the greeting in the new language, but only while it is the
   * only message in the chat. Once the visitor has written, the conversation stays as it was.
   */
  static regreet() {
    const messages = document.querySelectorAll("#ns-msgs .ns-msg");
    if (messages.length !== 1 || !messages[0].classList.contains("bot")) {
      return;
    }
    const key = messages[0].dataset.cbGreeting;
    const known = key && LANGUAGES.map((lang) => tIn(lang, key)).includes(messages[0].textContent);
    if (known) {
      messages[0].textContent = t(key);
    }
  }

  /**
   * Ask the visitor to confirm actions before they run. One of this page's actions listed
   * in DIALOGS gets this page's dialog. Anything else, such as a partner site's action,
   * gets the runtime's own dialog.
   *
   * :param items: The actions waiting for confirmation, each with action, origin, effect
   *   and arguments.
   * :return: True when the visitor confirms.
   * :raises Error: The site's reason, when its own check refuses the action, or when a
   *   chat form bundles one of this page's DIALOGS actions with other actions.
   */
  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    // This page's dialog shows one action with its details and runs the site's own check.
    // A chat form that bundles such an action with others would skip both, so nothing
    // runs.
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(t("dialog.bundled", {action: AssistantMount.DIALOGS[item.action].confirm}));
        }
      }
    }
    // A partner's action can have the same name as one of this page's. It gets the
    // runtime's dialog, which names the partner's origin, and this page's check never runs.
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        // A dialog would offer a button that cannot work. The runtime runs nothing
        // and gives the agent this reason as an "Error from tool" message.
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /**
   * Ask the visitor, with the runtime's consent card, whether to contact a partner site.
   * Focus the card while it waits, then put focus back in the chat.
   *
   * :param info: What the card shows, such as the partner's label and host and the request.
   * :return: The card's answer, unchanged: "allow", "always" or "decline". The runtime
   *   allows the call when this returns nothing.
   */
  static async consent(info) {
    // defaultConsent() adds the card at once. The card has no role, and the stylesheet
    // hides the status line while it waits, so name the card and focus its title.
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    if (decision === "allow" || decision === "always") {
      AssistantMount.watchPartnerWait(info);
    }
    // Answering the card removes its buttons, so focus may fall to the page body.
    AssistantMount.keepFocusInChat();
    return decision;
  }

  /**
   * Watch an approved partner call and surface a calm notice after 60 seconds without a reply.
   */
  static watchPartnerWait(info) {
    const key = info?.peerOrigin || info?.peerLabel || "partner";
    const existing = AssistantMount.partnerWaiters.get(key);
    if (existing) clearTimeout(existing);
    const label = info?.peerLabel || info?.peerOrigin || "Partner";
    const timer = setTimeout(() => {
      AssistantMount.partnerWaiters.delete(key);
      AssistantMount.showPartnerWait(label);
    }, AssistantMount.PARTNER_WAIT_MS);
    if (timer && typeof timer.unref === "function") timer.unref();
    AssistantMount.partnerWaiters.set(key, timer);
  }

  /**
   * Clear partner-wait timers when a partner call or top-level turn ends.
   */
  static onTraceEvent(event) {
    const ev = event?.detail;
    if (!ev || ev.phase !== "end") return;
    if (ev.kind === "run") {
      AssistantMount.clearAllPartnerWaits();
    } else if (ev.kind === "remote_call" || (ev.kind === "remote_fetch" && ev.status === "error")) {
      AssistantMount.clearPartnerWait(ev.peerOrigin);
    }
  }

  static showPartnerWait(partnerLabel) {
    AssistantMount.slowPartner = partnerLabel;
    AssistantMount.renderPartnerWait();
  }

  static clearPartnerWait(key) {
    const timer = AssistantMount.partnerWaiters.get(key);
    if (timer) {
      clearTimeout(timer);
      AssistantMount.partnerWaiters.delete(key);
    }
    if (AssistantMount.slowPartner && (!key || AssistantMount.partnerWaiters.size === 0)) {
      AssistantMount.slowPartner = null;
      AssistantMount.renderPartnerWait();
    }
  }

  static clearAllPartnerWaits() {
    for (const timer of AssistantMount.partnerWaiters.values()) clearTimeout(timer);
    AssistantMount.partnerWaiters.clear();
    AssistantMount.slowPartner = null;
    AssistantMount.renderPartnerWait();
  }

  static renderPartnerWait() {
    const notice = document.getElementById("partner-wait-notice");
    if (!notice) return;
    if (!AssistantMount.slowPartner) {
      notice.hidden = true;
      notice.replaceChildren();
      return;
    }
    notice.hidden = false;
    notice.replaceChildren();
    const text = document.createElement("p");
    text.textContent = t("partner.slow", { partner: AssistantMount.slowPartner });
    const actions = document.createElement("div");
    actions.className = "actions";
    const details = document.createElement("button");
    details.type = "button";
    details.className = "button";
    details.setAttribute("data-goto", "details");
    details.textContent = t("partner.slowDetails");
    const dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.className = "button quiet";
    dismiss.setAttribute("data-dismiss-partner-wait", "true");
    dismiss.textContent = t("partner.slowDismiss");
    actions.append(details, dismiss);
    notice.append(text, actions);
  }

  /**
   * Name the newest consent card after its title, for screen readers. Move focus to that
   * title when focus is in the chat or on the page body, not from the page's own form.
   */
  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    // A visitor typing in the page's own form keeps focus, and their keystrokes.
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    // tabIndex -1 lets the title take focus. Enter cannot activate a title, so a stray
    // Enter answers nothing.
    title.tabIndex = -1;
    title.focus();
  }

  /**
   * Work out what the dialog says for one action: its words from DIALOGS, the readable
   * details and the exact call. This is plain data, so tests can check it.
   *
   * :param item: An action waiting for confirmation, with action, origin, effect and
   *   arguments.
   * :return: The title, sentence, button labels, details, exact call text and the
   *   site's refusal, if any.
   */
  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      // The dialog then opens the exact call, and the visitor decides.
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details: details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  /**
   * Give the readable details of one irreversible action, such as items, total, name,
   * email and what undoing it would cost, from the page's own read-only operations, so
   * no rule is copied here. When the operation's own check refuses the call, return
   * {refusal: reason}, and review() opens no dialog.
   *
   * :param action: The action name.
   * :param args: The action's arguments.
   * :return: Details by label, {refusal: reason}, or {} when the action has none.
   */
  static reviewDetails(action, args) {
    if (action === "share_report") {
      // The page's own read-only check, so the dialog never offers a button that cannot work.
      const check = App.page.checkShare(args.desk, args.expectedVersion);
      if (!check.ok) {
        return {refusal: check.reason};
      }
      const desk = check.desk;
      const report = App.page.reportForDesk(desk.id);
      // The labels and words are in the active language. The values the visitor typed are
      // shown as they will be sent.
      const none = t("text.notStated");
      const label = (list, id) => (list.find((item) => item.id === id) || {}).label || none;
      if (desk.id === "generalpolice") {
        return {
          [t("review.sentTo")]: t("review.sentToAgency", {desk: desk.name, role: desk.role}),
          [t("review.goesTo")]: new URL(desk.origin).host,
          [t("review.incidentKind")]: label(INCIDENT_KINDS, report.incidentKind),
          [t("review.theftType")]: label(THEFT_TYPES, report.theftType),
          [t("review.date")]: report.incidentDate,
          [t("review.location")]: report.incidentLocation,
          [t("review.property")]: report.propertyDescription,
          [t("review.identifiers")]: report.identifiers || none,
          [t("review.suspect")]: report.suspectOrWitness || none,
          [t("review.value")]: report.estimatedValueIdr === null ? none : formatIdr(report.estimatedValueIdr),
          [t("review.financialRisk")]: report.financialAccessAtRisk ? t("text.yes") : t("text.no"),
          [t("review.whatHappened")]: report.narrative,
          [t("review.notShared")]: t("review.notSharedValue"),
        };
      }
      return {
        [t("review.sentTo")]: t("review.sentToAgencyOrBank", {desk: desk.name, role: desk.role}),
        [t("review.goesTo")]: new URL(desk.origin).host,
        [t("review.scamType")]: label(SCAM_TYPES, report.scamType),
        [t("review.date")]: report.incidentDate,
        [t("review.amount")]: report.amountIdr === null ? none : formatIdr(report.amountIdr),
        [t("review.howPaid")]: label(PAYMENT_METHODS, report.paymentMethod),
        [t("review.channel")]: report.channel ? label(CHANNELS, report.channel) : none,
        [t("review.scammerIds")]: report.scammerIds || none,
        [t("review.whatHappened")]: report.narrative,
        [t("review.notShared")]: t("review.notSharedValue"),
      };
    }
    return {};
  }

  /**
   * Open the confirmation dialog: a question, a plain sentence, the readable details,
   * the exact call under "Technical details", and two buttons.
   *
   * :param content: What the dialog says, from dialogContent().
   * :param resolve: Receives true when the visitor confirms, and false otherwise.
   */
  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    // Start on the heading, which Enter cannot activate, so a stray Enter confirms nothing.
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = t("dialog.technical");
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      // Without readable details, open the exact call, so the visitor still sees it.
      exact.open = true;
    }
    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    // Escape also closes the dialog, without "confirm".
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    // The buttons sit in their own row, which the style sheet keeps in view while the details scroll.
    const actions = document.createElement("div");
    actions.className = "assistant-actions";
    actions.append(confirmButton, declineButton);
    dialog.append(exact, actions);
    document.body.append(dialog);
    dialog.showModal();
  }

  /**
   * Remove the closed dialog and report the visitor's choice.
   *
   * :param dialog: The dialog that just closed.
   * :param resolve: Receives true when the visitor pressed the confirm button.
   */
  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  /**
   * Share a report from a button on the Send page. It shows the same approval card as the
   * assistant, then runs the same function.
   *
   * :param deskId: The id of the desk whose Share button was pressed.
   */
  static async shareFromPage(deskId) {
    const message = document.querySelector("#desk-msg");
    const item = {
      action: "share_report",
      origin: new URL(document.URL).origin,
      effect: "irreversible",
      arguments: {desk: deskId, expectedVersion: App.page.version},
    };
    const content = AssistantMount.dialogContent(item);
    if (content.refusal) {
      if (message) {
        message.textContent = content.refusal;
        message.setAttribute("data-error", "true");
      }
      return;
    }
    const confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    if (!confirmed) {
      if (message) {
        message.textContent = t("dialog.nothingShared");
        message.setAttribute("data-error", "false");
      }
      return;
    }
    await App.page.shareReport(item.arguments);
  }

  /**
   * Put focus back in the chat input when a dialog or the consent card left it on the
   * page body. A chat form disables its controls when it is sent, so focus can fall to
   * the body, and the next Tab would start at the top of the page.
   */
  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

// Boot only in a browser. Node tests import this file to check the dialog's words.
if (typeof window !== "undefined") {
  // The page's own Share buttons ask for the approval card through this event. It is set up
  // before the assistant boots, so the buttons work even if the assistant fails to load.
  document.addEventListener("share-requested", (event) => AssistantMount.shareFromPage(event.detail.desk));
  // Provider errors in the chat get a short explanation in the visitor's language (ai-help.js).
  watchProviderErrors(document);
  document.addEventListener("language-changed", () => {
    AssistantMount.regreet();
    AssistantMount.renderPartnerWait();
  });
  document.getElementById("partner-wait-notice")?.addEventListener("click", (event) => {
    const dismiss = event.target?.closest ? event.target.closest("[data-dismiss-partner-wait]") : null;
    if (dismiss) AssistantMount.clearAllPartnerWaits();
  });
  await AssistantMount.start();
}


