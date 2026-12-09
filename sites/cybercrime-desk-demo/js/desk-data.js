// Cybercrime Desk (Demo): what this fictional desk knows and how it labels things.
//
// This desk is a DEMONSTRATION. It is not the police and it is not connected to any real
// agency. Its guidance is taken from public, general advice on reporting online scams in
// Indonesia, and every item names where it came from. Real procedures change: a person
// with a real case should check the official channels.

export const LAST_CHECKED = "2026-12-06";

export const DESK = {
  id: "cybercrime",
  name: "Cybercrime Desk (Demo)",
  shortName: "Cybercrime Desk",
  role: "Mock police cyber unit",
  referencePrefix: "CCD",
  demoNotice:
    "Fictional demonstration. This is not the police, and nothing here reaches a real agency.",
  realChannel: {
    name: "Police cyber patrol (patrolisiber.id)",
    url: "https://patrolisiber.id",
    confirmed: false,
  },
};

export const STATUSES = [
  { id: "received", label: "Received" },
  { id: "need_more_info", label: "Needs more information" },
  { id: "forwarded", label: "Forwarded for investigation (demo)" },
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
    used: "What to prepare for a police report",
  },
];

// What a person should bring, from the VIDA guide's list for a police report.
export const BRING_FOR_ANY_REPORT = [
  "Proof of payment (receipt, transfer slip or app history)",
  "Screenshots of the conversations with the scammer",
  "The scammer's account number or phone number",
  "A written timeline of what happened, in order",
];

// Extra items by scam type. These are general, common-sense additions made for this demo.
// They are not an official checklist.
export const EXTRA_BY_TYPE = {
  online_shopping: ["The listing or advertisement", "The seller's profile or shop page"],
  fake_investment: [
    "The offer or advertisement that drew you in",
    "The platform's name and website address",
    "A list of every transfer you made, with dates and amounts",
  ],
  phishing: [
    "The message or link you received (do not click it again)",
    "Which accounts were affected",
  ],
  impersonation: [
    "The phone number or account that contacted you",
    "What they claimed to be and what they asked for",
  ],
  fake_job: ["The job advertisement or message", "Every fee you paid and to whom"],
  illegal_loan: [
    "The app's name",
    "Screenshots of threats or messages demanding payment",
  ],
  other: [],
};

export const PROCESS = [
  "Civic Bridge's assistant can share your report with this desk, after you approve exactly what is shared.",
  "The desk's demo admin reads the report and sets a status.",
  "You can ask the assistant to check that status, using the reference code you were given.",
];

/** Items to bring for one scam type, or only the common ones when the type is unknown. */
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
    ...requirementsFor(scamType),
    process: [...PROCESS],
    statuses: STATUSES.map((s) => s.label),
    realChannel: { ...DESK.realChannel },
    sources: SOURCES.map((s) => ({ ...s })),
    lastChecked: LAST_CHECKED,
  };
}
