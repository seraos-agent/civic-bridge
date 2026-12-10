// Fill the public page from the same guidance data used by the site and bridge actions.
import { DESK, THEFT_TYPES, PROCESS, SOURCES, LAST_CHECKED, URGENT_GUIDANCE, requirementsFor } from "./desk-data.js";

const byId = (id) => document.getElementById(id);
const theme = new URLSearchParams(location.search).get("theme");
document.documentElement.dataset.theme = theme === "light" ? "light" : "dark";

function fill(list, items) {
  list.textContent = "";
  for (const text of items) {
    const item = document.createElement("li");
    item.textContent = text;
    list.appendChild(item);
  }
}

function show(theftType) {
  const need = requirementsFor(theftType);
  fill(byId("bring"), need.bringForAnyReport);
  fill(byId("extra"), need.extraForThisType);
  byId("extra-title").hidden = need.extraForThisType.length === 0;
}

const select = byId("type");
const any = document.createElement("option");
any.value = "";
any.textContent = "Any stolen property";
select.appendChild(any);
for (const type of THEFT_TYPES) {
  const option = document.createElement("option");
  option.value = type.id;
  option.textContent = type.label;
  select.appendChild(option);
}
select.addEventListener("change", () => show(select.value));
show("");

fill(byId("urgent"), URGENT_GUIDANCE);
fill(byId("process"), PROCESS);
byId("checked").textContent = `Non-official preparation checklist. Last checked ${LAST_CHECKED}. Confirm requirements locally.`;

const sourceList = byId("source-list");
for (const source of SOURCES) {
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = source.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = source.name;
  item.append(link, document.createTextNode(` — ${source.used}`));
  sourceList.appendChild(item);
}

document.title = `${DESK.name}: physical-theft report preparation`;
