// The only allowed report destinations. All are fictional demonstrations.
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
    purpose: "Receives eligible scam-payment reports for a demonstration of a bank's fraud unit.",
  },
  {
    id: "generalpolice",
    name: "General Police Desk (Demo)",
    role: "Mock general police front desk",
    origin: "https://civic-bridge-general-police-desk.vercel.app",
    receiveUrl: "https://civic-bridge-general-police-desk.vercel.app/receive.html",
    adminUrl: "https://civic-bridge-general-police-desk.vercel.app/admin.html",
    pageUrl: "https://civic-bridge-general-police-desk.vercel.app",
    networkUrl: "https://civic-bridge-general-police-desk.vercel.app/general_police_desk",
    purpose: "Receives physical-theft reports for a demonstration of a general police front desk.",
  },
];

const BANK_PAYMENT_METHODS = new Set(["bank_transfer", "e_wallet", "qris", "card"]);

/** The desk with this id, or undefined. */
export function deskById(id) {
  return DESKS.find((desk) => desk.id === id);
}

/** Pure deterministic routing decision for one desk and draft. */
export function deskEligibility(deskId, draft = {}) {
  if (!deskById(deskId)) {
    return { eligible: false, ineligibleReason: "Unknown desk." };
  }
  if (!draft.incidentKind) {
    return { eligible: false, ineligibleReason: "Choose whether this is an online scam or physical theft first." };
  }
  if (draft.incidentKind === "physical_theft") {
    return deskId === "generalpolice"
      ? { eligible: true, ineligibleReason: "" }
      : { eligible: false, ineligibleReason: "Physical-theft reports can only go to the General Police Desk." };
  }
  if (draft.incidentKind === "online_scam") {
    if (deskId === "cybercrime") return { eligible: true, ineligibleReason: "" };
    if (deskId === "generalpolice") {
      return { eligible: false, ineligibleReason: "The General Police Desk accepts physical-theft reports only." };
    }
    if (BANK_PAYMENT_METHODS.has(draft.paymentMethod)) return { eligible: true, ineligibleReason: "" };
    return {
      eligible: false,
      ineligibleReason: "The Bank Fraud Desk accepts online scams paid by bank transfer, e-wallet, QRIS or card only.",
    };
  }
  return { eligible: false, ineligibleReason: "Choose a valid incident kind first." };
}
