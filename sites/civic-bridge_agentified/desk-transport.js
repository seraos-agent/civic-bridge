// How Civic Bridge talks to a desk: a hidden frame of the desk's receive.html and
// postMessage. This is the only code that contacts a desk.
//
// Rules this file keeps:
// - It loads a desk's frame only when something asks it to, which happens after the visitor
//   approved sharing a report or opened that desk's role page. Nothing contacts a desk on load.
// - It accepts an answer only from the desk's own origin and only from the frame it made.
// - A request that gets no answer is reported as "unknown outcome". It is never repeated here.

const READY_TIMEOUT_MS = 6000;
const REPLY_TIMEOUT_MS = 8000;
const PING_EVERY_MS = 250;

function randomId() {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export class IframeChannel {
  /**
   * :param doc: The page's document, where the hidden frames are added.
   */
  constructor(doc) {
    this.doc = doc;
    this.frames = new Map();
  }

  /** Make the frame for a desk, once, and return its window. */
  #frameFor(desk) {
    let frame = this.frames.get(desk.id);
    if (!frame) {
      frame = this.doc.createElement("iframe");
      frame.src = desk.receiveUrl;
      frame.title = `${desk.name} receiver`;
      frame.setAttribute("aria-hidden", "true");
      frame.tabIndex = -1;
      frame.style.cssText = "position:absolute;width:0;height:0;border:0;visibility:hidden";
      this.doc.body.appendChild(frame);
      this.frames.set(desk.id, frame);
    }
    return frame;
  }

  /**
   * Send a request to a desk and wait for the answer.
   *
   * :param desk: A desk from desks.js.
   * :param action: "submit" or "status".
   * :param payload: What the desk's protocol expects for that action.
   * :return: The desk's answer, or {ok: false, reason, field, unknown} when none came in time.
   */
  async request(desk, action, payload) {
    const frame = this.#frameFor(desk);
    const win = frame.contentWindow;
    const waitFor = (id, timeoutMs) =>
      new Promise((resolve) => {
        const onMessage = (event) => {
          const message = event.data;
          if (event.origin !== desk.origin || event.source !== win) return;
          if (!message || message.type !== "desk-response" || message.id !== id) return;
          cleanup();
          resolve(message);
        };
        const timer = setTimeout(() => {
          cleanup();
          resolve(null);
        }, timeoutMs);
        const cleanup = () => {
          clearTimeout(timer);
          globalThis.removeEventListener("message", onMessage);
        };
        globalThis.addEventListener("message", onMessage);
      });

    // The frame may still be loading, so ask "ping" until the desk answers.
    const deadline = Date.now() + READY_TIMEOUT_MS;
    let ready = false;
    while (!ready && Date.now() < deadline) {
      const id = randomId();
      const answer = waitFor(id, PING_EVERY_MS);
      win.postMessage({ type: "desk-request", id, action: "ping" }, desk.origin);
      ready = Boolean(await answer);
    }
    if (!ready) {
      // Nothing was sent, so this is a plain failure, not an unknown outcome.
      return { ok: false, reason: `${desk.name} did not answer. Is it running?`, field: "unreachable", unknown: false };
    }

    const id = randomId();
    const answer = waitFor(id, REPLY_TIMEOUT_MS);
    win.postMessage({ type: "desk-request", id, action, payload }, desk.origin);
    const reply = await answer;
    if (!reply) {
      return {
        ok: false,
        reason: `${desk.name} did not confirm in time, so it is not known whether it arrived. Check its status before you try again.`,
        field: "timeout",
        unknown: true,
      };
    }
    const { type, id: replyId, ...result } = reply;
    return result;
  }
}
