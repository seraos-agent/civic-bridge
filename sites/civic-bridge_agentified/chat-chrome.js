// Tidies the chat area the runtime draws, from the site side only: the runtime folder stays
// as shipped. It moves the prompt chips above the input, and puts the input's placeholder and
// the button names in the page's language. The runtime writes its own English placeholder
// back after each turn, so a MutationObserver translates it again.
import { t } from "./i18n.js";

// The placeholders the runtime writes: idle, and while a turn is running.
const RUNTIME_IDLE = "Type a request…";
const RUNTIME_BUSY = "Add guidance while the agents work…";

/**
 * The placeholder to show for the runtime's own value, or null when the value is not one the
 * runtime writes, so a placeholder this page already set is left alone.
 */
export function chatPlaceholder(runtimeValue) {
  if (runtimeValue === RUNTIME_IDLE) return t("chat.placeholder");
  if (runtimeValue === RUNTIME_BUSY) return t("chat.placeholderBusy");
  return null;
}

/** Translate the input and its two buttons to the active language. */
function translateControls(doc) {
  const input = doc.getElementById("ns-input");
  const bar = input && input.closest(".ns-inputbar");
  if (input) {
    const busy = bar && bar.dataset.turnActive === "true";
    input.setAttribute("placeholder", t(busy ? "chat.placeholderBusy" : "chat.placeholder"));
    input.setAttribute("aria-label", t("chat.placeholder"));
  }
  const send = doc.getElementById("ns-send");
  if (send) send.setAttribute("aria-label", t("chat.send"));
  const newChat = doc.getElementById("ns-newchat");
  if (newChat) {
    newChat.setAttribute("aria-label", t("chat.newChat"));
    newChat.setAttribute("title", t("chat.newChat"));
  }
}

/**
 * Apply the tidy-up once the runtime has drawn the chat. Safe to call more than once.
 *
 * :param doc: The page's document.
 */
export function polishChat(doc) {
  const input = doc.getElementById("ns-input");
  const bar = input && input.closest(".ns-inputbar");
  if (!input || !bar) return;

  // The chips sit just above the input, where a visitor looks before typing.
  const chips = doc.getElementById("suggestions");
  if (chips && chips.nextElementSibling !== bar) bar.before(chips);

  translateControls(doc);
  if (input.dataset.cbPolished) return;
  input.dataset.cbPolished = "true";

  new MutationObserver(() => {
    const next = chatPlaceholder(input.getAttribute("placeholder"));
    if (next !== null) input.setAttribute("placeholder", next);
  }).observe(input, { attributes: true, attributeFilter: ["placeholder"] });

  doc.addEventListener("language-changed", () => translateControls(doc));
}
