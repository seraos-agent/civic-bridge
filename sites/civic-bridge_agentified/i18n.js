// Civic Bridge's visitor-facing words in Indonesian (the default) and English.
// The page code asks t(key) for each string, so the two languages stay in one place. Ids,
// payload field names and enum ids are never translated: only what a visitor reads is.
// This module touches no browser global at import time, so Node tests can import it.

export const LANGUAGES = ["id", "en"];
const DEFAULT_LANGUAGE = "id";
const STORAGE_KEY = "civic-bridge-lang";

/**
 * Every string by key. A key missing from "id" falls back to "en", then to the key itself.
 * The few English-only keys are names that read the same in both languages: language names
 * written in their own language, and the runtime's own button and field labels, which the
 * runtime shows in English.
 */
export const DICTIONARY = {
  en: {
    // Language toggle.
    "lang.english": "English",
    "lang.indonesian": "Bahasa Indonesia",
    "lang.switchTo.en": "Switch language to English",
    "lang.switchTo.id": "Switch language to Bahasa Indonesia",

    // Shell, sidebar and top bar.
    "skip": "Skip to content",
    "sidebar.label": "Main",
    "brand.label": "Civic Bridge, your AI partner for public services",
    "nav.label": "Pages",
    "nav.myCase": "My case",
    "nav.switchRole": "Demo admin roles",
    "nav.role-cybercrime": "Cyber police",
    "nav.role-bankfraud": "Bank",
    "nav.role-generalpolice": "General police",
    "nav.aiSiteFunded": "provided by this site",
    "nav.noAi": "No AI connected yet",
    "view.chat": "Assistant",
    "view.details": "Details",
    "view.steps": "Next steps",
    "view.evidence": "Evidence",
    "view.report": "Report",
    "view.send": "Send to desks",
    "view.role-cybercrime": "Police admin (demo)",
    "view.role-bankfraud": "Bank admin (demo)",
    "view.role-generalpolice": "General police admin (demo)",
    "view.settings": "AI settings",
    "key.missing": "No AI key yet",
    "key.ready": "AI key set",
    "key.pending": "Checking the AI key",
    "theme.toLight": "Light mode",
    "theme.toDark": "Dark mode",
    "independent.title": "Independent guide.",
    "independent.text": "Not run by the police, a bank or the government.",
    "menu.open": "Open menu",
    "caseChip.label": "My case progress. Open it.",
    "progress.count": "{done}/{total} details",
    "progress.ready": "Case ready",
    "emergency.label": "Emergency: call 110 for police or 112 for national emergency",
    "emergency.inDanger": "In danger?",

    // Assistant page.
    "assistant.label": "Civic Bridge assistant",
    "status.connecting": "Connecting the assistant… If this message stays, the assistant could not load. You can still use the pages from the menu.",
    "status.needsKey": "Assistant needs your AI provider key. Add it in AI settings.",
    "status.connected": "Assistant connected to this page.",
    "status.failed": "The assistant could not load. You can still use the page directly.",
    "toast.updated": "Your case was updated.",
    "toast.ready": "Your report is ready.",
    "toast.viewReport": "View report",
    "toast.viewDetails": "View details",
    "toast.dismiss": "Dismiss",
    "suggestions.label": "Try asking",
    "chip.investment": "I lost money to a fake investment",
    "chip.investment.prompt": "Someone on WhatsApp convinced me to send money for a fake investment. What should I do first?",
    "chip.motorcycle": "My motorcycle was stolen",
    "chip.motorcycle.prompt": "My motorcycle was stolen. Help me prepare the details and next steps without asking for more location information than needed.",
    "chip.evidence": "What evidence should I keep?",
    "chip.evidence.prompt": "What evidence should I collect before I report an incident?",
    "fineprint": "Civic Bridge can make mistakes. Check official sources, and never share passwords, PINs or one-time codes.",
    "chat.placeholder": "Tell me what happened…",
    "chat.placeholderBusy": "Add guidance while the assistant works…",
    "chat.send": "Send",
    "chat.newChat": "New chat",

    // Live case summary on the chat page.
    "summary.region": "Case summary",
    "summary.empty": "No case yet. Tell the assistant what happened, or fill in all details at once.",
    "summary.fillDetails": "Fill in details",
    "summary.progress": "{done} of {total} required details saved",
    "summary.saved": "saved",
    "summary.missing": "missing",
    "summary.stillNeeded": "Still needed: {fields}.",
    "summary.ready": "Your case is ready to send to a demo desk.",
    "summary.viewDetails": "View details",
    "summary.send": "Send to a desk",
    "summary.show": "Show",
    "summary.hide": "Hide",
    "summary.showLabel": "Show case summary",
    "summary.hideLabel": "Hide case summary",

    // AI settings page and its help card.
    "settings.hint": "The assistant runs in your browser with your own AI provider key. This site never sees or pays for it.",
    "settings.back": "Back to the assistant",
    "aiHelp.title": "How to connect an AI",
    "aiHelp.own": "The assistant runs in your browser on your own key. This site never pays for the AI.",
    "aiHelp.otari": "needs balance on otari.ai.",
    "aiHelp.openrouter": "free models are available, with rate limits.",
    "aiHelp.google": "has a free tier.",
    "aiHelp.dashscope": "paste the key, open Advanced settings, then set:",
    "aiHelp.check": "After Save and start, check the In use line: it names the provider, model and the end of the key the chat uses.",
    "aiHelp.safety": "Use a key with a spending limit, and remove the saved setup after testing.",
    // The runtime's own labels. It shows them in English, so the help card names them the same way.
    "aiHelp.otari.name": "Connect with Otari",
    "aiHelp.openrouter.name": "Connect with OpenRouter",
    "aiHelp.google.name": "Google AI Studio key",
    "aiHelp.dashscope.name": "Alibaba Cloud Model Studio (DashScope) key",

    // Friendly provider errors in the chat (ai-help.js).
    "error.open": "Open AI settings",
    "error.technical": "Technical details",
    "error.balance.title": "Your AI provider balance is used up",
    "error.balance.advice": "The provider refused the request because the account has no credit left (HTTP 402). Top up your balance on otari.ai if you use Otari, or choose another provider in AI settings.",
    "error.key.title": "The provider rejected your key",
    "error.key.advice": "The key is wrong, expired or not allowed for this model (HTTP 401 or 403). Copy the key again from your provider's dashboard and paste it in AI settings.",
    "error.region.title": "Your Otari key and region do not match",
    "error.region.advice": "Otari answered 421: the key belongs to another region. Keys that start with otk_v1_eu_ are EU keys and need the Provider URL https://eu.api.otari.ai/api/v1; other keys use Otari's default US address. Change the Provider URL under Advanced settings in AI settings.",
    "error.rate.title": "Too many requests",
    "error.rate.advice": "The provider is limiting requests, or your quota is used up (HTTP 429). Free models often have tight limits. Wait a minute and try again, or switch to another model or provider in AI settings.",
    "error.network.title": "The AI provider could not be reached",
    "error.network.advice": "The browser could not reach the provider. The Provider URL may be wrong, the connection may be down, or the provider does not accept requests from a browser (CORS). Check the Provider URL under Advanced settings in AI settings.",
    "error.model.title": "This provider does not offer that model",
    "error.model.advice": "The model name is not on this provider's list. Type a model the provider offers in the Model field, under Advanced settings in AI settings.",
    "error.noKey.title": "No AI key yet",
    "error.noKey.advice": "The assistant needs your own AI provider key before it can answer. Connect a provider or paste a key in AI settings.",

    // Details page.
    "details.hint": "What happened. Stays in this browser tab, nothing is stored on a server.",
    "details.incidentKind": "Incident kind",
    "details.date": "Date it happened",
    "details.scamType": "Type of scam",
    "details.payment": "How did you pay?",
    "details.moreScam": "Add scam details (optional)",
    "details.amount": "Amount lost (IDR)",
    "details.channel": "Where they contacted you",
    "details.scammerIds": "Scammer's account, phone number or profile",
    "details.theftType": "Type of stolen property",
    "details.location": "Incident location",
    "details.locationHint": "A general location is enough. Do not disclose more than needed.",
    "details.property": "Property description",
    "details.property.placeholder": "Make, model, colour and distinguishing features.",
    "details.moreTheft": "Add theft details (optional)",
    "details.identifiers": "Identifying numbers or features",
    "details.identifiers.placeholder": "Plate, frame, engine, serial or IMEI number, if available.",
    "details.suspect": "Suspect or witness details",
    "details.value": "Estimated value (IDR)",
    "details.financialRisk": "The stolen property may expose bank or payment access",
    "details.narrative": "What happened, in order",
    "details.narrative.placeholder": "Describe what happened in chronological order.",
    "details.next": "See next steps",
    "select.choose": "Choose…",

    // Next steps page and the police-station finder.
    "steps.hint": "This list changes with your answers. Check each official site before you act.",
    "steps.unconfirmed": " (unconfirmed; verify address)",
    "steps.next": "Collect evidence",
    "station.title": "Find a nearby Polsek or Polres",
    "station.hint": "Optional. Enter only a city or district. Civic Bridge sends no location to the AI or a demo desk. Opening a result sends your search to Google Maps, which applies its own privacy policy.",
    "station.area": "City or district",
    "station.placeholder": "Example: Sleman, Yogyakarta",
    "station.search": "Search map",
    "station.nearby": "Use my location in Maps",
    "station.verify": "Verify through Polri",
    "station.note": "Map results are approximate. The nearest office may not be the right jurisdiction; confirm the address, service and reporting location through official Polri channels. In danger, call 110 or 112.",
    "station.invalid": "Enter a city or district, without a full home address.",
    "station.opening": "Opening approximate map results. Verify the office and reporting location through official Polri channels.",

    // Independent partner sites and slow-partner notice.
    "partner.title": "Independent partner sites",
    "partner.costNote": "A partner call runs in your browser on your own AI key and costs more than the consent card's token estimate.",
    "partner.alwaysAllowNote": "Choosing Always allow skips the consent card for that partner's host until you reload this page.",
    "partner.openPage": "Open {name}'s page",
    "partner.slow": "{partner} has not answered after 60 seconds. Your draft is still kept on this page, and Details and Send to desks still work.",
    "partner.slowDetails": "Open details",
    "partner.slowDismiss": "Dismiss",

    // Evidence page.
    "evidence.note": "Tick what you already have. Do not delete anything.",
    "evidence.theftNote": "Non-official preparation checklist. Requirements vary locally; confirm them with the nearest Polsek/Polres SPKT.",
    "evidence.next": "Build my report",

    // Report page.
    "report.hint": "Ready to copy and hand over. It fills in as you answer.",
    "report.copy": "Copy report",
    "report.share": "Share with a desk",
    "report.clear": "Start over",
    "report.foot": "Reference data last checked 1 January 2027. Civic Bridge cannot send official reports, recover property or money, or give legal advice.",
    "report.stillNeeded": "Still needed: {fields}. Add them on the Details page, or tell the assistant.",
    "report.ready": "Ready. Share it with an eligible desk, or copy it.",
    "report.shareNote": "Complete these required details before opening Send to desks: {fields}.",
    "report.copied": "Report copied.",
    "report.copyBlocked": "Copy is blocked in this browser. Select the text and copy it by hand.",
    "report.cleared": "Draft cleared.",

    // The report text itself.
    "text.theftTitle": "PHYSICAL THEFT REPORT (DRAFT)",
    "text.scamTitle": "ONLINE SCAM REPORT (DRAFT)",
    "text.prepared": "Prepared with Civic Bridge on {date}. Independent tool, not an official form.",
    "text.notStated": "Not stated",
    "text.yes": "Yes",
    "text.no": "No",
    "text.theftType": "Type of stolen property",
    "text.date": "Date it happened",
    "text.location": "Incident location",
    "text.property": "Property description",
    "text.identifiers": "Identifying numbers or features",
    "text.suspect": "Suspect or witness details",
    "text.value": "Estimated value",
    "text.financialRisk": "Financial access at risk",
    "text.whatHappened": "What happened:",
    "text.theftEvidence": "Preparation evidence I have (non-official checklist; local requirements vary):",
    "text.noneMarked": "- None marked yet",
    "text.scamType": "Type of scam",
    "text.amount": "Amount lost",
    "text.howPaid": "How I paid",
    "text.channel": "Where the scammer contacted me",
    "text.scammerIds": "Scammer's account, number or profile",
    "text.scamEvidence": "Evidence I have:",

    // Required-field names, as used inside a sentence.
    "field.incidentKind": "incident kind",
    "field.scamType": "scam type",
    "field.theftType": "stolen property type",
    "field.incidentDate": "date",
    "field.paymentMethod": "payment method",
    "field.incidentLocation": "incident location",
    "field.propertyDescription": "property description",
    "field.narrative": "what happened",

    // Refusals from the page's own checks. The assistant receives them too.
    "refuse.nothing": "Nothing to update.",
    "refuse.unknownField": "Unknown field: {field}.",
    "refuse.kind": "Choose online scam or physical theft.",
    "refuse.scamType": "Choose one of the listed scam types.",
    "refuse.theftType": "Choose one of the listed stolen-property types.",
    "refuse.payment": "Choose one of the listed payment methods.",
    "refuse.channel": "Choose one of the listed channels.",
    "refuse.date": "Use a real date in YYYY-MM-DD form.",
    "refuse.future": "The date cannot be in the future.",
    "refuse.amount": "Enter a whole number of rupiah from 0 to 10,000,000,000,000.",
    "refuse.boolean": "Use true or false.",
    "refuse.text": "Enter text.",
    "refuse.narrativeLength": "Keep the account under {max} characters.",
    "refuse.textLength": "Keep this under {max} characters.",
    "refuse.unknownEvidence": "Unknown evidence item: {id}.",
    "refuse.evidenceKind": "That evidence item does not apply to this incident kind.",
    "refuse.evidenceBoolean": "Use true or false for each item.",
    "missing.incidentKind": "Choose whether this is an online scam or physical theft first.",
    "missing.scamType": "Choose the type of scam first.",
    "missing.theftType": "Choose the type of stolen property first.",
    "missing.incidentDate": "Add the date it happened first.",
    "missing.paymentMethod": "Say how you paid, or that you have not sent money.",
    "missing.incidentLocation": "Add a general incident location first; do not disclose more than needed.",
    "missing.propertyDescription": "Describe the stolen property first.",
    "missing.narrative": "Describe what happened in at least {min} characters.",

    // Desks and sharing.
    "desk.unknownTarget": "That desk is not one Civic Bridge can share with.",
    "desk.stale": "The draft changed since you reviewed it. Review it again.",
    "desk.alreadyShared": "This report was already shared with {desk} (reference {reference}).",
    "desk.notAccepted": "{desk} did not accept the report.",
    "desk.shared": "Shared with {desk}. Reference {reference}.",
    "desk.sharedNotice": "Shared with {desk}, a fictional demonstration desk. No real agency or bank received it.",
    "desk.nothingShared": "Nothing has been shared with {desk} yet.",
    "desk.noAnswer": "{desk} did not answer.",
    "desk.unreachable": "{desk} did not answer. Is it running?",
    "desk.timeout": "{desk} did not confirm in time, so it is not known whether it arrived. Check its status before you try again.",
    "desk.received": "Received",
    "desk.reference": "Reference {reference}",
    "desk.note": "Note from the desk: {note}",
    "desk.notShared": "Not shared yet.",
    "desk.complete": "Complete your details to share.",
    "desk.shareAgain": "Share again…",
    "desk.shareReport": "Share report…",
    "desk.checkStatus": "Check status",
    "desk.openPage": "Open the desk's page",
    "route.unknown": "Unknown desk.",
    "route.theftOnlyGeneral": "Physical-theft reports can only go to the General Police Desk.",
    "route.generalTheftOnly": "The General Police Desk accepts physical-theft reports only.",
    "route.bankPayments": "The Bank Fraud Desk accepts online scams paid by bank transfer, e-wallet, QRIS or card only.",
    "route.invalidKind": "Choose a valid incident kind first.",

    // Send page and role pages.
    "send.hint": "Share your report with an eligible demo desk. All three desks are fictional demonstrations: nothing reaches a real agency or bank. You see exactly what is sent before it goes, and nothing is sent until you approve.",
    "send.foot": "Sharing contacts the desk's own site from your browser. The assistant can do the same for you when you ask, with the same approval card.",
    "role.cybercrime.hint": "Demo role. You see the Cybercrime Desk's inbox as its admin. Reports you share appear here.",
    "role.bankfraud.hint": "Demo role. You see the Bank Fraud Desk's inbox as its admin. Reports you share appear here.",
    "role.generalpolice.hint": "Demo role. You see the General Police Desk's inbox as its admin. Physical-theft reports you share appear here.",
    "role.back": "Back to citizen",
    "role.cybercrime.frame": "Cybercrime Desk (Demo) admin inbox",
    "role.bankfraud.frame": "Bank Fraud Desk (Demo) admin inbox",
    "role.generalpolice.frame": "General Police Desk (Demo) admin inbox",

    // The assistant's greeting and its approval dialog (site.js).
    "greeting": "Hello. Tell me what happened, such as a stolen motorcycle or money sent to a scammer. I will fill in your report as we talk and show which demo desk fits. Nothing is shared until you approve it.",
    "greeting.needsKey": "Hello. To start, connect an AI provider in AI settings. Then tell me what happened, and I will help you prepare your report.",
    "dialog.share.title": "Share this report with the desk?",
    "dialog.share.sentence": "Only the report fields below are sent to the selected fictional demo desk. Nothing else is shared.",
    "dialog.share.confirm": "Share report",
    "dialog.share.decline": "Don't share",
    "dialog.technical": "Technical details",
    "dialog.bundled": "Nothing ran. \"{action}\" needs its own confirmation, so ask the assistant to do that on its own.",
    "dialog.nothingShared": "Nothing was shared.",
    "review.sentTo": "Sent to",
    "review.sentToAgency": "{desk}: {role}. A fictional demonstration, not a real agency.",
    "review.sentToAgencyOrBank": "{desk}: {role}. A fictional demonstration, not a real agency or bank.",
    "review.goesTo": "Goes to",
    "review.incidentKind": "Incident kind",
    "review.theftType": "Type of stolen property",
    "review.date": "Date",
    "review.location": "Incident location",
    "review.property": "Property description",
    "review.identifiers": "Identifying numbers or features",
    "review.suspect": "Suspect or witness details",
    "review.value": "Estimated value",
    "review.financialRisk": "Financial access at risk",
    "review.whatHappened": "What happened",
    "review.notShared": "Not shared",
    "review.notSharedValue": "Your identity, AI key, this chat and any files.",
    "review.scamType": "Type of scam",
    "review.amount": "Amount lost",
    "review.howPaid": "How you paid",
    "review.channel": "Where they contacted you",
    "review.scammerIds": "Scammer's account or profile",
  },

  id: {
    "lang.switchTo.en": "Ganti bahasa ke English",
    "lang.switchTo.id": "Ganti bahasa ke Bahasa Indonesia",

    "skip": "Langsung ke konten",
    "sidebar.label": "Utama",
    "brand.label": "Civic Bridge, mitra AI Anda untuk layanan publik",
    "nav.label": "Halaman",
    "nav.myCase": "Kasus saya",
    "nav.switchRole": "Peran admin demo",
    "nav.role-cybercrime": "Polisi siber",
    "nav.role-bankfraud": "Bank",
    "nav.role-generalpolice": "Polisi umum",
    "nav.aiSiteFunded": "disediakan situs",
    "nav.noAi": "Belum ada AI terhubung",
    "view.chat": "Asisten",
    "view.details": "Detail",
    "view.steps": "Langkah berikutnya",
    "view.evidence": "Bukti",
    "view.report": "Laporan",
    "view.send": "Kirim ke desk",
    "view.role-cybercrime": "Admin polisi (demo)",
    "view.role-bankfraud": "Admin bank (demo)",
    "view.role-generalpolice": "Admin polisi umum (demo)",
    "view.settings": "Pengaturan AI",
    "key.missing": "Belum ada kunci AI",
    "key.ready": "Kunci AI sudah diatur",
    "key.pending": "Memeriksa kunci AI",
    "theme.toLight": "Mode terang",
    "theme.toDark": "Mode gelap",
    "independent.title": "Panduan independen.",
    "independent.text": "Tidak dikelola oleh polisi, bank, atau pemerintah.",
    "menu.open": "Buka menu",
    "caseChip.label": "Kemajuan kasus saya. Buka.",
    "progress.count": "{done}/{total} detail",
    "progress.ready": "Kasus siap",
    "emergency.label": "Darurat: hubungi 110 untuk polisi atau 112 untuk darurat nasional",
    "emergency.inDanger": "Dalam bahaya?",

    "assistant.label": "Asisten Civic Bridge",
    "status.connecting": "Menghubungkan asisten… Jika pesan ini tetap muncul, asisten gagal dimuat. Anda tetap bisa memakai halaman dari menu.",
    "status.needsKey": "Asisten memerlukan kunci penyedia AI Anda. Tambahkan di Pengaturan AI.",
    "status.connected": "Asisten terhubung ke halaman ini.",
    "status.failed": "Asisten gagal dimuat. Anda tetap bisa memakai halaman ini secara langsung.",
    "toast.updated": "Kasus Anda diperbarui.",
    "toast.ready": "Laporan Anda siap.",
    "toast.viewReport": "Lihat laporan",
    "toast.viewDetails": "Lihat detail",
    "toast.dismiss": "Tutup",
    "suggestions.label": "Coba tanyakan",
    "chip.investment": "Saya tertipu investasi bodong",
    "chip.investment.prompt": "Seseorang di WhatsApp membujuk saya mengirim uang untuk investasi bodong. Apa yang harus saya lakukan pertama kali?",
    "chip.motorcycle": "Motor saya dicuri",
    "chip.motorcycle.prompt": "Motor saya dicuri. Bantu saya menyiapkan detail dan langkah berikutnya tanpa meminta informasi lokasi lebih dari yang diperlukan.",
    "chip.evidence": "Bukti apa yang perlu disimpan?",
    "chip.evidence.prompt": "Bukti apa yang perlu saya kumpulkan sebelum melaporkan kejadian?",
    "fineprint": "Civic Bridge bisa keliru. Periksa sumber resmi, dan jangan bagikan kata sandi, PIN, atau OTP.",
    "chat.placeholder": "Ceritakan apa yang terjadi…",
    "chat.placeholderBusy": "Tambahkan arahan selagi asisten bekerja…",
    "chat.send": "Kirim",
    "chat.newChat": "Obrolan baru",

    "summary.region": "Ringkasan kasus",
    "summary.empty": "Belum ada kasus. Ceritakan apa yang terjadi, atau isi semua detail sekaligus.",
    "summary.fillDetails": "Isi detail",
    "summary.progress": "{done} dari {total} detail wajib tersimpan",
    "summary.saved": "tersimpan",
    "summary.missing": "belum diisi",
    "summary.stillNeeded": "Masih perlu: {fields}.",
    "summary.ready": "Kasus Anda siap dikirim ke desk demo.",
    "summary.viewDetails": "Lihat detail",
    "summary.send": "Kirim ke desk",
    "summary.show": "Tampilkan",
    "summary.hide": "Sembunyikan",
    "summary.showLabel": "Tampilkan ringkasan kasus",
    "summary.hideLabel": "Sembunyikan ringkasan kasus",

    "settings.hint": "Asisten berjalan di browser Anda dengan kunci penyedia AI milik Anda sendiri. Situs ini tidak pernah melihat atau membayarnya.",
    "settings.back": "Kembali ke asisten",
    "aiHelp.title": "Cara menghubungkan AI",
    "aiHelp.own": "Asisten berjalan di browser Anda dengan kunci Anda sendiri. Situs ini tidak pernah membayar biaya AI.",
    "aiHelp.otari": "perlu saldo di otari.ai.",
    "aiHelp.openrouter": "ada model gratis, dengan batas jumlah permintaan.",
    "aiHelp.google": "ada paket gratis.",
    "aiHelp.dashscope": "tempel kunci, buka Advanced settings, lalu isi:",
    "aiHelp.check": "Setelah Save and start, periksa baris In use: baris itu menyebut penyedia, model, dan akhir kunci yang dipakai chat.",
    "aiHelp.safety": "Pakai kunci yang punya batas pengeluaran, dan hapus pengaturan tersimpan setelah selesai mencoba.",

    "error.open": "Buka Pengaturan AI",
    "error.technical": "Detail teknis",
    "error.balance.title": "Saldo di penyedia AI Anda habis",
    "error.balance.advice": "Penyedia menolak permintaan karena saldo akun habis (HTTP 402). Isi ulang saldo di otari.ai jika Anda memakai Otari, atau pilih penyedia lain di Pengaturan AI.",
    "error.key.title": "Penyedia menolak kunci Anda",
    "error.key.advice": "Kunci salah, kedaluwarsa, atau tidak diizinkan untuk model ini (HTTP 401 atau 403). Salin ulang kunci dari dasbor penyedia Anda, lalu tempel di Pengaturan AI.",
    "error.region.title": "Kunci dan wilayah Otari tidak cocok",
    "error.region.advice": "Otari menjawab 421: kunci ini milik wilayah lain. Kunci yang diawali otk_v1_eu_ adalah kunci EU dan memerlukan Provider URL https://eu.api.otari.ai/api/v1; kunci lain memakai alamat bawaan Otari di AS. Ubah Provider URL di Advanced settings pada Pengaturan AI.",
    "error.rate.title": "Terlalu banyak permintaan",
    "error.rate.advice": "Penyedia membatasi permintaan, atau kuota Anda habis (HTTP 429). Model gratis sering punya batas yang ketat. Tunggu sebentar lalu coba lagi, atau ganti model atau penyedia di Pengaturan AI.",
    "error.network.title": "Penyedia AI tidak dapat dihubungi",
    "error.network.advice": "Browser tidak dapat menghubungi penyedia. Provider URL mungkin salah, koneksi terputus, atau penyedia tidak menerima permintaan dari browser (CORS). Periksa Provider URL di Advanced settings pada Pengaturan AI.",
    "error.model.title": "Penyedia ini tidak menyediakan model itu",
    "error.model.advice": "Nama model tidak ada di daftar penyedia ini. Ketik model yang disediakan penyedia di kolom Model, di Advanced settings pada Pengaturan AI.",
    "error.noKey.title": "Belum ada kunci AI",
    "error.noKey.advice": "Asisten memerlukan kunci penyedia AI milik Anda sebelum bisa menjawab. Hubungkan penyedia atau tempel kunci di Pengaturan AI.",

    "details.hint": "Apa yang terjadi. Data tetap di tab browser ini, tidak ada yang disimpan di server.",
    "details.incidentKind": "Jenis kejadian",
    "details.date": "Tanggal kejadian",
    "details.scamType": "Jenis penipuan",
    "details.payment": "Bagaimana Anda membayar?",
    "details.moreScam": "Tambah detail penipuan (opsional)",
    "details.amount": "Jumlah kerugian (IDR)",
    "details.channel": "Tempat pelaku menghubungi Anda",
    "details.scammerIds": "Rekening, nomor telepon, atau profil pelaku",
    "details.theftType": "Jenis barang yang dicuri",
    "details.location": "Lokasi kejadian",
    "details.locationHint": "Lokasi umum sudah cukup. Jangan berikan lebih dari yang diperlukan.",
    "details.property": "Deskripsi barang",
    "details.property.placeholder": "Merek, model, warna, dan ciri khusus.",
    "details.moreTheft": "Tambah detail pencurian (opsional)",
    "details.identifiers": "Nomor identitas atau ciri barang",
    "details.identifiers.placeholder": "Nomor polisi, rangka, mesin, seri, atau IMEI, jika ada.",
    "details.suspect": "Keterangan pelaku atau saksi",
    "details.value": "Perkiraan nilai (IDR)",
    "details.financialRisk": "Barang yang dicuri mungkin membuka akses ke rekening bank atau pembayaran",
    "details.narrative": "Apa yang terjadi, secara berurutan",
    "details.narrative.placeholder": "Ceritakan apa yang terjadi sesuai urutan waktu.",
    "details.next": "Lihat langkah berikutnya",
    "select.choose": "Pilih…",

    "steps.hint": "Daftar ini berubah sesuai jawaban Anda. Periksa setiap situs resmi sebelum bertindak.",
    "steps.unconfirmed": " (belum dipastikan; periksa alamatnya)",
    "steps.next": "Kumpulkan bukti",
    "station.title": "Cari Polsek atau Polres terdekat",
    "station.hint": "Opsional. Masukkan hanya kota atau kabupaten. Civic Bridge tidak mengirim lokasi ke AI atau desk demo. Membuka hasil akan mengirim pencarian Anda ke Google Maps, yang memakai kebijakan privasinya sendiri.",
    "station.area": "Kota atau kabupaten",
    "station.placeholder": "Contoh: Sleman, Yogyakarta",
    "station.search": "Cari di peta",
    "station.nearby": "Pakai lokasi saya di Maps",
    "station.verify": "Periksa lewat Polri",
    "station.note": "Hasil peta bersifat perkiraan. Kantor terdekat belum tentu wilayah hukum yang tepat; pastikan alamat, layanan, dan tempat melapor lewat saluran resmi Polri. Dalam bahaya, hubungi 110 atau 112.",
    "station.invalid": "Masukkan kota atau kabupaten, tanpa alamat rumah lengkap.",
    "station.opening": "Membuka hasil peta perkiraan. Pastikan kantor dan tempat melapor lewat saluran resmi Polri.",

    "partner.title": "Situs mitra independen",
    "partner.costNote": "Panggilan mitra berjalan di browser Anda dengan kunci AI Anda sendiri dan menggunakan lebih banyak token daripada perkiraan di kartu persetujuan.",
    "partner.alwaysAllowNote": "Memilih Always allow akan melewati kartu persetujuan untuk host mitra tersebut sampai Anda memuat ulang halaman ini.",
    "partner.openPage": "Buka halaman {name}",
    "partner.slow": "{partner} belum menjawab setelah 60 detik. Draf Anda tetap tersimpan di halaman ini, dan halaman Detail serta Kirim ke desk tetap bisa digunakan.",
    "partner.slowDetails": "Buka detail",
    "partner.slowDismiss": "Tutup",

    "evidence.note": "Centang yang sudah Anda miliki. Jangan hapus apa pun.",
    "evidence.theftNote": "Daftar persiapan tidak resmi. Persyaratan berbeda di tiap daerah; pastikan ke SPKT Polsek/Polres terdekat.",
    "evidence.next": "Susun laporan saya",

    "report.hint": "Siap disalin dan diserahkan. Laporan terisi seiring Anda menjawab.",
    "report.copy": "Salin laporan",
    "report.share": "Bagikan ke desk",
    "report.clear": "Mulai dari awal",
    "report.foot": "Data rujukan terakhir diperiksa 1 Januari 2027. Civic Bridge tidak dapat mengirim laporan resmi, memulihkan barang atau uang, atau memberi nasihat hukum.",
    "report.stillNeeded": "Masih perlu: {fields}. Isi di halaman Detail, atau ceritakan ke asisten.",
    "report.ready": "Siap. Bagikan ke desk yang memenuhi syarat, atau salin.",
    "report.shareNote": "Lengkapi detail wajib ini sebelum membuka Kirim ke desk: {fields}.",
    "report.copied": "Laporan disalin.",
    "report.copyBlocked": "Browser ini memblokir penyalinan. Pilih teksnya dan salin secara manual.",
    "report.cleared": "Draf dihapus.",

    "text.theftTitle": "LAPORAN PENCURIAN FISIK (DRAFT)",
    "text.scamTitle": "LAPORAN PENIPUAN ONLINE (DRAFT)",
    "text.prepared": "Disiapkan dengan Civic Bridge pada {date}. Alat independen, bukan formulir resmi.",
    "text.notStated": "Tidak disebutkan",
    "text.yes": "Ya",
    "text.no": "Tidak",
    "text.theftType": "Jenis barang yang dicuri",
    "text.date": "Tanggal kejadian",
    "text.location": "Lokasi kejadian",
    "text.property": "Deskripsi barang",
    "text.identifiers": "Nomor identitas atau ciri barang",
    "text.suspect": "Keterangan pelaku atau saksi",
    "text.value": "Perkiraan nilai",
    "text.financialRisk": "Akses keuangan berisiko",
    "text.whatHappened": "Apa yang terjadi:",
    "text.theftEvidence": "Bukti persiapan yang saya miliki (daftar tidak resmi; persyaratan berbeda di tiap daerah):",
    "text.noneMarked": "- Belum ada yang ditandai",
    "text.scamType": "Jenis penipuan",
    "text.amount": "Jumlah kerugian",
    "text.howPaid": "Cara saya membayar",
    "text.channel": "Tempat pelaku menghubungi saya",
    "text.scammerIds": "Rekening, nomor, atau profil pelaku",
    "text.scamEvidence": "Bukti yang saya miliki:",

    "field.incidentKind": "jenis kejadian",
    "field.scamType": "jenis penipuan",
    "field.theftType": "jenis barang yang dicuri",
    "field.incidentDate": "tanggal",
    "field.paymentMethod": "cara pembayaran",
    "field.incidentLocation": "lokasi kejadian",
    "field.propertyDescription": "deskripsi barang",
    "field.narrative": "apa yang terjadi",

    "refuse.nothing": "Tidak ada yang diperbarui.",
    "refuse.unknownField": "Kolom tidak dikenal: {field}.",
    "refuse.kind": "Pilih penipuan online atau pencurian fisik.",
    "refuse.scamType": "Pilih salah satu jenis penipuan yang tersedia.",
    "refuse.theftType": "Pilih salah satu jenis barang curian yang tersedia.",
    "refuse.payment": "Pilih salah satu cara pembayaran yang tersedia.",
    "refuse.channel": "Pilih salah satu saluran yang tersedia.",
    "refuse.date": "Gunakan tanggal yang benar dengan format YYYY-MM-DD.",
    "refuse.future": "Tanggal tidak boleh di masa depan.",
    "refuse.amount": "Masukkan bilangan bulat rupiah dari 0 sampai 10.000.000.000.000.",
    "refuse.boolean": "Gunakan true atau false.",
    "refuse.text": "Masukkan teks.",
    "refuse.narrativeLength": "Ceritakan dalam kurang dari {max} karakter.",
    "refuse.textLength": "Isian ini harus kurang dari {max} karakter.",
    "refuse.unknownEvidence": "Bukti tidak dikenal: {id}.",
    "refuse.evidenceKind": "Bukti itu tidak berlaku untuk jenis kejadian ini.",
    "refuse.evidenceBoolean": "Gunakan true atau false untuk setiap item.",
    "missing.incidentKind": "Pilih dulu apakah ini penipuan online atau pencurian fisik.",
    "missing.scamType": "Pilih dulu jenis penipuannya.",
    "missing.theftType": "Pilih dulu jenis barang yang dicuri.",
    "missing.incidentDate": "Isi dulu tanggal kejadiannya.",
    "missing.paymentMethod": "Sebutkan cara Anda membayar, atau bahwa Anda belum mengirim uang.",
    "missing.incidentLocation": "Isi dulu lokasi kejadian secara umum; jangan berikan lebih dari yang diperlukan.",
    "missing.propertyDescription": "Jelaskan dulu barang yang dicuri.",
    "missing.narrative": "Ceritakan apa yang terjadi minimal {min} karakter.",

    "desk.unknownTarget": "Civic Bridge tidak dapat berbagi dengan desk itu.",
    "desk.stale": "Draf berubah sejak Anda memeriksanya. Periksa lagi.",
    "desk.alreadyShared": "Laporan ini sudah dibagikan ke {desk} (referensi {reference}).",
    "desk.notAccepted": "{desk} tidak menerima laporan ini.",
    "desk.shared": "Sudah dibagikan ke {desk}. Referensi {reference}.",
    "desk.sharedNotice": "Sudah dibagikan ke {desk}, desk demonstrasi fiktif. Tidak ada lembaga atau bank sungguhan yang menerimanya.",
    "desk.nothingShared": "Belum ada yang dibagikan ke {desk}.",
    "desk.noAnswer": "{desk} tidak menjawab.",
    "desk.unreachable": "{desk} tidak menjawab. Apakah desk itu sedang berjalan?",
    "desk.timeout": "{desk} tidak memberi konfirmasi tepat waktu, jadi belum diketahui apakah laporan sampai. Cek statusnya sebelum mencoba lagi.",
    "desk.received": "Diterima",
    "desk.reference": "Referensi {reference}",
    "desk.note": "Catatan dari desk: {note}",
    "desk.notShared": "Belum dibagikan.",
    "desk.complete": "Lengkapi detail Anda untuk berbagi.",
    "desk.shareAgain": "Bagikan lagi…",
    "desk.shareReport": "Bagikan laporan…",
    "desk.checkStatus": "Cek status",
    "desk.openPage": "Buka halaman desk",
    "route.unknown": "Desk tidak dikenal.",
    "route.theftOnlyGeneral": "Laporan pencurian fisik hanya bisa dikirim ke General Police Desk.",
    "route.generalTheftOnly": "General Police Desk hanya menerima laporan pencurian fisik.",
    "route.bankPayments": "Bank Fraud Desk hanya menerima penipuan online yang dibayar lewat transfer bank, e-wallet, QRIS, atau kartu.",
    "route.invalidKind": "Pilih dulu jenis kejadian yang valid.",

    "send.hint": "Bagikan laporan Anda ke desk demo yang memenuhi syarat. Ketiga desk adalah demonstrasi fiktif: tidak ada yang sampai ke lembaga atau bank sungguhan. Anda melihat persis apa yang dikirim sebelum terkirim, dan tidak ada yang dikirim sampai Anda menyetujuinya.",
    "send.foot": "Berbagi akan menghubungi situs desk itu langsung dari browser Anda. Asisten dapat melakukan hal yang sama saat Anda minta, dengan kartu persetujuan yang sama.",
    "role.cybercrime.hint": "Peran demo. Anda melihat kotak masuk Cybercrime Desk sebagai adminnya. Laporan yang Anda bagikan muncul di sini.",
    "role.bankfraud.hint": "Peran demo. Anda melihat kotak masuk Bank Fraud Desk sebagai adminnya. Laporan yang Anda bagikan muncul di sini.",
    "role.generalpolice.hint": "Peran demo. Anda melihat kotak masuk General Police Desk sebagai adminnya. Laporan pencurian fisik yang Anda bagikan muncul di sini.",
    "role.back": "Kembali sebagai warga",
    "role.cybercrime.frame": "Kotak masuk admin Cybercrime Desk (Demo)",
    "role.bankfraud.frame": "Kotak masuk admin Bank Fraud Desk (Demo)",
    "role.generalpolice.frame": "Kotak masuk admin General Police Desk (Demo)",

    "greeting": "Halo. Ceritakan apa yang terjadi, misalnya motor dicuri atau uang terkirim ke penipu. Saya akan mengisi laporan sambil kita mengobrol dan menunjukkan desk demo yang sesuai. Tidak ada yang dibagikan sebelum Anda menyetujuinya.",
    "greeting.needsKey": "Halo. Untuk mulai, hubungkan penyedia AI di Pengaturan AI. Setelah itu, ceritakan apa yang terjadi dan saya akan membantu menyiapkan laporan Anda.",
    "dialog.share.title": "Bagikan laporan ini ke desk?",
    "dialog.share.sentence": "Hanya kolom laporan di bawah ini yang dikirim ke desk demo fiktif yang dipilih. Tidak ada hal lain yang dibagikan.",
    "dialog.share.confirm": "Bagikan laporan",
    "dialog.share.decline": "Jangan bagikan",
    "dialog.technical": "Detail teknis",
    "dialog.bundled": "Tidak ada yang dijalankan. \"{action}\" perlu konfirmasi tersendiri, jadi minta asisten melakukannya secara terpisah.",
    "dialog.nothingShared": "Tidak ada yang dibagikan.",
    "review.sentTo": "Dikirim ke",
    "review.sentToAgency": "{desk}: {role}. Demonstrasi fiktif, bukan lembaga sungguhan.",
    "review.sentToAgencyOrBank": "{desk}: {role}. Demonstrasi fiktif, bukan lembaga atau bank sungguhan.",
    "review.goesTo": "Tujuan",
    "review.incidentKind": "Jenis kejadian",
    "review.theftType": "Jenis barang yang dicuri",
    "review.date": "Tanggal",
    "review.location": "Lokasi kejadian",
    "review.property": "Deskripsi barang",
    "review.identifiers": "Nomor identitas atau ciri barang",
    "review.suspect": "Keterangan pelaku atau saksi",
    "review.value": "Perkiraan nilai",
    "review.financialRisk": "Akses keuangan berisiko",
    "review.whatHappened": "Apa yang terjadi",
    "review.notShared": "Tidak dibagikan",
    "review.notSharedValue": "Identitas Anda, kunci AI, percakapan ini, dan file apa pun.",
    "review.scamType": "Jenis penipuan",
    "review.amount": "Jumlah kerugian",
    "review.howPaid": "Cara Anda membayar",
    "review.channel": "Tempat pelaku menghubungi Anda",
    "review.scammerIds": "Rekening atau profil pelaku",
  },
};

let current = null;

/** The visitor's saved language, or null when none is saved or storage is blocked. */
function savedLanguage() {
  try {
    const value = typeof localStorage === "undefined" ? null : localStorage.getItem(STORAGE_KEY);
    return LANGUAGES.includes(value) ? value : null;
  } catch {
    // A browser that blocks storage still works, in the default language.
    return null;
  }
}

/** The active language: the visitor's choice, else Indonesian. */
export function getLanguage() {
  if (!current) current = savedLanguage() || DEFAULT_LANGUAGE;
  return current;
}

/**
 * Switch the active language, remember it and tell the page.
 *
 * :param lang: "id" or "en". Anything else keeps the current language.
 * :return: The active language.
 */
export function setLanguage(lang) {
  if (!LANGUAGES.includes(lang)) return getLanguage();
  current = lang;
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Blocked storage keeps the choice for this visit only.
  }
  if (typeof document !== "undefined" && document) {
    if (document.documentElement) document.documentElement.lang = lang;
    if (typeof document.dispatchEvent === "function" && typeof CustomEvent === "function") {
      document.dispatchEvent(new CustomEvent("language-changed", { detail: { lang } }));
    }
  }
  return lang;
}

/**
 * Look up a string in a given language and fill in {name} placeholders.
 *
 * :param lang: "id" or "en".
 * :param key: The dictionary key.
 * :param vars: Values for the placeholders. A placeholder without a value stays as written.
 * :return: The string, the English string when the language lacks it, or the key.
 */
export function tIn(lang, key, vars = {}) {
  const table = DICTIONARY[lang] || DICTIONARY.en;
  const template = table[key] ?? DICTIONARY.en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name) => (Object.hasOwn(vars, name) ? String(vars[name]) : match));
}

/** Look up a string in the active language. See tIn(). */
export function t(key, vars = {}) {
  return tIn(getLanguage(), key, vars);
}

// Static markup names its key in one of these attributes. data-i18n replaces the element's
// text, so it sits only on elements that hold text alone, never on one with an icon inside.
const BINDINGS = [
  ["data-i18n", (element, text) => { element.textContent = text; }],
  ["data-i18n-placeholder", (element, text) => element.setAttribute("placeholder", text)],
  ["data-i18n-aria-label", (element, text) => element.setAttribute("aria-label", text)],
  ["data-i18n-title", (element, text) => element.setAttribute("title", text)],
  ["data-i18n-prompt", (element, text) => element.setAttribute("data-prompt", text)],
];

/**
 * Write the active language into every marked element of the static markup.
 *
 * :param doc: The document, or any root with querySelectorAll.
 */
export function applyTranslations(doc) {
  if (!doc || typeof doc.querySelectorAll !== "function") return;
  for (const [attribute, apply] of BINDINGS) {
    for (const element of doc.querySelectorAll(`[${attribute}]`)) {
      apply(element, t(element.getAttribute(attribute)));
    }
  }
}

// ---- Catalog data ------------------------------------------------------------------
// data.js and desks.js write each label as {en, id}. localize() turns those into getters, so
// every reader of item.label (render, the report, the dialog, the assistant's state) gets the
// active language, and a spread or JSON copy gets a plain string.

const SOURCES = new WeakMap();
const isTranslation = (value) => value !== null && typeof value === "object" && !Array.isArray(value)
  && typeof value.en === "string" && typeof value.id === "string";
const pick = (texts) => texts[getLanguage()] ?? texts.en;

/**
 * Replace each {en, id} field of a record with a getter for the active language.
 *
 * :param record: A catalog entry, changed in place.
 * :return: The same record.
 */
export function localize(record) {
  const texts = {};
  for (const [field, value] of Object.entries(record)) {
    if (!isTranslation(value)) continue;
    texts[field] = value;
    Object.defineProperty(record, field, { enumerable: true, configurable: true, get: () => pick(value) });
  }
  SOURCES.set(record, texts);
  return record;
}

/**
 * Read one field of a localized record in a given language, whatever the active one is.
 * Tool schemas use it to stay in English.
 *
 * :param record: A record passed through localize().
 * :param field: The field name.
 * :param lang: "id" or "en".
 * :return: The text in that language, or the field's value when it is not translated.
 */
export function textIn(record, field, lang) {
  const texts = (SOURCES.get(record) || {})[field];
  return texts ? texts[lang] ?? texts.en : record[field];
}

/**
 * Build a list whose items read in the active language.
 *
 * :param items: {en, id} pairs.
 * :return: An array whose entries are getters.
 */
export function localizedList(items) {
  const list = [];
  items.forEach((texts, index) => {
    Object.defineProperty(list, index, { enumerable: true, get: () => pick(texts) });
  });
  return list;
}

// ---- Numbers and dates ---------------------------------------------------------------

/** A rupiah amount the way each language writes it: "IDR 1,500,000" or "Rp 1.500.000". */
export function formatIdr(amount) {
  return getLanguage() === "id"
    ? `Rp ${new Intl.NumberFormat("id-ID").format(amount)}`
    : `IDR ${new Intl.NumberFormat("en-US").format(amount)}`;
}

/** A YYYY-MM-DD date as a short local date, such as "16 Jan 2026", or the text unchanged. */
export function formatDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text || ""));
  if (!match) return String(text || "");
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.toLocaleDateString(getLanguage() === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
}
