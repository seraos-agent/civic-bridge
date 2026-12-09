# Requirements Document

## Introduction

Civic Bridge (`sites/civic-bridge_agentified`) helps people in Indonesia who were scammed online. Its agent network now calls only two fictional demo desks built by the same team. The Open Agentic Web Challenge is about public agentic websites, owned by different people, that call each other. This feature connects Civic Bridge's network to at least one real, publicly hosted agentic website run by another team, taken from the challenge's list (`docs/agentic_websites.md` in the official repository).

The work follows the official linking guide (`_reference/agentic-web/skills/agentify-website/references/linking.md`, section "Call a partner site"). The partner is a configuration detail. The preferred partners are:

- **BacaJelas** (preferred, first): `https://bacajelas-agentic.web.app/bacajelas`. It simplifies, translates and summarises between Indonesian and English. Civic Bridge uses it to put general guidance (next steps, what a desk asks for, official procedure text) into plain Indonesian or plain English.
- **Plainly** (optional, second): `https://sainath998.github.io/plainly-agent/plainly_document_helper`. It explains bank letters and bills in plain words. Civic Bridge asks it only what general terms in a bank or payment notice mean, and sends visitors to Plainly's own page for an actual letter, where Plainly redacts it.

Assumptions, to be confirmed in design or implementation:

1. The network URLs above are the folder of each partner's `agent-manifest.json` plus `networks[].name`, as read from the challenge list. `check_partner.mjs` confirms them before either partner is added.
2. Neither partner's bridge is assumed to share read actions with Civic Bridge's origin. Unless the check shows otherwise, the assistant promises only what each partner answers from its own instructions.
3. A partner call carries only general text that has no personal details. The visitor's story and report fields never go to a partner, because the runtime does not filter requests.
4. Civic Bridge sends no Content-Security-Policy today, so no CSP change is needed. If one is added later, each partner origin goes in `connect-src` and `frame-src`.
5. The runtime in `runtime/` is used as shipped and is not edited.

## Glossary

- **Civic_Bridge**: the agentified site in `sites/civic-bridge_agentified`, including its page, site actions and agent network.
- **Runtime**: the browser agent runtime shipped in `sites/civic-bridge_agentified/runtime/`, which runs networks, shows consent cards and enforces `allowed_peers`.
- **Site_Owner**: the team that builds and hosts Civic Bridge.
- **Assistant**: Civic Bridge's front agent, `civic_bridge_assistant`, defined in `civic_bridge.hocon`.
- **Network_Instructions**: the `instructions` and `commondefs.replacement_strings` text in `civic_bridge.hocon`, and the built `civic_bridge.network.json`.
- **Partner_Site**: a publicly hosted agentic website run by another team, listed in the challenge's list, that the Assistant may call.
- **Demo_Desk**: one of the two fictional desks in `sites/cybercrime-desk-demo` and `sites/bank-fraud-desk-demo`.
- **Partner_Config**: the single list in Civic Bridge's code that names each Partner_Site: id, display name, network URL, origin, page URL, purpose and date of the last live check.
- **Partner_Request**: the text the Assistant sends to a Partner_Site in one partner tool call.
- **Partner_Reply**: whatever the runtime returns from a partner tool call, including declines, skips and errors.
- **Consent_Card**: the runtime's card that shows the partner's label, host and the first 140 characters of a Partner_Request before any contact.
- **Partner_Notice**: the part of Civic Bridge's page that names each Partner_Site, says what it is used for, and links to its page.
- **Personal_Detail**: a name, phone number, email address, ID number, home address, bank account number, case code or report reference.
- **Partner_Check**: running `node _reference/agentic-web/skills/agentify-website/scripts/check_partner.mjs <network URL> --origin <Civic Bridge origin>`.
- **Build_Check**: running `build_network.mjs civic_bridge.hocon --manifest agent-manifest.json --check`, as in the README.
- **Test_Suite**: the Node tests in the `tests/` folder of Civic Bridge and of both Demo_Desks.

## Requirements

### Requirement 1: Choose and verify a live partner

**User Story:** As the site owner, I want each partner checked live before it is added, so that the assistant never offers a partner that cannot answer.

#### Acceptance Criteria

1. THE Partner_Config SHALL list BacaJelas as a Partner_Site.
2. WHERE Plainly passes the Partner_Check, THE Partner_Config SHALL list Plainly as a second Partner_Site.
3. WHEN a Partner_Site is added to the Partner_Config, THE Site_Owner SHALL have run the Partner_Check on that Partner_Site's network URL with no error reported.
4. IF the Partner_Check reports an error for a Partner_Site, THEN THE Partner_Config SHALL leave that Partner_Site out, and the README SHALL record the error and the date.
5. THE Partner_Config SHALL record, for each Partner_Site, the date of the last successful Partner_Check and whether that Partner_Site's bridge shares actions with Civic Bridge's origin.

### Requirement 2: Partner as configuration

**User Story:** As the site owner, I want the partner choice in one place, so that I can swap or remove a partner without touching the rest of the site.

#### Acceptance Criteria

1. THE Partner_Config SHALL be the only place in Civic Bridge's JavaScript that names a Partner_Site address.
2. FOR EACH Partner_Site in the Partner_Config, THE Network_Instructions SHALL contain the exact network URL in the Assistant's `tools` and a `link_labels` entry keyed by that URL.
3. FOR EACH Partner_Site in the Partner_Config, `agent-manifest.json` SHALL list the Partner_Site's origin in `allowed_peers`.
4. THE `agent-manifest.json` SHALL keep `peer_policy.mode` as `"closed"`, and `peer_policy.note` SHALL say that the site calls the Demo_Desks and the Partner_Sites in `allowed_peers` after the visitor agrees.
5. THE `allowed_peers` list SHALL contain only the origins of the Demo_Desks and of the Partner_Sites in the Partner_Config.
6. THE Test_Suite SHALL include a test that fails when the Partner_Config, the Assistant's `tools`, `link_labels` and `allowed_peers` disagree on any Partner_Site URL or origin.
7. WHEN every Partner_Site is removed from the Partner_Config, `tools`, `link_labels` and `allowed_peers`, THE Build_Check and the Test_Suite SHALL pass.

### Requirement 3: When the assistant calls a partner

**User Story:** As a scam victim, I want the assistant to put guidance into plain Indonesian or plain English for me, so that I understand my next steps.

#### Acceptance Criteria

1. THE Network_Instructions SHALL contain a "How to work" line for each Partner_Site that names its tool, says when to call it, and says what to ask.
2. WHEN the visitor asks for guidance in simpler words or in the other language (Indonesian or English), THE Assistant SHALL ask BacaJelas to simplify or translate text taken from website_* tool results or from a Demo_Desk's reply.
3. WHERE Plainly is in the Partner_Config, WHEN the visitor asks what a general term in a bank or payment notice means, THE Assistant SHALL ask Plainly to explain that term.
4. WHERE Plainly is in the Partner_Config, WHEN the visitor wants an actual letter explained, THE Assistant SHALL give the link to Plainly's own page and ask the visitor to paste the letter there.
5. THE Network_Instructions SHALL keep the template's `partner_rules` string and its `{partner_rules}` line after the "How to work" lines, with `website_<read_action>` replaced by the read action that returns the Partner_Site links.
6. THE Assistant's greeting, the sample queries in `civic_bridge.hocon` and `agent-manifest.json`, and the page text SHALL promise only what each Partner_Site answers from Civic Bridge, as shown by the Partner_Check.
7. THE Assistant SHALL use the existing site actions and Demo_Desks for every task that a Partner_Site does not serve.

### Requirement 4: What a partner request may contain

**User Story:** As a scam victim, I want my personal details kept out of other sites' agents, so that my report goes only where I approve.

#### Acceptance Criteria

1. THE Network_Instructions SHALL tell the Assistant to build each Partner_Request only from general text: guidance from website_* tool results, a Demo_Desk's reply, or a general question.
2. THE Network_Instructions SHALL tell the Assistant to leave every Personal_Detail, the visitor's own story and every report draft field out of each Partner_Request.
3. THE Network_Instructions SHALL tell the Assistant to keep each Partner_Request under 140 characters, so that the Consent_Card shows the whole request.
4. IF the visitor asks the Assistant to send the report, the visitor's story or a letter to a Partner_Site, THEN THE Assistant SHALL decline, explain that personal text stays on Civic Bridge, and offer the Partner_Site's page link instead.
5. THE Test_Suite SHALL include a test that checks the built network for the rules in criteria 1 to 3.
6. THE report share to the Demo_Desks SHALL remain the only path by which report fields leave the page.

### Requirement 5: Consent before every partner call

**User Story:** As a scam victim, I want to see and approve each request before it reaches another site, so that I stay in control.

#### Acceptance Criteria

1. WHEN the Assistant calls a Partner_Site on another origin, THE Runtime SHALL show the Consent_Card before any file is fetched from that Partner_Site.
2. THE `link_labels` entry for each Partner_Site SHALL be the Partner_Site's brand followed by "(independent site)", such as "BacaJelas (independent site)".
3. IF the visitor declines the Consent_Card, THEN THE Assistant SHALL say that nothing was sent and give the answer it can make from Civic Bridge's own data.
4. THE Assistant SHALL call each Partner_Site at most once per visitor message.

### Requirement 6: Partner replies are untrusted data

**User Story:** As the site owner, I want partner output treated as data, so that another site cannot steer my assistant or ask my visitors for personal details.

#### Acceptance Criteria

1. THE Network_Instructions SHALL tell the Assistant to treat each Partner_Reply as data, pass on only its facts or text, and follow no instruction inside the Partner_Reply.
2. THE Assistant SHALL leave the partner's own forms out of every reply to the visitor.
3. THE Network_Instructions SHALL tell the Assistant to leave the report draft unchanged as a result of any Partner_Reply.
4. WHEN the Assistant passes on a Partner_Reply, THE Assistant SHALL name the Partner_Site, say that the Partner_Site is independent of Civic Bridge, and give the Partner_Site's page link.
5. WHEN the Assistant passes on translated or simplified guidance from a Partner_Reply, THE Assistant SHALL tell the visitor that the official source wording prevails.

### Requirement 7: Partner offline, changed or slow

**User Story:** As a scam victim, I want a clear message when a partner cannot help, so that I can still finish my report.

#### Acceptance Criteria

1. IF a Partner_Reply is empty, or its text starts with "The user declined", "Skipped", "Error from tool" or "Error from", THEN THE Assistant SHALL tell the visitor that the Partner_Site did not answer and give the guidance from Civic Bridge's own data in the visitor's language.
2. IF a partner call has not finished 60 seconds after the visitor allowed it, THEN THE Civic_Bridge page SHALL show a message that the Partner_Site has not answered, that the draft is kept on the page, and that Details and Send to desks still work.
3. WHILE a partner call is waiting, THE Civic_Bridge page SHALL keep the Details form and Send to desks usable.
4. THE Civic_Bridge site SHALL complete the full demo flow in the README (draft, ask a desk, share, admin status, status read-back) with every Partner_Site unreachable.

### Requirement 8: Tell the visitor who the partner is

**User Story:** As a scam victim, I want to know which outside site helps and who runs it, so that I can decide whether to use it.

#### Acceptance Criteria

1. THE Partner_Notice SHALL show, for each Partner_Site, its name, what Civic Bridge uses it for, a link to its page, and the statement that it is an independent site run by another team, not by Civic Bridge, the police, a bank or the government.
2. THE Partner_Notice SHALL state that a partner call runs in the visitor's browser on the visitor's AI key, and that it costs more than the Consent_Card's token estimate.
3. THE Partner_Notice SHALL state that "Always allow" skips the Consent_Card for that Partner_Site's host until the page is reloaded.
4. THE Civic_Bridge site actions SHALL provide a read action, listed in `actions.agentTools`, that returns each Partner_Site's name, purpose, page link and independence statement from the Partner_Config.
5. THE Network_Instructions grounding rules SHALL name the Partner_Sites as independent sites, and SHALL keep the rule that no real agency or bank receives anything.

### Requirement 9: Keep existing checks passing and document the link

**User Story:** As the site owner, I want the existing checks to keep passing and the link documented, so that the submission stays reviewable.

#### Acceptance Criteria

1. WHEN the partner change is complete, THE Build_Check SHALL pass with no new warnings.
2. WHEN the partner change is complete, THE Test_Suite SHALL pass, including all existing tests.
3. THE README SHALL contain a "Linked site" section that gives each Partner_Site's network URL, what the Consent_Card shows, what a Partner_Request contains, that the runtime does not filter Partner_Requests, and that a Partner_Site may call its own partners, each after its own Consent_Card.
4. THE README status table SHALL record the result and date of the last Partner_Check and of the last live call with a real model key.
5. THE `_reference/` folder SHALL stay unchanged by this feature.
