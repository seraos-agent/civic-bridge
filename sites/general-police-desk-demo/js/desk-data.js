// General Police Desk (Demo): public preparation guidance for physical-theft reports.
//
// This fictional front desk is a DEMONSTRATION. It is not the police, it is not connected
// to any agency, and nothing submitted here reaches a real agency. Requirements vary by
// location, so people with a real case should confirm them with their nearest Polsek/Polres SPKT.

export const LAST_CHECKED = "2026-12-10";

export const DESK = {
  id: "generalpolice",
  name: "General Police Desk (Demo)",
  shortName: "General Police Desk",
  role: "Mock general police front desk",
  referencePrefix: "GPD",
  demoNotice:
    "Fictional demonstration only. This is not the police, nothing here reaches a real agency, and this desk cannot create an official police report.",
  realChannel: {
    name: "Nearest Polsek/Polres SPKT",
    url: "https://polri.go.id",
    confirmed: true,
  },
};

export const STATUSES = [
  { id: "received", label: "Received by demo desk" },
  { id: "need_more_info", label: "Needs more information" },
  { id: "ready_for_real_report", label: "Preparation reviewed (demo)" },
  { id: "closed", label: "Closed" },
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

export const SOURCES = [
  {
    name: "Official Indonesian National Police (Polri) site and Call Center 110 information",
    url: "https://polri.go.id",
    used: "Official police information and Call Center 110",
  },
  {
    name: "Official Polri-hosted SPKT service document",
    url: "https://pid.kepri.polri.go.id/wp-content/uploads/2017/10/ISO-LANTAS-INTEL-DAN-SPKT.pdf",
    used: "General context on SPKT police-report services",
  },
  {
    name: "UK government guidance: Indonesia reporting a crime or police misconduct",
    url: "https://www.gov.uk/guidance/indonesia-reporting-a-crime-or-police-misconduct",
    used: "General guidance to report crime to local police and retain report records",
  },
];

// Non-official preparation checklist compiled for this demonstration. It is not a list of
// guaranteed requirements. Requirements vary and must be confirmed with the local SPKT.
export const BRING_FOR_ANY_REPORT = [
  "A clear timeline with the exact date, time and location of the theft",
  "Proof of ownership, such as a receipt, registration document, photograph or account record",
  "Identifying numbers and features, such as a plate, frame/VIN, engine, serial or IMEI number",
  "Photographs, video, nearby CCTV details and witness contact details, if safely available",
  "An identity document and copies only if the local SPKT confirms they are required",
];

// These are non-official preparation suggestions, not guaranteed filing requirements.
export const EXTRA_BY_TYPE = {
  motorcycle: [
    "STNK/BPKB or other ownership records, if available",
    "Registration plate, frame number and engine number",
    "Make, model, year, colour, modifications and recent photographs",
    "Key details and the exact place where the motorcycle was last secured",
  ],
  car: [
    "STNK/BPKB or other ownership records, if available",
    "Registration plate and chassis/VIN and engine numbers",
    "Make, model, year, colour, distinguishing features and recent photographs",
  ],
  bicycle: ["Frame serial number, make, model, colour and recent photographs"],
  phone: ["IMEI or serial number, purchase/account records and device make, model and colour"],
  electronics: ["Serial numbers, receipts, warranty records and photographs"],
  documents: ["A list of each missing document and the issuing authority"],
  other_property: ["Serial numbers, receipts, photographs and distinguishing marks"],
};

export const URGENT_GUIDANCE = [
  "If anyone is in danger or the theft is in progress, call 110/112 first and move to safety.",
  "Preserve the scene and evidence. Do not confront a suspect; seek nearby CCTV and ask that footage be retained.",
  "Note the exact time and location while details are fresh.",
  "Gather ownership records and identifying numbers for the stolen property.",
  "Make a real report through the nearest Polsek/Polres SPKT. Requirements vary, so confirm them locally.",
];

export const PROCESS = [
  "Civic Bridge can share a demonstration report with this fictional desk only after the sender approves exactly what is shared.",
  "The demo admin can review the preparation details and set a demonstration status.",
  "Nothing here reaches the police or any real agency. A real report must be made through the nearest Polsek/Polres SPKT.",
];

/** Preparation items for one theft type, or only common items when the type is unknown. */
export function requirementsFor(theftType) {
  const type = THEFT_TYPES.find((item) => item.id === theftType);
  return {
    theftType: type ? type.id : null,
    theftTypeLabel: type ? type.label : null,
    bringForAnyReport: [...BRING_FOR_ANY_REPORT],
    extraForThisType: type ? [...(EXTRA_BY_TYPE[type.id] || [])] : [],
    nonOfficialChecklist: true,
  };
}

/** Public guidance only. This read never returns case data. */
export function filingGuide(theftType) {
  return {
    desk: { name: DESK.name, role: DESK.role, demo: true },
    notice: DESK.demoNotice,
    urgentGuidance: [...URGENT_GUIDANCE],
    ...requirementsFor(theftType),
    process: [...PROCESS],
    statuses: STATUSES.map((status) => status.label),
    realChannel: { ...DESK.realChannel },
    localConfirmationRequired: true,
    sources: SOURCES.map((source) => ({ ...source })),
    lastChecked: LAST_CHECKED,
  };
}
