// Fills the public page from the same data the agent reads, so the page and the agent agree.
import { DESK, SCAM_TYPES, PROCESS, FIRST_HOUR, SOURCES, LAST_CHECKED, requirementsFor } from "./desk-data.js";

const byId = (id) => document.getElementById(id);
const theme = new URLSearchParams(location.search).get("theme");
document.documentElement.dataset.theme = theme === "light" ? "light" : "dark";

function fill(list, items) {
  list.textContent = "";
  for (const text of items) {
    const li = document.createElement("li");
    li.textContent = text;
    list.appendChild(li);
  }
}

function show(scamType) {
  const need = requirementsFor(scamType);
  fill(byId("bring"), need.bringForAnyReport);
  fill(byId("extra"), need.extraForThisType);
  byId("extra-title").hidden = need.extraForThisType.length === 0;
}

const select = byId("type");
const any = document.createElement("option");
any.value = "";
any.textContent = "Any type";
select.appendChild(any);
for (const type of SCAM_TYPES) {
  const option = document.createElement("option");
  option.value = type.id;
  option.textContent = type.label;
  select.appendChild(option);
}
select.addEventListener("change", () => show(select.value));
show("");

fill(byId("process"), PROCESS);
fill(byId("first"), FIRST_HOUR);
byId("sources").textContent =
  `Source: ${SOURCES.map((s) => s.name).join("; ")}. Extra items by type are general suggestions for this demo, not an official checklist. Checked ${LAST_CHECKED}.`;
document.title = `${DESK.name}: a fictional bank fraud desk`;
