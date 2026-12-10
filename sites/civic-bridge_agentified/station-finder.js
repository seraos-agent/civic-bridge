// Optional police-station map search. This page never reads device coordinates and never
// sends the area to the assistant or a demo desk. A search leaves Civic Bridge only after
// the visitor submits the form, and the third-party map applies its own privacy policy.

const MAX_AREA_LENGTH = 120;

/** Build a Google Maps search URL from a city or district, or null for invalid input. */
export function policeStationMapUrl(area) {
  const normalized = typeof area === "string" ? area.trim().replace(/\s+/g, " ") : "";
  if (!normalized || normalized.length > MAX_AREA_LENGTH) return null;
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  url.searchParams.set("query", `Polsek Polres ${normalized}`);
  return url.href;
}

export function mountPoliceStationFinder(doc = document, open = window.open.bind(window)) {
  const form = doc.getElementById("police-station-form");
  const area = doc.getElementById("police-area");
  const status = doc.getElementById("police-station-status");
  if (!form || !area || !status) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const url = policeStationMapUrl(area.value);
    if (!url) {
      status.textContent = "Enter a city or district, without a full home address.";
      area.setAttribute("aria-invalid", "true");
      area.focus();
      return;
    }
    area.removeAttribute("aria-invalid");
    status.textContent = "Opening approximate map results. Verify the office and reporting location through official Polri channels.";
    const popup = open(url, "_blank", "noopener,noreferrer");
    if (popup) popup.opener = null;
  });
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  mountPoliceStationFinder();
}
