// Bank Fraud Desk (Demo): what this fictional desk knows and how it labels things.
//
// This desk is a DEMONSTRATION. It is not a bank and it is not connected to any real bank.
// Its guidance is taken from public, general advice on what to do after a scam payment in
// Indonesia, and every item names where it came from. Real procedures change: a person with
// a real case should call their own bank's official number straight away.

export const LAST_CHECKED = "2026-12-06";

export const DESK = {
  id: "bankfraud",
  name: "Bank Fraud Desk (Demo)",
  shortName: "Bank Fraud Desk",
  role: "Mock bank fraud unit",
  referencePrefix: "BFD",
  demoNotice:
    "Fictional demonstration. This is not a bank, and nothing here reaches a real bank.",
  realChannel: {
    name: "Your own bank's official number, from its app or the back of your card",
    url: null,
    confirmed: true,
  },
};

export const STATUSES = [
  { id: "received", label: "Received" },
  { id: "account_flagged", label: "Receiving account flagged (demo)" },
  { id: "need_more_info", label: "Needs more information" },
  { id: "closed", label: "Closed" },
];

// The same ids as Civic Bridge uses, so a report can cross between the two sites.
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
  { id: "none", label: "No money sent" },
  { id: "bank_transfer", label: "Bank transfer" },
  { id: "e_wallet", label: "E-wallet" },
  { id: "qris", label: "QRIS payment" },
  { id: "card", label: "Credit or debit card" },
  { id: "crypto", label: "Cryptocurrency" },
  { id: "cash_or_other", label: "Cash or something else" },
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

export const SOURCES = [
  {
    name: "VIDA, Complete Guide to Reporting Online Scams",
    url: "https://vida.id/en/blog/complete-guide-to-reporting-online-scams",
    used: "What to give the bank after a transfer to a scammer",
  },
];

// What to give the bank, from the VIDA guide's list for reporting to the bank involved.
export const BRING_FOR_ANY_REPORT = [
  "The recipient's name, if you know it",
  "The recipient's account number",
  "Proof of the transfer (receipt, transfer slip or app history)",
  "A short account of what happened, in order",
];

// The first hour, in the order that matters for money. General advice for this demo.
export const FIRST_HOUR = [
  "Call your bank or e-wallet provider using the official number in its app or on your card. Do not use a number the scammer gave you.",
  "Say that you were scammed and that you want the receiving account looked at. Speed matters: a pending payment can sometimes still be stopped, or the receiving account blocked.",
  "Stop sending money and do not share OTP codes, PINs or passwords with anyone.",
  "Keep the proof of payment and the conversation. Do not delete anything.",
];

// Extra items by scam type. These are general, common-sense additions made for this demo.
// They are not an official checklist.
export const EXTRA_BY_TYPE = {
  online_shopping: ["The date and time of the payment", "The seller's profile or shop name"],
  fake_investment: [
    "A list of every transfer you made, with dates and amounts",
    "The platform's name, if you know it",
  ],
  phishing: [
    "Which accounts or cards were affected",
    "The time you entered your details or a code",
  ],
  impersonation: [
    "The number that called or messaged you",
    "What you were asked to do, and what you did",
  ],
  fake_job: ["Every fee you paid, with dates and amounts"],
  illegal_loan: ["The name of the app", "Any payment you made to the lender"],
  other: [],
};

export const PROCESS = [
  "Civic Bridge's assistant can share your report with this desk, after you approve exactly what is shared.",
  "The desk's demo admin reads the report and can flag the receiving account (a demonstration, not a real freeze).",
  "You can ask the assistant to check that status, using the reference code you were given.",
];

/** Items to give for one scam type, or only the common ones when the type is unknown. */
export function requirementsFor(scamType) {
  const type = SCAM_TYPES.find((t) => t.id === scamType);
  return {
    scamType: type ? type.id : null,
    scamTypeLabel: type ? type.label : null,
    bringForAnyReport: [...BRING_FOR_ANY_REPORT],
    extraForThisType: type ? [...(EXTRA_BY_TYPE[type.id] || [])] : [],
  };
}

/** What the shared read returns: public guidance only, no case data. */
export function filingGuide(scamType) {
  return {
    desk: { name: DESK.name, role: DESK.role, demo: true },
    notice: DESK.demoNotice,
    firstHour: [...FIRST_HOUR],
    ...requirementsFor(scamType),
    process: [...PROCESS],
    statuses: STATUSES.map((s) => s.label),
    realChannel: { ...DESK.realChannel },
    sources: SOURCES.map((s) => ({ ...s })),
    lastChecked: LAST_CHECKED,
  };
}
