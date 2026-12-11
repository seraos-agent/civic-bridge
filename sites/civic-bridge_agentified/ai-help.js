// Friendly help for AI provider errors in the chat. The runtime writes a provider failure as a
// bot message that starts with "⚠", in English and in the provider's own words. This page adds
// a short explanation in the visitor's language under that message, with a way to AI settings.
// It never removes or rewrites the runtime's text: the help is appended after it.
import { getLanguage, tIn } from "./i18n.js";

/**
 * Known provider errors, first match wins. A missing key and an unknown model come first,
 * because their messages are the runtime's own and must not be read as an HTTP status.
 * Status codes are matched as whole numbers, so "4021" or "1402" does not count.
 */
const RULES = [
  { kind: "noKey", pattern: /An AI provider key is required|To start, (?:connect an AI provider|add an AI provider key)/i },
  { kind: "model", pattern: /is not published by this upstream/i },
  { kind: "balance", pattern: /\b402\b|insufficient[_ ]funds|insufficient (?:balance|credits?)/i },
  { kind: "region", pattern: /\b421\b|misdirected request/i },
  { kind: "key", pattern: /\b40[13]\b|invalid[_ ]api[_ ]key|incorrect api key/i },
  { kind: "rate", pattern: /\b429\b|rate[_ -]?limit|too many requests|quota/i },
  { kind: "network", pattern: /failed to fetch|networkerror|\bCORS\b|couldn.t connect|load failed/i },
];

/**
 * Explain a provider error in plain words.
 *
 * :param text: The error text, as the runtime shows it (with or without the leading "⚠").
 * :param lang: "id" or "en". Defaults to the active language.
 * :return: {kind, title, advice}, or null when the text is not a known provider error.
 */
export function friendlyProviderError(text, lang = getLanguage()) {
  const message = String(text || "");
  const rule = RULES.find((entry) => entry.pattern.test(message));
  if (!rule) return null;
  return {
    kind: rule.kind,
    title: tIn(lang, `error.${rule.kind}.title`),
    advice: tIn(lang, `error.${rule.kind}.advice`),
  };
}

// The original error text of each message that got help, so a language switch can rebuild it.
const ORIGINALS = new WeakMap();
const MARK = "data-cb-help";

/**
 * Build the help block for one error.
 *
 * :param doc: The document that creates the elements.
 * :param help: The result of friendlyProviderError().
 * :param original: The runtime's text, shown under "Technical details".
 * :param lang: The language of the button and summary.
 * :return: The block element.
 */
function helpBlock(doc, help, original, lang) {
  const block = doc.createElement("div");
  block.setAttribute("class", "cb-error-help");
  block.setAttribute("data-kind", help.kind);
  const title = doc.createElement("strong");
  title.setAttribute("class", "cb-error-title");
  title.textContent = help.title;
  const advice = doc.createElement("p");
  advice.textContent = help.advice;
  // shell.js handles [data-goto] clicks inside .cb-error-help, so this opens the settings page
  // with the same rules as the sidebar.
  const open = doc.createElement("button");
  open.setAttribute("type", "button");
  open.setAttribute("class", "button primary");
  open.setAttribute("data-goto", "settings");
  open.textContent = tIn(lang, "error.open");
  const details = doc.createElement("details");
  const summary = doc.createElement("summary");
  summary.textContent = tIn(lang, "error.technical");
  const pre = doc.createElement("pre");
  pre.textContent = original;
  details.append(summary, pre);
  block.append(title, advice, open, details);
  return block;
}

/**
 * Add the help block to one bot message, once. A message that is not a known provider error
 * is marked too, so it is not checked again.
 *
 * :param message: A bot message element from the chat.
 * :param doc: The document that creates the elements.
 * :param lang: The language of the help. Defaults to the active language.
 * :return: True when help was added.
 */
export function decorateErrorMessage(message, doc, lang = getLanguage()) {
  if (!message || message.getAttribute(MARK)) return false;
  const original = String(message.textContent || "").trim();
  if (!original.startsWith("⚠")) return false;
  const help = friendlyProviderError(original, lang);
  if (!help) {
    message.setAttribute(MARK, "none");
    return false;
  }
  ORIGINALS.set(message, original);
  message.setAttribute(MARK, "shown");
  message.appendChild(helpBlock(doc, help, original, lang));
  return true;
}

/**
 * Rebuild the help under one message in another language, keeping the runtime's text.
 *
 * :param message: A message that decorateErrorMessage() helped.
 * :param doc: The document that creates the elements.
 * :param lang: The new language.
 */
export function retranslateErrorMessage(message, doc, lang = getLanguage()) {
  const original = ORIGINALS.get(message);
  const help = original ? friendlyProviderError(original, lang) : null;
  if (!help) return;
  for (const old of message.querySelectorAll(".cb-error-help")) old.remove();
  message.appendChild(helpBlock(doc, help, original, lang));
}

/**
 * Watch the chat for provider errors. The runtime adds #ns-msgs when it boots, so this
 * watches #agent-app, which is in the page from the start.
 *
 * :param doc: The page document.
 */
export function watchProviderErrors(doc) {
  const app = doc.getElementById("agent-app");
  if (!app || typeof MutationObserver !== "function") return;
  const scan = () => {
    for (const message of doc.querySelectorAll(`#ns-msgs .ns-msg.bot:not([${MARK}])`)) {
      decorateErrorMessage(message, doc);
    }
  };
  new MutationObserver(scan).observe(app, { childList: true, subtree: true });
  doc.addEventListener("language-changed", () => {
    for (const message of doc.querySelectorAll(`#ns-msgs .ns-msg.bot[${MARK}="shown"]`)) {
      retranslateErrorMessage(message, doc);
    }
  });
  scan();
}
