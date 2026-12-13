# Meta Muse parity audit

**Date:** 2026-11-09, public pages re-checked 2026-11-15.
**Muse sources:** [muse.ai](https://muse.ai/), [ai.meta.com/muse](https://ai.meta.com/muse), and Meta's launch post, [Introducing Muse](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/) (2026-09-08). The re-check also read Muse's [security page](https://muse.ai/security-and-privacy), [blog](https://muse.ai/blog) and the [Personal Agent Protocol](https://personalagentprotocol.org/) spec.

This is an inventory of what OpenDuets already does, not a claim of feature
parity with Meta's product. Muse is a hosted service on Meta's own
infrastructure; OpenDuets is local-first and bring-your-own-agent. Where the
two agree on a capability they usually implement it in different places, with
different trust boundaries.

## Verdict

OpenDuets already implements every capability Muse advertises **except two**:
a one-time-use card at checkout (the scaffold is in the tree, off by default,
with the issuer questions open — see Gap 1), and support for the Personal
Agent Protocol
("Poppy"), which Muse announced after the first audit (below). The rest is
either covered, narrower than Meta's version (voice calls off macOS transcribe
on the server with the person's own key), or a commercial program an
open-source app cannot reproduce.

A second gap found in the 2026-11-15 re-check, in code we own rather than in a
partner agreement:

- **Poppy, the Personal Agent Protocol.** Muse's agent can discover a
  participating business through its `poppy.json`, sign the person in on the
  business's own page, and get work done through that business's APIs, web
  pages or its own agent, in one session. The protocol is an open standard
  ([personalagentprotocol.org](https://personalagentprotocol.org/), Apache-2.0,
  spec on GitHub), so an open-source agent can implement the client side
  without any commercial agreement. OpenDuets agents already use custom MCP
  servers and browse websites, but there is no Poppy discovery, sign-in,
  signed session or company-agent conversation support. The parts that fit
  this codebase first: discovery plus the agent presenting it as a tool
  source (OpenAPI/MCP), and the OAuth sign-in redirect through the existing
  connector flow; browser cookie hand-off and company-agent conversations are
  the larger pieces.

Two smaller gaps are closed: hosted webhook delivery (2026-11-15) and a
per-bot view of what the agent is working on — the Activity panel shows the
task list the bot last wrote, above its history.

## Capability map

| Muse says | OpenDuets implementation | Status | Evidence |
| --- | --- | --- | --- |
| A dedicated, persistent cloud computer with a full browser and terminal | Cloud computer (Boat), Local VM, and native Chromium routing, each leased per bot and per thread | Covered, different provider | `server/cloud-home.ts`, `docs/cloud-pro.md`, `docs/verification/group-local-vm.md` |
| Chat in the app on mobile and Mac, on the web, and in WhatsApp | Electron desktop, web UI, iOS companion, phone web app; a native WhatsApp Business Cloud channel for text | Partial: a personal WhatsApp account is not linked (`docs/nod-parity.md` Gap 1), and HighLevel v1 sends no messages (`docs/highlevel.md`) | `docs/whatsapp.md`, `server/whatsapp/`, `docs/ios-companion.md` |
| Voice mode | Speech synthesis, call flow, and on-device dictation on macOS, Windows and Linux | Covered; Windows and Linux ship the whisper.cpp engine and model, so no key is needed | `docs/voice-mode.md`, `src/lib/cross-speech.ts`, `README.md` (Status) |
| Review and approve actions before they happen, including purchases | Permission broker plus the outbound hold; `PAY`, `CHARGE`, `PURCHASE`, `BUY`, `CHECKOUT`, `CAPTURE` and `AUTHORIZE` are risk-classified, with an optional per-bot daily allowance | Covered | `server/outbound-hold.ts`, `shared/outbound.ts`, `docs/approval-levels.md` |
| A complete audit trail of what the agent did and what it is planning | Decision log for every approval and refusal, a per-bot Activity feed that also shows the newest task list the bot wrote, an admin activity log, a plan board, and in-turn task chips | Covered | `server/decision-log.ts`, `server/activity.ts`, `src/components/ActivityPanel.tsx`, `src/components/ActivitySection.tsx`, `server/planner.ts` |
| Logins kept in a credential store the agent cannot read | Sealed logins vault: encrypted under its own 0600 key, write-only from the UI, per-bot grants, values masked across the transcript boundary | Covered | `server/login-store.ts`, `apps/docs/content/docs/security/permissions-and-secrets.mdx` |
| 1Password integration | 1Password for Agents connection, vault grants, and sign-in fill | Covered | `server/onepassword.ts`, `server/login-store.ts` |
| A one-time card number generated at checkout | One-time cards saved by the person, released once per approved fill, behind the off-by-default `features.oneTimeCards` flag | **Scaffold, off by default**; a per-checkout generated number needs an issuing provider | `server/payment-methods.ts`, `server/payment-fill.ts`, `server/payment-release.ts`, `docs/verification/one-time-cards.md` |
| Link purchase protections, no-fee returns, return guarantee | Not available | Not replicable: a commercial program | launch post |
| Shop Pay and PayPal wallets for agents | Not available | Missing, announced by Meta | launch post |
| Give it a goal; it builds a plan, tracks progress, and keeps working | Goal runs on the durable task runtime, routines, and the plan board | Covered | `server/group-goal-run.ts`, `server/routines.ts`, `docs/routine-schedules.md` |
| Keeps working after you close the app | Routines and webhooks execute on a Cloud computer; webhook deliveries queue on the connected-apps service while a desktop is closed | Covered on Cloud; webhooks covered with the included connected apps | `docs/proactive-routines.md`, `docs/muse-parity.md` (closed: hosted webhook delivery) |
| Learns from conversations, reflects, and comes back with ideas | Memory capture and recall, nightly tidy-up, learned facts in About me, and the daily brief | Covered | `docs/memory.md`, `docs/proactive-routines.md` |
| Connects to your apps and builds its own tools | Composio connected apps, custom MCP servers, skills, and chat pages | Covered | `server/composio.ts`, `docs/custom-mcp-servers.md` |
| Works with businesses through Poppy, the Personal Agent Protocol (announced 2026-11-13) | Discovery plus the Session key layer in the tree (unwired); agents use MCP servers and browse sites, but there is no Poppy sign-in, session use or company-agent support yet | **First slice** | `server/poppy-discovery.ts`, `server/poppy-session.ts`, [muse.ai/blog/poppy-personal-agent-protocol](https://muse.ai/blog/poppy-personal-agent-protocol), [personalagentprotocol.org](https://personalagentprotocol.org/) |
| Always available, hosted | Runs on the person's machine, a VPS, a Cloud, or a team Cloud | Different shape, not a gap | `docs/self-hosting.md`, `docs/team-cloud.md` |

"Covered" means the behaviour exists and is exercised by the project's own
tests and verification recipes. It does not mean the two products behave
identically: for example, OpenDuets' browser runs where the person runs it,
while Muse's runs in Meta's VM.

## Gap 1: one-time card at checkout

The scaffold now exists behind a flag; the issuer questions below are still
open, so it ships off. What is in the tree:

- **Sealed store.** `server/payment-methods.ts` — a card store sealed like
  the saved logins (its own 0600 key, AES-256-GCM), a write-only create path
  with Luhn validation, list responses that carry only a label, brand, last
  four digits and expiry, per-bot grants, and secret scrubbing on every
  transcript and log path. Card numbers never enter a prompt, a tool result,
  a card or the decision log.
- **Release and fill.** `fill_payment` (`server/payment-fill.ts`): the bot
  names the checkout page's fields; the values are typed as real input over
  the same boundary that fills saved logins, inside the browser's
  `withSecretInput`, and page scripts are refused on that page for a minute
  after. One card, one release (`release`): the card is marked used before a
  value is handed over, and a second release is refused — a failed fill still
  consumes the card, and deleting and re-adding it arms a retry.
- **Approval.** A "Use your one-time card?" card (`server/payment-release.ts`)
  reuses the shared outbound request service: label, last four, expiry,
  merchant and amount on the card and in the decision log
  (`source: "payment-release"`), never the number.
- **Flag and rollback.** `features.oneTimeCards` in config.json, off unless
  true and set by hand (no Settings toggle, like `sharedComputers`); the
  routes, the tool and the review exist only while the flag is on, and
  deleting the sealed file plus its key returns the install to today's
  behaviour.

Honest limits: no Settings UI yet (a person adds a card through the masked
API), no per-bot switch beyond the store's grants, and no issuing provider —
the card is a real number the person typed, not a virtual card generated per
merchant. The original design notes follow.

This is the only advertised capability with no implementation at all. It is
also the one that cannot be closed by writing code alone.

A design that fits the existing boundaries:

- **Vault.** A card store sealed like `LoginStore` — its own 0600 key, a
  write-only create path, list responses that carry only a label, last four
  digits and expiry, per-bot grants, and secret scrubbing on every transcript
  and log path. Card numbers never enter a prompt, a tool result or a card.
- **Release.** One card, one release: the checkout form is filled by the
  harness (the same boundary that fills saved logins), the card is marked used
  before the value is handed over, and a second release is refused.
- **Approval.** The existing outbound hold already recognises checkout and
  payment verbs; the release review adds the merchant and amount, which are
  what a person actually needs to see. A daily allowance is not consent for an
  arbitrary merchant.
- **Audit.** A `decision-log` row for the request, the approval and the
  release — never the card number.
- **Provider interface.** Issuing is a provider contract so a person can use
  their own bank's virtual cards, and so a future issuer integration does not
  change the vault or the approval path.

Acceptance to write before the code: a card added in Settings is not readable
back through any route; a bot cannot reach it without an approved release; the
second release fails; the number is absent from the transcript, the session
log and the decision log; a denied, timed-out or stale approval dispatches
nothing.

Rollback: the store and its routes ship behind a config flag, and deleting the
file plus its key returns the install to today's behaviour.

Known open risks, to settle before implementation:

- **PCI and issuer terms.** Storing a card number, even sealed, is a
  materially different risk from storing a password. Whether the app may hold
  card data at all depends on the issuer and jurisdiction.
- **Liability.** A wrong or fraudulent purchase is a money movement, not a
  bad tool call. Muse pairs its card with a commercial protection program;
  OpenDuets cannot promise that.
- **Provider availability.** A Gravity Index search for an agent card-issuing
  API on 2026-11-09 returned no catalog candidate, so this is a commercial
  decision (for example Stripe Issuing or Link) rather than a library choice.

## Closed: the agent's current plan in one place

Muse shows what the agent is planning. `readBotPlan` in `server/activity.ts`
now returns the newest task list a bot wrote, across the threads the viewer can
already see, and `/api/bots/:id/activity` carries it to the Activity panel as
`plan`. A list whose items are all finished or cancelled is history, so the
section disappears when the work is done rather than showing a stale plan.

The extractor reads a `todos` array of `{ content, status }` from tool inputs,
which covers the task-list tools the supported engines expose; an engine that
plans some other way shows nothing here rather than a guessed plan.

## Closed: hosted webhook delivery (2026-11-15)

A webhook automation's address can now be the connected-apps service instead
of the local receiver: an outside app posts to the service's
`/v1/relay/hooks/<endpointId>/<secret>`, the delivery waits in the service's
queue, and the server polls it into the same `WebhookManager.receive` the
local receiver calls, so admission, dedupe and attempts never gain a second
path. The local receiver remains the address for a self-host with its own
Composio key, or when an install advertises a real public base.

Honest limits:

- **Included connected apps only.** Like app events, the relay exists on the
  hosted connected-apps service; a self-host with its own Composio key keeps
  the local receiver and must stay reachable.
- **Prompt pickup for Slack.** Slack's signature carries a timestamp the
  receiver treats as stale after 300 s, so a slack-format delivery must be
  collected within about 5 minutes or it is rejected as a replay. Generic
  deliveries wait the full 7-day retention.
- **Queue limits, not storage.** Deliveries share the app-event queue limits
  (1,000 events or 20 MB waiting per installation) and a 256 KB body bound;
  an over-limit delivery is refused to the sender, not truncated.

Evidence: `server/webhook-relay.ts` (the poller and reconciliation),
`cloudflare/composio-broker/src/relay.ts` (the queue) with tests in
`server/webhook-relay.test.ts` and the full-flow fixture in
`server/webhook-relay.e2e.test.ts`; the recipe is
[`docs/verification/webhook-relay.md`](verification/webhook-relay.md).

## Closed: a capture inbox for the person's own ideas (2026-11-27)

Muse's agent reflects and comes back with ideas; the person also needs a place
to put their own before they are work. The Ideas surface is that inbox:
`shared/ideas.ts`, `server/ideas.ts`, `server/routes/ideas.ts`,
`src/lib/ideas.ts` and `src/components/IdeasPage.tsx`, reached from the sidebar.
An idea is a title and an optional note, owned by one person and persisted
atomically in `ideas.json` (mode 0600). "Add to Planner" creates exactly one
planner task through the existing `PlannerStore` and records its id; a second
call returns the same task, and deleting the idea leaves the task alone. There
is no second task list, scheduler or approval path.

The rest of the checklist audit, including the two remaining thin surfaces (a
first-class Feed screen and a durable goals list), is in
[`muse-parity-gap-report.md`](muse-parity-gap-report.md).

## Poppy, first slice: discovery and the Session key layer (2026-11-15)

The Personal Agent Protocol is an open standard, so OpenDuets implements the
client side without any commercial agreement. The first two pieces are in the
tree, offline-testable and not yet wired into the app:

- **Discovery.** `server/poppy-discovery.ts` fetches and validates a
  Company's `poppy.json` the way spec section 3 forces: HTTPS only, redirects
  followed but the final URL must be exactly `/.well-known/poppy.json` with no
  query, `organization.domain` must be the host that served the document, at
  least one of `agent`/`apis`/`web`, and every URL the protocol exchanges must
  be HTTPS. Version selection follows 3.4 (newest compatible, a versioned
  document fetched from the same host without redirects). Issuer resolution
  follows 3.2: the domain's protected resource metadata (RFC 9728) decides
  whether a Company has an issuer at all — a 404 or an empty
  `authorization_servers` list is the only valid "no issuer" — then the
  issuer's own metadata (RFC 8414) must name the same issuer and vouch for the
  Company's domain in `protected_resources`, and must accept refresh tokens.
  No module connects to a loopback, private or link-local host for a URL a
  Company gave, unless a fixture asks to on purpose.
- **The Session key layer.** `server/poppy-session.ts` is the sealed key
  store (0600 key and AES-256-GCM file of its own, like the saved logins) that
  holds the agent's identity key and one delegated key per (Company, User ID).
  Delegation JWTs are signed with the identity key, expire within the spec's
  24-hour bound, vouch for a delegated key in `cnf.jwk`, and name no User,
  Agent or Company. Session JWTs are signed fresh per request, ES256, with
  `typ: poppy-session+jwt`, the delegated key's RFC 7638 thumbprint as `kid`,
  the delegation in `poppy_dlg`, and claims bound to the request: `htm`,
  `htu` without query or fragment, `iat`, a fresh `jti`, and `ath` (the access
  token's SHA-256) when a request is signed in. Signing mutates the key store
  one at a time even when two requests are signed at once.

Honest limits, next slices in order:

- **Nothing is wired in.** There is no config flag, no bot tool, no UI: a
  Company cannot be added, and no request is sent with a Session header yet.
- **OAuth sign-in needs a decision first.** `client_id` MUST be an HTTPS URL
  that serves a client metadata document with a `jwks_uri` on the same domain
  (spec 4.1). A desktop app has no domain, so Direct and Device Sign-In need
  a hosted agent identity — plausibly on the connected-apps broker, or a
  community host — before the sign-in flow can be built. The identity key
  this layer keeps is the local half of that answer; the hosted
  `client_id`/`jwks_uri` is the open design question.
- **Still missing after sign-in:** tool surfaces for the `apis` entries
  (OpenAPI and MCP), browser join at `browser_session_endpoint`
  (`poppy:browser-sign-in`), the conversation protocol, and tasks/feedback.
- The key store holds private keys, so like the logins store it never backs
  up, exports or logs its contents, and deleting the two files
  (`poppy-keys.json.enc` and `poppy-keys-key`) forgets every Poppy key.

Evidence: `server/poppy-discovery.test.ts` and `server/poppy-session.test.ts`
(fake fetch and jose verification; the recipe is
[`docs/verification/poppy.md`](verification/poppy.md)).

## Recommended order

1. **The card vault behind a provider interface.** The scaffold is shipped
   off by default (`features.oneTimeCards`); what remains is the PCI and
   issuer answer, a Settings UI, and an issuing provider so the stored number
   can be a virtual one.
2. **Poppy client support.** The discovery and Session key layers are in the
   tree (above). Next: wire them behind a flag with OpenAPI/MCP tool surfaces,
   then OAuth sign-in — which needs the hosted agent identity decided
   (`client_id` must be an HTTPS URL with a `jwks_uri`; a broker-hosted
   identity is the leading option). The standard is open and Apache-2.0, so no
   partner agreement is needed.

## Deliberately not doing

- Rebuilding Meta's VM, model, or hosted control plane.
- Claiming purchase protection, returns, or Link, which are Meta's commercial
  agreements.
- Adding a second approval path, a second scheduler, or a parallel memory
  store; the roadmap in [`agent-capabilities-roadmap.md`](agent-capabilities-roadmap.md)
  explains why.

## Verification and limits

The plan view is covered by `server/activity.test.ts` (newest list, finished
lists, non-plan calls, multiple threads) and `src/components/live-panels.test.ts`
(rendering above the history). The Ideas surface is covered by
`server/ideas.test.ts`, `server/routes/ideas.test.ts` and
`src/components/IdeasPage.test.ts`; the checklist audit and its remaining gaps
are in [`muse-parity-gap-report.md`](muse-parity-gap-report.md). The hosted
webhook delivery is covered by
`server/webhook-relay.test.ts` and the fixture run in
[`docs/verification/webhook-relay.md`](verification/webhook-relay.md). The
audit's other claims are checked by the paths resolving in the repository at
this commit. Muse's capabilities are taken from its public pages on
2026-11-09 and re-checked on 2026-11-15, and can change; the re-check added
Poppy (2026-11-13). Meta has announced Shop Pay, PayPal and 1Password
support, and only the 1Password capability exists here. No live qualification
against Muse or a card issuer was performed.
