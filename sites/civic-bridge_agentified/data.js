// Static reference data for Civic Bridge, an independent guide for online scams and
// physical theft in Indonesia. It is not an official service and speaks for no agency.
// Each visitor-facing text is an {en, id} pair. localize() turns it into a getter for the
// active language, so readers still see a plain `label`, `title`, `detail` or `name`.
import { localize, localizedList } from "./i18n.js";

export const LAST_CHECKED = "2027-01-01";

export const EMERGENCY = localize({
  police: localize({ label: { en: "Police emergency", id: "Darurat polisi" }, number: "110" }),
  general: localize({ label: { en: "National emergency", id: "Darurat nasional" }, number: "112" }),
  note: {
    en: "If anyone is in danger or a theft is in progress, move to safety and call 110 or 112 first.",
    id: "Jika ada yang dalam bahaya atau pencurian sedang terjadi, pindahlah ke tempat aman dan hubungi 110 atau 112 terlebih dulu.",
  },
});

export const INCIDENT_KINDS = [
  { id: "online_scam", label: { en: "Online scam", id: "Penipuan online" } },
  { id: "physical_theft", label: { en: "Physical theft", id: "Pencurian fisik" } },
].map((item) => localize(item));

export const SCAM_TYPES = [
  { id: "online_shopping", label: { en: "Online shopping (paid, never received)", id: "Belanja online (sudah bayar, barang tidak datang)" } },
  { id: "fake_investment", label: { en: "Fake investment or trading scheme", id: "Investasi atau trading bodong" } },
  { id: "phishing", label: { en: "Phishing or fake link (login or OTP stolen)", id: "Phishing atau tautan palsu (login atau OTP dicuri)" } },
  { id: "impersonation", label: { en: "Someone pretending to be a bank, agency or relative", id: "Seseorang mengaku sebagai bank, instansi, atau kerabat" } },
  { id: "fake_job", label: { en: "Fake job offer (asked for fees)", id: "Lowongan kerja palsu (diminta biaya)" } },
  { id: "illegal_loan", label: { en: "Illegal loan app or blackmail over a loan", id: "Pinjol ilegal atau pemerasan terkait pinjaman" } },
  { id: "other", label: { en: "Something else", id: "Lainnya" } },
].map((item) => localize(item));

export const THEFT_TYPES = [
  { id: "motorcycle", label: { en: "Motorcycle", id: "Motor" } },
  { id: "car", label: { en: "Car", id: "Mobil" } },
  { id: "bicycle", label: { en: "Bicycle", id: "Sepeda" } },
  { id: "phone", label: { en: "Phone", id: "Ponsel" } },
  { id: "electronics", label: { en: "Other electronics", id: "Barang elektronik lain" } },
  { id: "documents", label: { en: "Documents", id: "Dokumen" } },
  { id: "other_property", label: { en: "Other property", id: "Barang lain" } },
].map((item) => localize(item));

export const PAYMENT_METHODS = [
  { id: "none", label: { en: "I have not sent money", id: "Saya belum mengirim uang" }, moneySent: false },
  { id: "bank_transfer", label: { en: "Bank transfer", id: "Transfer bank" }, moneySent: true },
  { id: "e_wallet", label: { en: "E-wallet", id: "E-wallet (dompet digital)" }, moneySent: true },
  { id: "qris", label: { en: "QRIS payment", id: "Pembayaran QRIS" }, moneySent: true },
  { id: "card", label: { en: "Credit or debit card", id: "Kartu kredit atau debit" }, moneySent: true },
  { id: "crypto", label: { en: "Cryptocurrency", id: "Mata uang kripto" }, moneySent: true },
  { id: "cash_or_other", label: { en: "Cash or something else", id: "Tunai atau cara lain" }, moneySent: true },
].map((item) => localize(item));

// Platform names read the same in both languages.
export const CHANNELS = [
  { id: "whatsapp", label: "WhatsApp" }, { id: "telegram", label: "Telegram" },
  { id: "instagram", label: "Instagram" }, { id: "facebook", label: "Facebook" },
  { id: "tiktok", label: "TikTok" }, { id: "marketplace", label: { en: "Online marketplace", id: "Marketplace online" } },
  { id: "website", label: { en: "Website or app", id: "Situs web atau aplikasi" } }, { id: "phone_sms", label: { en: "Phone call or SMS", id: "Telepon atau SMS" } },
  { id: "email", label: "Email" }, { id: "other", label: { en: "Other", id: "Lainnya" } },
].map((item) => localize(item));

export const SCAM_EVIDENCE = [
  { id: "chat_screenshots", label: { en: "Screenshots of the conversation", id: "Tangkapan layar percakapan" } },
  { id: "payment_proof", label: { en: "Proof of payment (receipt, transfer slip, app history)", id: "Bukti pembayaran (struk, bukti transfer, riwayat aplikasi)" } },
  { id: "scammer_account", label: { en: "The scammer's bank or e-wallet account number and name", id: "Nomor dan nama rekening bank atau e-wallet pelaku" } },
  { id: "scammer_contact", label: { en: "The scammer's phone number, username or profile link", id: "Nomor telepon, nama pengguna, atau tautan profil pelaku" } },
  { id: "listing_or_ad", label: { en: "The advertisement, listing or website address", id: "Iklan, halaman produk, atau alamat situs web" } },
  { id: "call_log", label: { en: "Call log or SMS showing the number that contacted you", id: "Riwayat panggilan atau SMS yang menunjukkan nomor yang menghubungi Anda" } },
].map((item) => localize(item));

export const THEFT_EVIDENCE = [
  { id: "property_photos", label: { en: "Property photos", id: "Foto barang" } },
  { id: "ownership_records", label: { en: "Ownership records", id: "Bukti kepemilikan" } },
  { id: "identifying_numbers", label: { en: "Identifying numbers (plate, frame, engine, serial or IMEI)", id: "Nomor identitas (nomor polisi, rangka, mesin, seri, atau IMEI)" } },
  { id: "cctv_details", label: { en: "Nearby CCTV details and retention contact", id: "Info CCTV di sekitar dan kontak untuk meminta rekamannya disimpan" } },
  { id: "witness_details", label: { en: "Witness details, if safely available", id: "Keterangan saksi, jika bisa didapat dengan aman" } },
].map((item) => localize(item));

export const EVIDENCE = [...SCAM_EVIDENCE, ...THEFT_EVIDENCE];

export function evidenceForDraft(draft) {
  if (draft.incidentKind === "physical_theft") return THEFT_EVIDENCE;
  if (draft.incidentKind === "online_scam") return SCAM_EVIDENCE;
  return [];
}

// Existing scam references are retained. `confirmed: false` means the address still
// needs manual confirmation; it must not be presented as verified. Proper names that
// Indonesian readers know in this form stay the same in both languages.
export const RESOURCES = [
  { id: "bank", name: { en: "Your bank or e-wallet provider", id: "Bank atau penyedia e-wallet Anda" }, url: null, source: "VIDA, Complete Guide to Reporting Online Scams (https://vida.id/en/blog/complete-guide-to-reporting-online-scams)", confirmed: true },
  { id: "cekrekening", name: "CekRekening.id", url: "https://cekrekening.id", source: "VIDA guide; Sinergi International Journal of Communication Sciences", confirmed: true },
  { id: "iasc", name: "Indonesia Anti-Scam Centre (IASC), OJK", url: "https://iasc.ojk.go.id", source: "Official OJK Indonesia Anti-Scam Centre (ojk.go.id; iasc.ojk.go.id); verified live 2027-01-01", confirmed: true },
  { id: "lapor", name: "LAPOR! (lapor.go.id)", url: "https://www.lapor.go.id", source: "VIDA guide", confirmed: true },
  { id: "ojk_swi", name: { en: "OJK Investment Alert Task Force", id: "Satgas Waspada Investasi OJK" }, url: "https://ojk.go.id", source: "VIDA guide", confirmed: true },
  { id: "police_cyber", name: { en: "Police cyber patrol (patrolisiber.id)", id: "Patroli siber Polri (patrolisiber.id)" }, url: "https://patrolisiber.id", source: "VIDA guide; address must be confirmed before relying on it", confirmed: false },
  { id: "platform", name: { en: "The platform where it happened", id: "Platform tempat kejadian" }, url: null, source: "VIDA guide", confirmed: true },
  { id: "polri", name: { en: "Indonesian National Police (Polri)", id: "Kepolisian Negara Republik Indonesia (Polri)" }, url: "https://polri.go.id", source: "Official Polri site", confirmed: true },
  { id: "spkt_document", name: { en: "Polri-hosted SPKT service document", id: "Dokumen layanan SPKT di situs Polri" }, url: "https://pid.kepri.polri.go.id/wp-content/uploads/2017/10/ISO-LANTAS-INTEL-DAN-SPKT.pdf", source: "Official Polri-hosted document", confirmed: true },
  { id: "crime_guidance", name: { en: "UK government guidance on reporting crime in Indonesia", id: "Panduan pemerintah Inggris tentang melaporkan kejahatan di Indonesia" }, url: "https://www.gov.uk/guidance/indonesia-reporting-a-crime-or-police-misconduct", source: "UK government guidance", confirmed: true },
].map((item) => localize(item));

const isScam = (draft) => draft.incidentKind === "online_scam";
const isTheft = (draft) => draft.incidentKind === "physical_theft";
const moneySent = (draft) => isScam(draft) && PAYMENT_METHODS.some((m) => m.id === draft.paymentMethod && m.moneySent);
const dataShared = (draft) => isScam(draft) && ["phishing", "impersonation", "fake_job", "illegal_loan"].includes(draft.scamType);
const financialScheme = (draft) => isScam(draft) && ["fake_investment", "illegal_loan"].includes(draft.scamType);

export const STEPS = [
  {
    id: "stop_contact", when: isScam, resources: [],
    title: { en: "Stop and do not send anything more", id: "Berhenti dan jangan mengirim apa pun lagi" },
    detail: {
      en: "Do not reply to demands for more money, fees, passwords, card details, PINs or one-time codes. Keep the conversation.",
      id: "Jangan tanggapi permintaan uang tambahan, biaya, kata sandi, data kartu, PIN, atau kode sekali pakai (OTP). Simpan percakapannya.",
    },
  },
  {
    id: "call_bank", when: moneySent, resources: ["bank"],
    title: { en: "Call your bank or e-wallet provider now", id: "Segera hubungi bank atau penyedia e-wallet Anda" },
    detail: {
      en: "Use the official number in the app or on your card. A pending payment may still be stopped or the receiving account flagged.",
      id: "Gunakan nomor resmi di aplikasi atau di kartu Anda. Pembayaran yang masih diproses mungkin masih bisa dihentikan, atau rekening penerima bisa ditandai.",
    },
  },
  {
    id: "secure_accounts", when: dataShared, resources: ["bank"],
    title: { en: "Secure your accounts", id: "Amankan akun Anda" },
    detail: {
      en: "Change affected passwords, turn on two-step verification, and tell your bank if banking access may be exposed.",
      id: "Ganti kata sandi yang terdampak, aktifkan verifikasi dua langkah, dan beri tahu bank Anda jika akses perbankan mungkin bocor.",
    },
  },
  {
    id: "preserve_scam_evidence", when: isScam, resources: [],
    title: { en: "Preserve the evidence", id: "Simpan buktinya" },
    detail: {
      en: "Take screenshots of chats, profiles, listings and payment history. Do not delete anything.",
      id: "Ambil tangkapan layar percakapan, profil, iklan, dan riwayat pembayaran. Jangan hapus apa pun.",
    },
  },
  {
    id: "report_account", when: moneySent, resources: ["cekrekening", "iasc"],
    title: { en: "Report the receiving account", id: "Laporkan rekening penerima" },
    detail: {
      en: "Check and report the account on CekRekening.id and file a report through OJK's Indonesia Anti-Scam Centre (iasc.ojk.go.id). Always check the address through ojk.go.id to avoid fake sites.",
      id: "Periksa dan laporkan rekening itu di CekRekening.id, lalu laporkan lewat Indonesia Anti-Scam Centre OJK (iasc.ojk.go.id). Selalu pastikan alamat lewat ojk.go.id agar terhindar dari situs palsu.",
    },
  },
  {
    id: "report_financial", when: financialScheme, resources: ["ojk_swi"],
    title: { en: "Report the scheme to the financial regulator", id: "Laporkan skema itu ke regulator keuangan" },
    detail: {
      en: "Fake investments and illegal lenders can be reported to OJK.",
      id: "Investasi bodong dan pinjol ilegal bisa dilaporkan ke OJK.",
    },
  },
  {
    id: "report_platform", when: isScam, resources: ["platform"],
    title: { en: "Report it on the platform", id: "Laporkan di platformnya" },
    detail: {
      en: "Use the fraud-report function of the app, marketplace or network where it happened.",
      id: "Gunakan fitur laporan penipuan di aplikasi, marketplace, atau media sosial tempat kejadian.",
    },
  },
  {
    id: "report_cyber", when: isScam, resources: ["police_cyber", "lapor"],
    title: { en: "File a police report", id: "Buat laporan polisi" },
    detail: {
      en: "Bring proof of payment, screenshots, identifiers and a written timeline. Police cyber patrol is unconfirmed here; verify the channel before relying on it.",
      id: "Bawa bukti pembayaran, tangkapan layar, data pengenal pelaku, dan kronologi tertulis. Patroli siber Polri belum dipastikan di sini; periksa salurannya sebelum mengandalkannya.",
    },
  },

  {
    id: "theft_safety", when: isTheft, resources: ["polri"],
    title: { en: "Move to safety and call 110 or 112 if needed", id: "Pindah ke tempat aman dan hubungi 110 atau 112 bila perlu" },
    detail: {
      en: "If anyone is in danger or the theft is in progress, move to safety and call police on 110 or national emergency on 112.",
      id: "Jika ada yang dalam bahaya atau pencurian sedang berlangsung, pindahlah ke tempat aman dan hubungi polisi di 110 atau darurat nasional di 112.",
    },
  },
  {
    id: "theft_preserve", when: isTheft, resources: [],
    title: { en: "Preserve the scene and evidence", id: "Jaga lokasi kejadian dan buktinya" },
    detail: {
      en: "Do not confront a suspect. Avoid disturbing the scene and safely preserve photos, video and other evidence.",
      id: "Jangan menghadapi pelaku. Hindari mengubah lokasi kejadian, dan simpan foto, video, serta bukti lain dengan aman.",
    },
  },
  {
    id: "theft_time_location", when: isTheft, resources: [],
    title: { en: "Note the exact time and location", id: "Catat waktu dan lokasi yang tepat" },
    detail: {
      en: "Write down when and where the property was last seen and when the theft was discovered.",
      id: "Tulis kapan dan di mana barang terakhir terlihat, dan kapan pencurian diketahui.",
    },
  },
  {
    id: "theft_cctv", when: isTheft, resources: [],
    title: { en: "Seek and retain nearby CCTV", id: "Cari dan amankan rekaman CCTV di sekitar" },
    detail: {
      en: "Identify nearby cameras and promptly ask the owner to retain footage. Do not put yourself at risk.",
      id: "Cari kamera di sekitar dan segera minta pemiliknya menyimpan rekamannya. Jangan membahayakan diri sendiri.",
    },
  },
  {
    id: "theft_ownership", when: isTheft, resources: [],
    title: { en: "Gather ownership and identifying numbers", id: "Kumpulkan bukti kepemilikan dan nomor identitas barang" },
    detail: {
      en: "Prepare photos, receipts or registration records, plus plate, frame, engine, serial or IMEI numbers where applicable.",
      id: "Siapkan foto, kuitansi, atau dokumen registrasi, serta nomor polisi, rangka, mesin, seri, atau IMEI jika ada.",
    },
  },
  {
    id: "theft_real_report", when: isTheft, resources: ["polri", "spkt_document", "crime_guidance"],
    title: { en: "Make a real report at the nearest Polsek/Polres SPKT", id: "Buat laporan resmi di SPKT Polsek/Polres terdekat" },
    detail: {
      en: "This is a non-official preparation checklist, not guaranteed filing requirements. Requirements vary locally; confirm them with the nearest SPKT and retain the official report record.",
      id: "Ini daftar persiapan tidak resmi, bukan jaminan persyaratan pelaporan. Persyaratan berbeda di tiap daerah; pastikan ke SPKT terdekat dan simpan bukti laporan resminya.",
    },
  },
  {
    id: "theft_insurer", when: isTheft, resources: [],
    title: { en: "Contact the insurer or finance provider if applicable", id: "Hubungi asuransi atau perusahaan pembiayaan bila ada" },
    detail: {
      en: "Use the provider's official channel and ask what documents and deadlines apply.",
      id: "Gunakan saluran resmi mereka dan tanyakan dokumen serta batas waktu yang berlaku.",
    },
  },
  {
    id: "theft_financial_access", when: (draft) => isTheft(draft) && draft.financialAccessAtRisk, resources: ["bank"],
    title: { en: "Contact your bank or payment provider immediately", id: "Segera hubungi bank atau penyedia pembayaran Anda" },
    detail: {
      en: "Financial access may be at risk through the stolen property. Use an official number, secure access and ask the provider what to do next.",
      id: "Akses keuangan Anda mungkin berisiko lewat barang yang dicuri. Gunakan nomor resmi, amankan akses, dan tanyakan langkah selanjutnya ke penyedia.",
    },
  },
].map((item) => localize(item));

export const LIMITS = localizedList([
  { en: "This site is independent. It is not run by the police, a bank or the government.", id: "Situs ini independen. Situs ini tidak dikelola oleh polisi, bank, atau pemerintah." },
  { en: "It shares only with fictional demonstration desks after explicit approval.", id: "Situs ini hanya berbagi dengan desk demonstrasi fiktif setelah Anda menyetujuinya secara tegas." },
  { en: "It cannot recover property or money, trace a suspect or give legal advice.", id: "Situs ini tidak dapat memulihkan barang atau uang, melacak pelaku, atau memberi nasihat hukum." },
  { en: "The draft lives in this browser tab only.", id: "Draf hanya tersimpan di tab browser ini." },
]);
