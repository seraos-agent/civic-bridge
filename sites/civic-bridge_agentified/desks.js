// The only allowed report destinations. All are fictional demonstrations.
// Desk names are proper names and stay the same in both languages. Role and purpose follow
// the active language through localize().
import { localize, t } from "./i18n.js";

export const DESKS = [
  {
    id: "cybercrime",
    name: "Cybercrime Desk (Demo)",
    role: { en: "Mock police cyber unit", id: "Tiruan unit siber kepolisian" },
    origin: "https://civic-bridge-cybercrime-desk.vercel.app",
    receiveUrl: "https://civic-bridge-cybercrime-desk.vercel.app/receive.html",
    adminUrl: "https://civic-bridge-cybercrime-desk.vercel.app/admin.html",
    pageUrl: "https://civic-bridge-cybercrime-desk.vercel.app/",
    networkUrl: "https://civic-bridge-cybercrime-desk.vercel.app/cybercrime_desk",
    purpose: {
      en: "Receives online-scam reports for a demonstration of a police cyber unit's front desk.",
      id: "Menerima laporan penipuan online untuk demonstrasi loket depan unit siber kepolisian.",
    },
  },
  {
    id: "bankfraud",
    name: "Bank Fraud Desk (Demo)",
    role: { en: "Mock bank fraud unit", id: "Tiruan unit penipuan bank" },
    origin: "https://civic-bridge-bank-fraud-desk.vercel.app",
    receiveUrl: "https://civic-bridge-bank-fraud-desk.vercel.app/receive.html",
    adminUrl: "https://civic-bridge-bank-fraud-desk.vercel.app/admin.html",
    pageUrl: "https://civic-bridge-bank-fraud-desk.vercel.app/",
    networkUrl: "https://civic-bridge-bank-fraud-desk.vercel.app/bank_fraud_desk",
    purpose: {
      en: "Receives eligible scam-payment reports for a demonstration of a bank's fraud unit.",
      id: "Menerima laporan pembayaran penipuan yang memenuhi syarat untuk demonstrasi unit penipuan sebuah bank.",
    },
  },
  {
    id: "generalpolice",
    name: "General Police Desk (Demo)",
    role: { en: "Mock general police front desk", id: "Tiruan loket depan kepolisian umum" },
    origin: "https://civic-bridge-general-police-desk.vercel.app",
    receiveUrl: "https://civic-bridge-general-police-desk.vercel.app/receive.html",
    adminUrl: "https://civic-bridge-general-police-desk.vercel.app/admin.html",
    pageUrl: "https://civic-bridge-general-police-desk.vercel.app",
    networkUrl: "https://civic-bridge-general-police-desk.vercel.app/general_police_desk",
    purpose: {
      en: "Receives physical-theft reports for a demonstration of a general police front desk.",
      id: "Menerima laporan pencurian fisik untuk demonstrasi loket depan kepolisian umum.",
    },
  },
].map((desk) => localize(desk));

const BANK_PAYMENT_METHODS = new Set(["bank_transfer", "e_wallet", "qris", "card"]);

/** The desk with this id, or undefined. */
export function deskById(id) {
  return DESKS.find((desk) => desk.id === id);
}

/** Pure deterministic routing decision for one desk and draft. The reason is in the active language. */
export function deskEligibility(deskId, draft = {}) {
  if (!deskById(deskId)) {
    return { eligible: false, ineligibleReason: t("route.unknown") };
  }
  if (!draft.incidentKind) {
    return { eligible: false, ineligibleReason: t("missing.incidentKind") };
  }
  if (draft.incidentKind === "physical_theft") {
    return deskId === "generalpolice"
      ? { eligible: true, ineligibleReason: "" }
      : { eligible: false, ineligibleReason: t("route.theftOnlyGeneral") };
  }
  if (draft.incidentKind === "online_scam") {
    if (deskId === "cybercrime") return { eligible: true, ineligibleReason: "" };
    if (deskId === "generalpolice") {
      return { eligible: false, ineligibleReason: t("route.generalTheftOnly") };
    }
    if (BANK_PAYMENT_METHODS.has(draft.paymentMethod)) return { eligible: true, ineligibleReason: "" };
    return {
      eligible: false,
      ineligibleReason: t("route.bankPayments"),
    };
  }
  return { eligible: false, ineligibleReason: t("route.invalidKind") };
}
