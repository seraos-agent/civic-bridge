// Optional police-station map search. This page never reads device coordinates and never
// sends the area to the assistant or a demo desk. A search leaves Civic Bridge only after
// the visitor submits the form, and the third-party map applies its own privacy policy.
import { t } from "./i18n.js";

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

/**
 * Show a status message by its dictionary key. The key stays on the element as data-i18n, so
 * a later language switch (applyTranslations) rewrites the message that is showing now.
 */
function showStatus(status, key) {
  status.setAttribute("data-i18n", key);
  status.textContent = t(key);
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
      showStatus(status, "station.invalid");
      area.setAttribute("aria-invalid", "true");
      area.focus();
      return;
    }
    area.removeAttribute("aria-invalid");
    showStatus(status, "station.opening");
    const popup = open(url, "_blank", "noopener,noreferrer");
    if (popup) popup.opener = null;
  });
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  mountPoliceStationFinder();
}
