// Static reference data for Civic Bridge, an independent guide for online scams and
// physical theft in Indonesia. It is not an official service and speaks for no agency.

export const LAST_CHECKED = "2026-12-10";

export const EMERGENCY = {
  police: { label: "Police emergency", number: "110" },
  general: { label: "National emergency", number: "112" },
  note: "If anyone is in danger or a theft is in progress, move to safety and call 110 or 112 first.",
};

export const INCIDENT_KINDS = [
  { id: "online_scam", label: "Online scam" },
  { id: "physical_theft", label: "Physical theft" },
];

export const SCAM_TYPES = [
  { id: "online_shopping", label: "Online shopping (paid, never received)" },
  { id: "fake_investment", label: "Fake investment or trading scheme" },
  { id: "phishing", label: "Phishing or fake link (login or OTP stolen)" },
  { id: "impersonation", label: "Someone pretending to be a bank, agency or relative" },
  { id: "fake_job", label: "Fake job offer (asked for fees)" },
  { id: "illegal_loan", label: "Illegal loan app or blackmail over a loan" },
  { id: "other", label: "Something else" },
];

export const THEFT_TYPES = [
  { id: "motorcycle", label: "Motorcycle" },
  { id: "car", label: "Car" },
  { id: "bicycle", label: "Bicycle" },
  { id: "phone", label: "Phone" },
  { id: "electronics", label: "Other electronics" },
  { id: "documents", label: "Documents" },
  { id: "other_property", label: "Other property" },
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
  { id: "whatsapp", label: "WhatsApp" }, { id: "telegram", label: "Telegram" },
  { id: "instagram", label: "Instagram" }, { id: "facebook", label: "Facebook" },
  { id: "tiktok", label: "TikTok" }, { id: "marketplace", label: "Online marketplace" },
  { id: "website", label: "Website or app" }, { id: "phone_sms", label: "Phone call or SMS" },
  { id: "email", label: "Email" }, { id: "other", label: "Other" },
];

export const SCAM_EVIDENCE = [
  { id: "chat_screenshots", label: "Screenshots of the conversation" },
  { id: "payment_proof", label: "Proof of payment (receipt, transfer slip, app history)" },
  { id: "scammer_account", label: "The scammer's bank or e-wallet account number and name" },
  { id: "scammer_contact", label: "The scammer's phone number, username or profile link" },
  { id: "listing_or_ad", label: "The advertisement, listing or website address" },
  { id: "call_log", label: "Call log or SMS showing the number that contacted you" },
];

export const THEFT_EVIDENCE = [
  { id: "property_photos", label: "Property photos" },
  { id: "ownership_records", label: "Ownership records" },
  { id: "identifying_numbers", label: "Identifying numbers (plate, frame, engine, serial or IMEI)" },
  { id: "cctv_details", label: "Nearby CCTV details and retention contact" },
  { id: "witness_details", label: "Witness details, if safely available" },
];

export const EVIDENCE = [...SCAM_EVIDENCE, ...THEFT_EVIDENCE];

export function evidenceForDraft(draft) {
  if (draft.incidentKind === "physical_theft") return THEFT_EVIDENCE;
  if (draft.incidentKind === "online_scam") return SCAM_EVIDENCE;
  return [];
}

// Existing scam references are retained. `confirmed: false` means the address still
// needs manual confirmation; it must not be presented as verified.
export const RESOURCES = [
  { id: "bank", name: "Your bank or e-wallet provider", url: null, source: "VIDA, Complete Guide to Reporting Online Scams (https://vida.id/en/blog/complete-guide-to-reporting-online-scams)", confirmed: true },
  { id: "cekrekening", name: "CekRekening.id", url: "https://cekrekening.id", source: "VIDA guide; Sinergi International Journal of Communication Sciences", confirmed: true },
  { id: "iasc", name: "Indonesia Anti-Scam Centre (IASC), OJK", url: "https://iasc.ojk.go.id", source: "News reports by Kompas, RRI and Jakarta Globe (2025–2026); verify through ojk.go.id", confirmed: false },
  { id: "lapor", name: "LAPOR! (lapor.go.id)", url: "https://www.lapor.go.id", source: "VIDA guide", confirmed: true },
  { id: "ojk_swi", name: "OJK Investment Alert Task Force", url: "https://ojk.go.id", source: "VIDA guide", confirmed: true },
  { id: "police_cyber", name: "Police cyber patrol (patrolisiber.id)", url: "https://patrolisiber.id", source: "VIDA guide; address must be confirmed before relying on it", confirmed: false },
  { id: "platform", name: "The platform where it happened", url: null, source: "VIDA guide", confirmed: true },
  { id: "polri", name: "Indonesian National Police (Polri)", url: "https://polri.go.id", source: "Official Polri site", confirmed: true },
  { id: "spkt_document", name: "Polri-hosted SPKT service document", url: "https://pid.kepri.polri.go.id/wp-content/uploads/2017/10/ISO-LANTAS-INTEL-DAN-SPKT.pdf", source: "Official Polri-hosted document", confirmed: true },
  { id: "crime_guidance", name: "UK government guidance on reporting crime in Indonesia", url: "https://www.gov.uk/guidance/indonesia-reporting-a-crime-or-police-misconduct", source: "UK government guidance", confirmed: true },
];

const isScam = (draft) => draft.incidentKind === "online_scam";
const isTheft = (draft) => draft.incidentKind === "physical_theft";
const moneySent = (draft) => isScam(draft) && PAYMENT_METHODS.some((m) => m.id === draft.paymentMethod && m.moneySent);
const dataShared = (draft) => isScam(draft) && ["phishing", "impersonation", "fake_job", "illegal_loan"].includes(draft.scamType);
const financialScheme = (draft) => isScam(draft) && ["fake_investment", "illegal_loan"].includes(draft.scamType);

export const STEPS = [
  { id: "stop_contact", title: "Stop and do not send anything more", detail: "Do not reply to demands for more money, fees, passwords, card details, PINs or one-time codes. Keep the conversation.", when: isScam, resources: [] },
  { id: "call_bank", title: "Call your bank or e-wallet provider now", detail: "Use the official number in the app or on your card. A pending payment may still be stopped or the receiving account flagged.", when: moneySent, resources: ["bank"] },
  { id: "secure_accounts", title: "Secure your accounts", detail: "Change affected passwords, turn on two-step verification, and tell your bank if banking access may be exposed.", when: dataShared, resources: ["bank"] },
  { id: "preserve_scam_evidence", title: "Preserve the evidence", detail: "Take screenshots of chats, profiles, listings and payment history. Do not delete anything.", when: isScam, resources: [] },
  { id: "report_account", title: "Report the receiving account", detail: "Check and report the account on CekRekening.id and consider IASC. The IASC address is not confirmed here; verify it through OJK.", when: moneySent, resources: ["cekrekening", "iasc"] },
  { id: "report_financial", title: "Report the scheme to the financial regulator", detail: "Fake investments and illegal lenders can be reported to OJK.", when: financialScheme, resources: ["ojk_swi"] },
  { id: "report_platform", title: "Report it on the platform", detail: "Use the fraud-report function of the app, marketplace or network where it happened.", when: isScam, resources: ["platform"] },
  { id: "report_cyber", title: "File a police report", detail: "Bring proof of payment, screenshots, identifiers and a written timeline. Police cyber patrol is unconfirmed here; verify the channel before relying on it.", when: isScam, resources: ["police_cyber", "lapor"] },

  { id: "theft_safety", title: "Move to safety and call 110 or 112 if needed", detail: "If anyone is in danger or the theft is in progress, move to safety and call police on 110 or national emergency on 112.", when: isTheft, resources: ["polri"] },
  { id: "theft_preserve", title: "Preserve the scene and evidence", detail: "Do not confront a suspect. Avoid disturbing the scene and safely preserve photos, video and other evidence.", when: isTheft, resources: [] },
  { id: "theft_time_location", title: "Note the exact time and location", detail: "Write down when and where the property was last seen and when the theft was discovered.", when: isTheft, resources: [] },
  { id: "theft_cctv", title: "Seek and retain nearby CCTV", detail: "Identify nearby cameras and promptly ask the owner to retain footage. Do not put yourself at risk.", when: isTheft, resources: [] },
  { id: "theft_ownership", title: "Gather ownership and identifying numbers", detail: "Prepare photos, receipts or registration records, plus plate, frame, engine, serial or IMEI numbers where applicable.", when: isTheft, resources: [] },
  { id: "theft_real_report", title: "Make a real report at the nearest Polsek/Polres SPKT", detail: "This is a non-official preparation checklist, not guaranteed filing requirements. Requirements vary locally; confirm them with the nearest SPKT and retain the official report record.", when: isTheft, resources: ["polri", "spkt_document", "crime_guidance"] },
  { id: "theft_insurer", title: "Contact the insurer or finance provider if applicable", detail: "Use the provider's official channel and ask what documents and deadlines apply.", when: isTheft, resources: [] },
  { id: "theft_financial_access", title: "Contact your bank or payment provider immediately", detail: "Financial access may be at risk through the stolen property. Use an official number, secure access and ask the provider what to do next.", when: (draft) => isTheft(draft) && draft.financialAccessAtRisk, resources: ["bank"] },
];

export const LIMITS = [
  "This site is independent. It is not run by the police, a bank or the government.",
  "It shares only with fictional demonstration desks after explicit approval.",
  "It cannot recover property or money, trace a suspect or give legal advice.",
  "The draft lives in this browser tab only.",
];
