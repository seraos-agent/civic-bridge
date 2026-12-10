// receive.html runs this. It listens for messages from the sites named in config.js and
// answers them from the desk's inbox. A message from any other origin is ignored.
//
// The page that sends the messages embeds receive.html in a hidden frame. The desk's admin
// page, embedded in the same page, reads the same stored inbox.

import { Inbox } from "./inbox.js";
import { handleRequest } from "./protocol.js";
import { DESK } from "./desk-data.js";
import { ALLOWED_CALLER_ORIGINS } from "./config.js";

const inbox = new Inbox(window.localStorage);

function announceReady() {
  // Tell each allowed site the receiver is up. The browser delivers a message only when the
  // target origin matches the page that embeds this one, so the others get nothing.
  for (const origin of ALLOWED_CALLER_ORIGINS) {
    try {
      window.parent.postMessage({ type: "desk-ready", desk: DESK.id }, origin);
    } catch {
      // A target that does not match is not an error here.
    }
  }
}

window.addEventListener("message", (event) => {
  if (!ALLOWED_CALLER_ORIGINS.includes(event.origin)) return;
  if (event.source !== window.parent) return;
  const response = handleRequest(inbox, event.data);
  if (response) event.source.postMessage(response, event.origin);
});

announceReady();
const note = document.getElementById("receiver-note");
if (note) {
  note.textContent = `${DESK.name} demonstration receiver is ready. It is not the police and sends nothing to a real agency.`;
}
