// The demo desks Civic Bridge can share a report with. Both are fictional demonstrations.
//
// This is the only place that names a destination. The assistant picks a desk by id from this
// list, never by address, so a model cannot send a report anywhere that is not listed here.
//
// Local setup: the desks run on other host names on this machine, as the README shows. Before
// hosting, replace each origin with the desk's public https address, with no trailing slash,
// and put the same addresses in civic_bridge.hocon and agent-manifest.json (see the README).

export const DESKS = [
  {
    id: "cybercrime",
    name: "Cybercrime Desk (Demo)",
    role: "Mock police cyber unit",
    origin: "http://localhost:8081",
    receiveUrl: "http://localhost:8081/receive.html",
    adminUrl: "http://localhost:8081/admin.html",
    pageUrl: "http://localhost:8081/",
    networkUrl: "http://localhost:8081/cybercrime_desk",
    purpose: "Receives online-scam reports for a demonstration of a police cyber unit's front desk.",
  },
  {
    id: "bankfraud",
    name: "Bank Fraud Desk (Demo)",
    role: "Mock bank fraud unit",
    origin: "http://[::1]:8083",
    receiveUrl: "http://[::1]:8083/receive.html",
    adminUrl: "http://[::1]:8083/admin.html",
    pageUrl: "http://[::1]:8083/",
    networkUrl: "http://[::1]:8083/bank_fraud_desk",
    purpose: "Receives scam-payment reports for a demonstration of a bank's fraud unit.",
  },
];

/** The desk with this id, or undefined. */
export function deskById(id) {
  return DESKS.find((desk) => desk.id === id);
}
