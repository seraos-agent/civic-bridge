// The messages this desk understands. This is pure logic, so tests can run it without a browser.
//
// A page that embeds receive.html sends {type: "desk-request", id, action, payload} and gets
// {type: "desk-response", id, ok, ...} back. The glue that checks who sent the message is in
// receiver.js. The checks on what the message says are in inbox.js.

import { DESK } from "./desk-data.js";

const MAX_ID_LENGTH = 64;

/**
 * Answer one request.
 *
 * :param inbox: The desk's Inbox.
 * :param message: The data of a message event.
 * :return: The response object, or null when the message is not a desk request at all.
 */
export function handleRequest(inbox, message) {
  if (!message || typeof message !== "object" || message.type !== "desk-request") return null;
  const id = message.id;
  if (typeof id !== "string" || id.length === 0 || id.length > MAX_ID_LENGTH) return null;
  const reply = (result) => ({ type: "desk-response", id, ...result });

  switch (message.action) {
    case "ping":
      return reply({ ok: true, desk: DESK.id, name: DESK.name, role: DESK.role });
    case "submit":
      return reply(inbox.submit(message.payload));
    case "status":
      return reply(inbox.status(message.payload && message.payload.reference));
    default:
      return reply({ ok: false, reason: "Unknown action.", field: "action" });
  }
}
