# Civic Bridge

An open agentic website for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/).
It helps people in Indonesia who were scammed online: a plan for the first hour, a clear report, and
an assistant that can ask two demo desks what they need and share the report with them, after the
person approves exactly what is sent.

Civic Bridge is independent. It is not run by the police, a bank or the government. The two desks in
this repository, a mock police cyber unit and a mock bank fraud unit, are **fictional demonstrations**:
nothing here reaches a real agency or bank.

## What is in the repository

| Folder | What it is |
| --- | --- |
| `sites/civic-bridge_agentified` | The main site: sidebar, chat assistant, case pages, Send to desks, and the demo admin roles |
| `sites/cybercrime-desk-demo` | Mock police cyber unit: public page, agent network, receiver and admin inbox |
| `sites/bank-fraud-desk-demo` | Mock bank fraud unit: the same parts, with its own guidance and statuses |
| `sites/civic-bridge` | The plain site before it was agentified (kept as the skill's input) |
| `brand/` | The original logo |
| `_reference/` | A local copy of the official challenge repository. Not part of the project |

## Live

| Site | Address |
| --- | --- |
| Civic Bridge | https://civic-bridge-fawn.vercel.app/ |
| Cybercrime Desk (Demo) | https://civic-bridge-cybercrime-desk.vercel.app/ |
| Bank Fraud Desk (Demo) | https://civic-bridge-bank-fraud-desk.vercel.app/ |

Network URL for other sites: `https://civic-bridge-fawn.vercel.app/civic_bridge`

## Run it locally

The configuration now names the public addresses above, so a local Civic Bridge talks to the
hosted desks, and they accept reports only from the hosted Civic Bridge. To run all three on
this machine, put the local addresses back in the five places listed under "Hosting" below.

Three sites run side by side. They use three host names so that each keeps its own browser storage:

```shell
node _reference/agentic-web/skills/agentify-website/scripts/serve_site.mjs sites/civic-bridge_agentified --port 8080 --open-as 127.0.0.1
node _reference/agentic-web/skills/agentify-website/scripts/serve_site.mjs sites/cybercrime-desk-demo --port 8081 --open-as localhost
node _reference/agentic-web/skills/agentify-website/scripts/serve_site.mjs sites/bank-fraud-desk-demo --host ::1 --port 8083
```

Open http://127.0.0.1:8080/. To get the official tools into `_reference/`:

```shell
git clone --depth 1 https://github.com/cognizant-ai-labs/agentic-web.git _reference/agentic-web
```

In **AI settings**, add your own AI provider key (the assistant runs in your browser, on your key).
Use a key with a low spending limit, and delete the saved setup when you are done.

## The demo, step by step

1. Tell the assistant what happened, or fill in **Details**. The report builds itself.
2. Ask what a desk needs. The assistant asks the desk's own agent network, after you agree on the
   consent card. The question holds no personal details.
3. Ask to share the report with a desk, or press **Share** on **Send to desks**. A card shows every
   field that will be sent, to which desk, and what is not shared. Nothing is sent until you approve.
4. Switch role (**Police admin (demo)** or **Bank admin (demo)**) to see the desk's inbox, set a status
   and leave a note.
5. Ask the assistant for the status. It reads it back from the desk.

## Design rules

- The draft lives in browser memory. Nothing is stored on a server.
- A report leaves the page only when the person approves sharing it, to a desk named in
  `sites/civic-bridge_agentified/desks.js`, and only the seven report fields go. The assistant picks a
  desk by id from that list and can never name an address.
- Requests the assistant writes to a desk's agent never contain a name, phone number, email or case
  code. Reports travel by the approved share, not through the agent's text.
- A share that gets no answer is reported as "unknown outcome" and is never repeated automatically.
  Sharing the same draft again returns the same reference, so the desk keeps one copy.
- Procedures are data (`data.js`, and each desk's `js/desk-data.js`), each with its source and the date
  it was last checked.

## How a report crosses between sites without a server

Civic Bridge embeds a hidden frame of the desk's `receive.html` and talks to it with `postMessage`. The
desk accepts messages only from the origin in its `js/config.js`, checks every field, and keeps the
report in its own browser storage. The desk's admin page is embedded in Civic Bridge for the same
reason: browsers keep a frame's storage apart per embedding page, so an admin page opened in a separate
tab would show an empty inbox. This is why the admin roles live inside Civic Bridge.

The demo therefore works within one browser. That is enough to show the full flow, and it is stated
in the interface.

## Check and test

```shell
node _reference/agentic-web/skills/agentify-website/scripts/build_network.mjs sites/civic-bridge_agentified/civic_bridge.hocon --manifest sites/civic-bridge_agentified/agent-manifest.json --check
node --test "sites/civic-bridge_agentified/tests/*.test.mjs"
node --test "sites/cybercrime-desk-demo/tests/*.test.mjs"
node --test "sites/bank-fraud-desk-demo/tests/*.test.mjs"
```

The Civic Bridge tests run each share through the real receiver code of both desks, so a report that
passes them would pass there.

## Hosting

Each site folder is its own Vercel project, so each site has its own origin and browser storage.
Each folder has a `vercel.json` that sends the headers from "Static hosting" in the skill's
`bundle_and_hosting.md`, and a `.vercelignore` that leaves `tests/` out. To deploy one site:

```shell
cd sites/civic-bridge_agentified
vercel deploy --prod
```

The addresses live in these places. If a site moves, change them, then build and check again:

1. `sites/civic-bridge_agentified/desks.js`: the origin and URLs of both desks.
2. `sites/civic-bridge_agentified/civic_bridge.hocon`: the two desk URLs in `tools` and `link_labels`.
3. `sites/civic-bridge_agentified/agent-manifest.json`: both origins in `allowed_peers`.
4. `sites/*-desk-demo/js/config.js`: Civic Bridge's origin in `ALLOWED_CALLER_ORIGINS`.
5. The headers: public agent files with `Access-Control-Allow-Origin: *`, and no `X-Frame-Options`
   on the desks, so Civic Bridge can frame each desk's `receive.html` and `admin.html`.

## Sources still to verify by hand

These came from search results or secondary guides, and are marked "(confirm address)" in the interface:

- Indonesia Anti-Scam Centre (OJK): `iasc.ojk.go.id`
- Police cyber patrol: `patrolisiber.id`
- Whether LAPOR! still forwards online fraud reports as the guide says

## Status

| Part | State |
| --- | --- |
| Civic Bridge site, assistant, pages, themes | Built. 27 tests pass |
| Two demo desks (public page, agent, receiver, admin) | Built. 13 tests each |
| Share, status, and admin roles in a real browser | Checked end to end |
| Assistant with a live model key | **Not yet tried** |
| Hosting on Vercel | Live since 2026-12-10. `check_partner.mjs` passes on all three networks |
| Share and admin roles on the hosted sites, in a browser | **Not yet tried** |
| Video, submission | Planned |

## License

MIT. See `LICENSE`.
