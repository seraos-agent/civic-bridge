// Independent third-party partner sites that Civic Bridge may call after visitor consent.
// This is the only JavaScript file in Civic Bridge that names a partner site's address.
// Each partner must pass check_partner.mjs before being added here.
import { localize } from "./i18n.js";

export const PARTNERS = [
  {
    id: "plainly",
    name: "Plainly",
    linkLabel: "Plainly (independent site)",
    networkUrl: "https://sainath998.github.io/plainly-agent/plainly_document_helper",
    toolName: "plainly_agent_plainly_document_helper",
    origin: "https://sainath998.github.io",
    pageUrl: "https://sainath998.github.io/plainly-agent/",
    purpose: {
      en: "Explains general terms in bank letters, KYC notices and payment bills in plain words. For an actual letter, open Plainly's own page so it can redact it in your browser.",
      id: "Menjelaskan istilah umum dalam surat bank, pemberitahuan KYC, dan tagihan pembayaran dengan bahasa sederhana. Untuk surat asli Anda, buka halaman Plainly langsung agar data disensor di browser Anda.",
    },
    independence: {
      en: "Independent site run by another team, not by Civic Bridge, the police, a bank or the government.",
      id: "Situs independen yang dikelola tim lain, bukan oleh Civic Bridge, polisi, bank, atau pemerintah.",
    },
    lastChecked: "2027-01-01",
    sharesBridgeActions: false,
  },
].map((partner) => localize(partner));

/** The partner with this id, or undefined. */
export function partnerById(id) {
  return PARTNERS.find((partner) => partner.id === id);
}

/** Public partner information in the active language, suitable for UI and tool output. */
export function listPartners() {
  return PARTNERS.map((partner) => ({
    id: partner.id,
    name: partner.name,
    linkLabel: partner.linkLabel,
    purpose: partner.purpose,
    pageUrl: partner.pageUrl,
    independence: partner.independence,
    lastChecked: partner.lastChecked,
    sharesBridgeActions: partner.sharesBridgeActions,
  }));
}
