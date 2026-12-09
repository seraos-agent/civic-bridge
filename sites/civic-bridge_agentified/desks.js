// The demo desks Civic Bridge can share a report with. Both are fictional demonstrations.
//
// This is the only place that names a destination. The assistant picks a desk by id from this
// list, never by address, so a model cannot send a report anywhere that is not listed here.
//
// These are the desks' public Vercel addresses. If a desk moves, replace its origin with the new
// https address, with no trailing slash, and put the same addresses in civic_bridge.hocon and
// agent-manifest.json (see the README).

export const DESKS = [
  {
    id: "cybercrime",
    name: "Cybercrime Desk (Demo)",
    role: "Mock police cyber unit",
    origin: "https://civic-bridge-cybercrime-desk.vercel.app",
    receiveUrl: "https://civic-bridge-cybercrime-desk.vercel.app/receive.html",
    adminUrl: "https://civic-bridge-cybercrime-desk.vercel.app/admin.html",
    pageUrl: "https://civic-bridge-cybercrime-desk.vercel.app/",
    networkUrl: "https://civic-bridge-cybercrime-desk.vercel.app/cybercrime_desk",
    purpose: "Receives online-scam reports for a demonstration of a police cyber unit's front desk.",
  },
  {
    id: "bankfraud",
    name: "Bank Fraud Desk (Demo)",
    role: "Mock bank fraud unit",
    origin: "https://civic-bridge-bank-fraud-desk.vercel.app",
    receiveUrl: "https://civic-bridge-bank-fraud-desk.vercel.app/receive.html",
    adminUrl: "https://civic-bridge-bank-fraud-desk.vercel.app/admin.html",
    pageUrl: "https://civic-bridge-bank-fraud-desk.vercel.app/",
    networkUrl: "https://civic-bridge-bank-fraud-desk.vercel.app/bank_fraud_desk",
    purpose: "Receives scam-payment reports for a demonstration of a bank's fraud unit.",
  },
];

/** The desk with this id, or undefined. */
export function deskById(id) {
  return DESKS.find((desk) => desk.id === id);
}
