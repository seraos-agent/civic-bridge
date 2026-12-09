// Static reference data for Civic Bridge: an independent guide for victims of online
// scams in Indonesia. This is not an official service and does not speak for any agency.
//
// Procedures change. Every entry names where it came from and when it was last checked,
// so a maintainer can re-verify it. The assistant reads this data through a site action;
// it is never copied into the agent's instructions.

export const LAST_CHECKED = "2026-12-06";

export const EMERGENCY = {
  police: { label: "Police emergency", number: "110" },
  general: { label: "National emergency", number: "112" },
  note: "If you or someone else is in danger, or you are being threatened or blackmailed, call emergency services first. This guide is for money and data lost to online scams.",
};

export const SCAM_TYPES = [
  { id: "online_shopping", label: "Online shopping (paid, never received)" },
  { id: "fake_investment", label: "Fake investment or trading scheme" },
  { id: "phishing", label: "Phishing or fake link (login or OTP stolen)" },
  { id: "impersonation", label: "Someone pretending to be a bank, agency or relative" },
  { id: "fake_job", label: "Fake job offer (asked for fees)" },
  { id: "illegal_loan", label: "Illegal loan app or blackmail over a loan" },
  { id: "other", label: "Something else" },
];

export const PAYMENT_METHODS = [
  { id: "none", label: "I have not sent money", moneySent: false },
  { id: "bank_transfer", label: "Bank transfer", moneySent: true },
  { id: "e_wallet", label: "E-wallet", moneySent: true },
  { id: "qris", label: "QRIS payment", moneySent: true },
  { id: "card", label: "Credit or debit card", moneySent: true },
  { id: "crypto", label: "Cryptocurrency", moneySent: true },
  { id: "cash_or_other", label: "Cash or something else", moneySent: true },
];

export const CHANNELS = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "telegram", label: "Telegram" },
  { id: "instagram", label: "Instagram" },
  { id: "facebook", label: "Facebook" },
  { id: "tiktok", label: "TikTok" },
  { id: "marketplace", label: "Online marketplace" },
  { id: "website", label: "Website or app" },
  { id: "phone_sms", label: "Phone call or SMS" },
  { id: "email", label: "Email" },
  { id: "other", label: "Other" },
];

export const EVIDENCE = [
  { id: "chat_screenshots", label: "Screenshots of the conversation" },
  { id: "payment_proof", label: "Proof of payment (receipt, transfer slip, app history)" },
  { id: "scammer_account", label: "The scammer's bank or e-wallet account number and name" },
  { id: "scammer_contact", label: "The scammer's phone number, username or profile link" },
  { id: "listing_or_ad", label: "The advertisement, listing or website address" },
  { id: "call_log", label: "Call log or SMS showing the number that contacted you" },
];

// Where a victim can go. `source` says which public document the description comes
// from, so a maintainer can re-check it. `confirmed` is false when the address was
// found but its own page could not be read automatically.
export const RESOURCES = [
  {
    id: "bank",
    name: "Your bank or e-wallet provider",
    url: null,
    summary:
      "Call the official number in your banking app or on your card. Give the recipient's name and account number, your proof of transfer and a short account of what happened. The bank can sometimes block the receiving account.",
    source: "VIDA, Complete Guide to Reporting Online Scams (https://vida.id/en/blog/complete-guide-to-reporting-online-scams)",
    confirmed: true,
  },
  {
    id: "cekrekening",
    name: "CekRekening.id",
    url: "https://cekrekening.id",
    summary:
      "Government site run by the Ministry of Communication and Digital Affairs (Komdigi). Look up an account number and report accounts used in online crime, with evidence.",
    source: "VIDA guide (see above); Sinergi International Journal of Communication Sciences",
    confirmed: true,
  },
  {
    id: "iasc",
    name: "Indonesia Anti-Scam Centre (IASC), OJK",
    url: "https://iasc.ojk.go.id",
    summary:
      "National scam response centre under the Financial Services Authority (OJK). Works with banks to block accounts linked to reported scams.",
    source: "News reports by Kompas, RRI and Jakarta Globe (2025 to 2026). The address was not opened automatically: confirm it on ojk.go.id.",
    confirmed: false,
  },
  {
    id: "lapor",
    name: "LAPOR! (lapor.go.id)",
    url: "https://www.lapor.go.id",
    summary:
      "Government complaint portal. Choose the category for online fraud; the report is forwarded to the relevant agency.",
    source: "VIDA guide (see above)",
    confirmed: true,
  },
  {
    id: "ojk_swi",
    name: "OJK Investment Alert Task Force",
    url: "https://ojk.go.id",
    summary:
      "For fake investments and illegal lenders. Check whether a platform is licensed and report it.",
    source: "VIDA guide (see above)",
    confirmed: true,
  },
  {
    id: "police_cyber",
    name: "Police cyber patrol (patrolisiber.id)",
    url: "https://patrolisiber.id",
    summary:
      "Police channel for cybercrime. Bring proof of payment, screenshots, the scammer's account or phone number and a written timeline.",
    source: "VIDA guide (see above). The address is listed in search results but the page blocks automated reading: confirm it before relying on it.",
    confirmed: false,
  },
  {
    id: "platform",
    name: "The platform where it happened",
    url: null,
    summary:
      "Report the seller, profile or app inside the marketplace, social network or messaging app. Most have a fraud report function.",
    source: "VIDA guide (see above)",
    confirmed: true,
  },
];

// First-hour steps. `when(draft)` decides whether a step applies to this victim.
const moneySent = (draft) =>
  PAYMENT_METHODS.some((m) => m.id === draft.paymentMethod && m.moneySent);
const dataShared = (draft) =>
  ["phishing", "impersonation", "fake_job", "illegal_loan"].includes(draft.scamType);
const financialScheme = (draft) =>
  ["fake_investment", "illegal_loan"].includes(draft.scamType);

export const STEPS = [
  {
    id: "stop_contact",
    title: "Stop and do not send anything more",
    detail:
      "Do not reply to demands for more money, fees, codes or OTPs. Keep the conversation: you will need it.",
    when: () => true,
    resources: [],
  },
  {
    id: "call_bank",
    title: "Call your bank or e-wallet provider now",
    detail:
      "Speed matters: a pending payment can sometimes still be stopped, or the receiving account blocked.",
    when: moneySent,
    resources: ["bank"],
  },
  {
    id: "secure_accounts",
    title: "Secure your accounts",
    detail:
      "Change passwords for any account whose login or OTP you shared, turn on two-step verification, and tell your bank if you shared card or banking details. General safety advice, not an official procedure.",
    when: dataShared,
    resources: ["bank"],
  },
  {
    id: "preserve_evidence",
    title: "Preserve the evidence",
    detail:
      "Take screenshots of chats, profiles, listings and payment history. Do not delete anything.",
    when: () => true,
    resources: [],
  },
  {
    id: "report_account",
    title: "Report the receiving account",
    detail:
      "Check and report the scammer's account number on CekRekening.id, and report to the Indonesia Anti-Scam Centre.",
    when: moneySent,
    resources: ["cekrekening", "iasc"],
  },
  {
    id: "report_financial",
    title: "Report the scheme to the financial regulator",
    detail:
      "Fake investments and illegal lenders can be reported to OJK's Investment Alert Task Force.",
    when: financialScheme,
    resources: ["ojk_swi"],
  },
  {
    id: "report_platform",
    title: "Report it on the platform",
    detail: "Use the fraud report function of the app, marketplace or network where it happened.",
    when: () => true,
    resources: ["platform"],
  },
  {
    id: "report_police",
    title: "File a police report",
    detail:
      "Bring your proof of payment, screenshots, the scammer's account or phone number and a written timeline. You can also file through LAPOR!.",
    when: () => true,
    resources: ["police_cyber", "lapor"],
  },
];

export const LIMITS = [
  "This site is independent. It is not run by the police, a bank or the government.",
  "It does not send your report to anyone. The submit button is a demonstration.",
  "It cannot recover money, trace a scammer or give legal advice.",
  "Nothing you type is stored on a server. Your draft lives in this browser tab only.",
];
