# Civic Bridge

An open agentic website for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/).
It helps people in Indonesia prepare next steps and a clear report after an online scam or physical
theft. Deterministic page rules route each case only to an eligible fictional demo desk, and nothing
is shared until the visitor approves every field that will be sent.

Civic Bridge is independent. It is not run by the police, a bank or the government. Its mock police
cyber unit, bank fraud unit and general police front desk are **fictional demonstrations**. Nothing in
this repository creates an official report or reaches a real agency or bank.

## What is in the repository

| Folder | What it is |
| --- | --- |
| `sites/civic-bridge_agentified` | Main site: assistant, conditional case form, sourced steps, deterministic routing, sharing and demo admin roles |
| `sites/cybercrime-desk-demo` | Mock police cyber unit for online-scam reports |
| `sites/bank-fraud-desk-demo` | Mock bank fraud unit for eligible bank, card, QRIS and e-wallet scam payments |
| `sites/general-police-desk-demo` | Mock general police front desk for physical-theft reports, including stolen vehicles |
| `sites/civic-bridge` | Plain site before it was agentified, kept as the skill's input |
| `scripts/serve-civic-bridge-qwen.mjs` | Loopback-only Qwen proxy for local development |
| `brand/` | Original logo |
| `_reference/` | Local copy of the official challenge repository; ignored by Git |

## Live

| Site | Address |
| --- | --- |
| Civic Bridge | https://civic-bridge-fawn.vercel.app/ |
| Cybercrime Desk (Demo) | https://civic-bridge-cybercrime-desk.vercel.app/ |
| Bank Fraud Desk (Demo) | https://civic-bridge-bank-fraud-desk.vercel.app/ |
| General Police Desk (Demo) | https://civic-bridge-general-police-desk.vercel.app/ |

Network URL for other sites: `https://civic-bridge-fawn.vercel.app/civic_bridge`

## Case routing

Routing is enforced by page code, not left to the model:

| Case | Eligible demo desk |
| --- | --- |
| Online scam, no payment or cash/crypto | Cybercrime Desk only |
| Online scam paid by bank transfer, e-wallet, QRIS or card | Cybercrime Desk and Bank Fraud Desk |
| Physical theft, including a stolen motorcycle, car, phone or documents | General Police Desk only |
| Missing or ambiguous incident kind | No desk until the case is classified |

A stolen phone can also flag that financial access may be at risk. Civic Bridge then tells the
visitor to contact the real bank or payment provider through an official channel, but the physical-
theft report still routes only to the General Police Desk demo.

## Language, case summary and AI setup help

The interface opens in Indonesian; the sidebar toggle switches to English and the choice is kept in
this browser. Report payloads, IDs and enum values are identical in both languages. The chat view has
a live case summary that shows which required details are saved or missing. It shows values only for
incident kind, subtype and date, never the narrative, location or identifiers. The **Send to a desk**
button there unlocks only when the case is complete.

The **AI settings** page explains each provider option, including a DashScope key with its Provider URL
and model. The sidebar shows the provider currently in use, and known provider errors (no balance,
rejected key, Otari region mismatch, rate limit, unreachable provider, unknown model, missing key) get
a plain explanation with a link back to AI settings.

## Conversational intake and manual control

The assistant uses the conversation first. It saves explicit facts before asking for them again. For
example, “my motorcycle was stolen” fills `physical_theft` and `motorcycle`, then asks at most two
related missing questions. It handles immediate danger first and groups the remaining intake into
short rounds. The full form is still available through **Fill all details at once** for speed,
correction or use without AI.

The **Next steps** page also has an optional Polsek/Polres map search. Civic Bridge reads no device
coordinates and sends no area to the AI or a demo desk. A city/district query leaves the page only
when the visitor submits it; “Use my location in Maps” leaves location handling to Google Maps. Map
results are approximate and must be verified through official Polri channels. The nearest office may
not be the correct jurisdiction.

## Run with local Qwen

Put an Alibaba Cloud Model Studio International key in the ignored root file `.env.local`:

```text
DASHSCOPE_API_KEY=your_key
```

Then run:

```shell
node scripts/serve-civic-bridge-qwen.mjs --port 8080
```

Open http://127.0.0.1:8080/. The server binds only to loopback, changes the manifest in memory and
maps the site's `alibaba/qwen3.8-flash` alias to DashScope's `qwen3.8-flash`. The API key stays in the
Node process and is never sent to the browser. The proxy accepts only that model, uses non-thinking
mode, caps each output at 1,536 tokens, limits request bodies to 1 MiB and rejects a browser
`Authorization` header. The committed manifest and Vercel deployment remain on Otari BYOK.

The three hosted receivers explicitly allow `http://127.0.0.1:8080`, so the local site can exercise
the complete demo flow. Another local port or `localhost` is a different origin and is refused.

To use the ordinary static development server instead:

```shell
node _reference/agentic-web/skills/agentify-website/scripts/serve_site.mjs sites/civic-bridge_agentified --port 8080 --open-as 127.0.0.1
```

To obtain the official tools under `_reference/`:

```shell
git clone --depth 1 https://github.com/cognizant-ai-labs/agentic-web.git _reference/agentic-web
```

On the hosted site, use **AI settings** to connect an AI provider. Use a key with a low spending limit
and remove the saved setup when testing is finished.

## The demo, step by step

1. Describe what happened. The assistant saves clear facts immediately and asks only short groups of
   missing questions; **Fill all details at once** opens the full manual form.
2. Review sourced **Next steps**. Physical-theft preparation is explicitly non-official and directs a
   real case to the nearest Polsek/Polres SPKT.
3. Ask what an eligible desk needs. The assistant calls that desk's own agent network only after the
   visitor accepts a consent card. The partner request carries no report or personal details.
4. The **Send to desks** menu and **Share with a desk** button stay locked until every required field
   is complete. Ineligible desk buttons stay disabled, and page code rejects a wrong destination even
   if a model calls it directly.
5. Review the approval card. It names the destination and shows every report field that will cross to
   that fictional desk. Nothing is sent until approval.
6. Switch to the matching demo admin role, update the status, then ask the assistant to read it back.

## Design rules

- Drafts live in tab memory. Demo desk inboxes live in each desk origin's browser storage. No report is
  stored on a server.
- `desks.js` is the destination allowlist and routing boundary. A model chooses a desk ID, never an
  address; page code recomputes eligibility before every share.
- Online-scam shares contain the existing seven-field scam payload. General-police shares contain the
  ten-field physical-theft payload shown on the approval card.
- Partner-agent requests never carry names, phone numbers, email addresses, case references, report
  fields, passwords, PINs, one-time codes or payment-card details.
- A timeout after sending is an unknown outcome and is never retried automatically. Stable submission
  IDs make a visitor-initiated retry idempotent at a desk.
- Procedures are data in `data.js` and each desk's `js/desk-data.js`, with source links and last-checked
  dates. Unconfirmed online-scam channels remain visibly marked as unconfirmed.

## How reports cross sites without a server

Civic Bridge embeds the selected desk's `receive.html` in a hidden frame and uses `postMessage`. The
desk accepts only exact origins in `js/config.js`, validates every untrusted field and stores the
cleaned report in its own browser storage. Admin pages are embedded under Civic Bridge so they see the
same partitioned storage as their receivers. This is a browser-only demonstration, not authentication
or a real agency integration.

## Sources for physical-theft guidance

The physical-theft path uses conservative preparation guidance and tells visitors to confirm local
requirements:

- [Indonesian National Police (Polri)](https://polri.go.id), including police Call Center 110.
- [Polri-hosted SPKT service document](https://pid.kepri.polri.go.id/wp-content/uploads/2017/10/ISO-LANTAS-INTEL-DAN-SPKT.pdf).
- [UK government guidance for reporting crime in Indonesia](https://www.gov.uk/guidance/indonesia-reporting-a-crime-or-police-misconduct).

The checklist for ownership records, identifying numbers, CCTV and witnesses is labeled non-official;
requirements vary by location and must be confirmed with the nearest Polsek/Polres SPKT.

## Check and test

```shell
node _reference/agentic-web/skills/agentify-website/scripts/build_network.mjs sites/civic-bridge_agentified/civic_bridge.hocon --manifest sites/civic-bridge_agentified/agent-manifest.json --check
node _reference/agentic-web/skills/agentify-website/scripts/build_network.mjs sites/general-police-desk-demo/general_police_desk.hocon --manifest sites/general-police-desk-demo/agent-manifest.json --check
node --test "sites/civic-bridge_agentified/tests/*.test.mjs"
node --test "sites/cybercrime-desk-demo/tests/*.test.mjs"
node --test "sites/bank-fraud-desk-demo/tests/*.test.mjs"
node --test "sites/general-police-desk-demo/tests/*.test.mjs"
```

The Civic Bridge suite sends scam and theft fixtures through the real receiver code of all three desk
sites. It checks eligibility, wrong-desk refusal, exact approval fields, exact payloads, idempotency and
status read-back.

## Hosting

Each site folder is a separate Vercel project and origin. Its `vercel.json` publishes CORS headers for
agent/discovery files and the sandbox-worker CSP, while leaving the receiver, admin and action bridge
frameable. `.vercelignore` excludes tests.

If an address changes, update:

1. `sites/civic-bridge_agentified/desks.js`.
2. Partner URLs and labels in `civic_bridge.hocon`.
3. Partner origins in `agent-manifest.json` while keeping closed peer mode.
4. Civic Bridge's exact origins in every `sites/*-desk-demo/js/config.js`.
5. Rebuild both affected networks, run `--check`, test, then deploy.

## Sources still to verify by hand

`iasc.ojk.go.id` was verified live (HTTP `200`) on `2027-01-01` and confirmed through OJK's official
`ojk.go.id` guidance, with a reminder to always check the address via `ojk.go.id` to avoid fake sites.

These online-scam channels remain marked unconfirmed or need periodic manual checks:

- Police cyber patrol: `patrolisiber.id` (returned HTTP `403` to an automated check on `2027-01-01`; verify in a regular browser).
- Whether LAPOR! still forwards online-fraud reports as described by the older guide.

## Linked site

Civic Bridge connects to one verified, independently operated Open Agentic Web partner listed in the
challenge directory, configured solely in `sites/civic-bridge_agentified/partners.js`:

| Partner | Network URL | Origin | Last `check_partner.mjs` | Bridge actions shared |
| --- | --- | --- | --- | --- |
| **Plainly** (independent site) | `https://sainath998.github.io/plainly-agent/plainly_document_helper` | `https://sainath998.github.io` | `2027-01-01` — `OK` | None (answers only from its instructions) |

- **Consent card:** Before any file is fetched from Plainly, the runtime displays a consent card naming
  `Plainly (independent site)`, its host (`sainath998.github.io`), and the first 140 characters of the
  request. Choosing **Always allow** skips the consent card for that host until the page is reloaded.
- **What a request contains:** Only a general question about terms in a bank letter, KYC notice or
  payment bill, kept under 140 characters. The assistant is instructed never to include personal
  details, the visitor's story, report draft fields, or an actual letter. Because **the runtime does
  not filter partner requests**, visitors should review the text on the consent card before allowing it.
  For an actual letter, Civic Bridge links to Plainly's own page (`https://sainath998.github.io/plainly-agent/`).
- **Where it runs and cost:** Plainly's network runs inside the visitor's browser on the visitor's AI
  key and costs more tokens than the consent card's estimate. A partner site may also call its own
  partners, each after its own consent card.
- **Partner left out:** **BacaJelas** (`https://bacajelas-agentic.web.app/bacajelas`) was checked on
  `2027-01-01` and left out of `partners.js` because `check_partner.mjs` reported:
  `ERROR: The manifest has actions but no actions.bridge. A caller then waits 10 seconds, asks its visitor to open a popup, and the network never runs.`

## Status

| Part | State |
| --- | --- |
| Civic Bridge forms, conversational intake, routing, assistant and three admin roles | Built. 44 tests pass |
| Indonesian-first UI with English toggle, live case summary, AI setup help and friendly provider errors | Built. Desk sites and the runtime's own panel stay English |
| Cybercrime and Bank Fraud demo desks | Built. 13 tests each |
| General Police demo desk | Built. 12 tests pass |
| Real partner link (`Plainly`) | Wired & `check_partner.mjs` passed (`2027-01-01`). Live call with `qwen3.8-flash` verified (`2027-01-01`): consent card showed 80-char general question, Plainly replied after Allow, reply named Plainly as independent; instruction tightened to explicitly include `pageUrl` |
| `BacaJelas` partner check | Left out (`2027-01-01`): missing `actions.bridge` |
| Local Qwen `qwen3.8-flash` | Live completion, streaming, tool calling and cross-origin Plainly call verified (`2027-01-01`) |
| Four Vercel sites | Live (Civic Bridge redeployed `2027-01-01`; demo desks live since `2026-12-10`) |
| Full hosted browser flow after latest routing/partner change | Verified (`2027-01-01`) through `GPD-20270101-001` share and embedded inbox arrival (`Received by demo desk: 1`); status dropdown inside the cross-origin admin iframe still needs one quick manual click check (sandbox redacts cross-origin iframes) |
| Video and challenge submission | Still to complete (deadline: 11 Jan 2027, 08:00 PST) |

## License

MIT. See `LICENSE`.
