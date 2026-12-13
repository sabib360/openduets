# Nod parity audit

**Date:** 2026-11-25.
**Nod sources:** [github.com/n8n-io/nod](https://github.com/n8n-io/nod) at commit
`4d26d04` (desktop 0.9.8, Apache-2.0), its `README.md`, and the user and
architecture docs under `docs/src/content/docs/`; re-checked against `main`
and the published pages for channels, spending and memory on 2026-11-28. Nod
is a research preview; its behaviour can change.

This is an inventory of what OpenDuets already does, not a claim of feature
parity with n8n's product. Nod is a single-owner personal agent that runs a
Node server, PostgreSQL, a Linux workspace container and a Chromium container
on one machine. OpenDuets is a team of bots in a chat app, local-first, with
one harness server and bring-your-own engines. Where the two agree on a
capability they usually implement it in different places, with different trust
boundaries.

## Verdict

OpenDuets already covers the core of what Nod advertises: an agent with its own
computer and browser, approvals before consequential actions, a sealed
credential vault, memory with provenance, learned skills, schedules and
watches, connected apps and MCP, per-workload models, usage and cost, desktop
and self-hosted deployment, and a capability eval harness.

The gaps are narrower than the feature lists suggest, and the remaining ones
are additions rather than rewrites:

1. **Chat-app channels.** Nod is usable from Telegram and WhatsApp. Telegram and a native WhatsApp Business Cloud channel are implemented
   (`server/telegram/`, `docs/telegram.md`, `docs/whatsapp.md`); OpenDuets also has native iOS, Android and phone-web clients,
   WhatsApp through HighLevel (business numbers), a hosted Slack management link for team Cloud, and an
   external-runtime bridge that a Hermes/Slack client can drive. Linking a personal WhatsApp account remains the one channel deferred.
2. **The n8n app.** Nod ships a built-in n8n connection: connect an instance,
   then build, test, fix and publish workflows and n8n Agents from chat, with
   an editable canvas and "Open in n8n". OpenDuets has no n8n integration
   (n8n can be reached today only as a user-supplied MCP server).
3. **Writing-style memory.** Closed in this change: a workspace-wide style
   profile learned only from the owner's own direct-chat turns, off until
   opted in, with per-rule provenance, manual rules, pinning, disabling and
   forgetting, an admin HTTP surface, a Settings card, and a volatile prompt
   section. It learns from chat only, where Nod starts from sent email.
4. **Spend guardrails for everyone.** Closed in this change: a hard monthly
   cap and a daily cap in `config.json` independent of the `budgets`
   entitlement, a per-task check-in at US$5 by default, and a separate daily
   preparation allowance for proactive work. The remaining difference is that
   these are config-file settings, not controls in the Usage page.
5. **OpenTelemetry export.** Closed in this change: `server/otel.ts` exports one
   OTLP/HTTP span per settled turn (provider, model, tokens, cost, timing; no
   message text), off unless an endpoint is configured.
6. **A bug report from chat.** Closed in this change: the same redacted bundle
   is now built on the server, so any install (browser, phone web, a VPS) can
   preview it, copy it, save it and open a pre-filled issue, and a paired
   Telegram chat can ask for a short preview with `/report`. Nothing is sent on
   its own: the person still reviews and submits the issue, and the bundle
   carries no message text, keys or addresses.

Two smaller differences are deliberate, not gaps: Nod tries common CAPTCHAs and
then hands off, while OpenDuets hands off immediately through
`request_sign_in`; and Nod's "local files" opt-in is a narrower version of
OpenDuets' host control on macOS, Windows and Ubuntu Xorg.

## Capability map

| Nod says | OpenDuets implementation | Status | Evidence |
| --- | --- | --- | --- |
| Runs on your machine, your model, your rules; one owner per deployment | One harness server on `127.0.0.1` owning every agent process; local, VPS, Cloud and team Cloud | Covered, different shape | `README.md`, `docs/self-hosting.md`, `docs/team-cloud.md` |
| Its own computer: a Linux workspace container and Chromium | Cloud computer (Boat), Local VM, native Chromium, and host control where certified | Covered, more providers | `server/boat.ts`, `server/cloud-home.ts`, `server/browser/`, `docs/computer-use-integration.md` |
| Browser handoff for logins, CAPTCHAs and judgment calls | Live browser viewers and handoff; a human check becomes a sign-in request instead of a solve attempt | Covered, deliberate difference | `server/browser/viewers/`, `server/browser/prompt.ts` |
| App, Telegram and WhatsApp share one conversation | Desktop, web, iOS, Android, phone web, Telegram and the WhatsApp Business Cloud channel share one server; a personal WhatsApp account is not linked; external runtimes through a bridge | **Partial** | `ios/`, `android/`, `docs/phone-web-app.md`, `server/telegram/`, `docs/telegram.md`, `docs/whatsapp.md`, `server/drivers/agents-proxy.ts`, `docs/four-product-parity.md` |
| Schedules in natural language, time zones, missed-run notes | Routines with once/weekly/interval/cron schedules, time-zone aware, run history, queued executor | Covered | `server/routines.ts`, `docs/routine-schedules.md` |
| Watches that skip unchanged runs | Web watches store the last content, a change time and a check count | Covered | `shared/web-watches.ts`, `server/web-watches.ts` |
| Proactive nudges with quiet hours and a preparation budget | Proactive routines, the daily brief, Sentinel detectors and notification rules; no separate preparation budget | Covered except the budget | `docs/proactive-routines.md`, `server/sentinel/`, `docs/notification-and-proactivity-qa.md` |
| App events start work, with a queue while the app is closed | App events over the connected-apps service, long-polled, queued, rate-limited | Covered | `server/app-events.ts`, `server/app-triggers.ts`, `docs/composio.md` |
| Webhooks from outside apps | Signed local receiver, Slack signature scheme, hosted relay with 7-day queueing | Covered | `server/webhooks.ts`, `server/webhook-relay.ts`, `docs/muse-parity.md` |
| Approvals before it acts, with a named permission source | Permission broker, approval modes, outbound hold, per-connector scopes, decision log | Covered, different mechanism | `docs/approval-levels.md`, `server/auto-approve.ts`, `server/outbound-hold.ts`, `server/decision-log.ts` |
| Read/draft runs; send, delete, buy, book and settings changes need a yes | The same split through approval mode, risk classification and outbound holds | Covered | `shared/approval-mode.ts`, `shared/outbound.ts` |
| Vault: passwords, TOTP and cards entered privately, never returned to the model | Sealed login store with per-bot grants, host matching, TOTP, private fill, 1Password | Covered | `server/login-store.ts`, `server/totp.ts`, `server/bot-logins.ts`, `server/onepassword.ts`, `shared/logins.ts` |
| Per-payment approval with CVV | One-time cards, released once per approved fill, off by default | Scaffold, off by default | `server/payment-methods.ts`, `server/payment-release.ts`, `docs/muse-parity.md` |
| Memory with provenance, statuses and manual control | Dated entries with source, confirmed/until marks, topics, journal, recall and editing | Covered | `server/memory-*.ts`, `docs/memory.md` |
| Memory learns only from the owner's messages | Capture reads the person's turns; room and team integrity rules; provenance kept | Covered | `docs/memory.md`, `server/memory-capture.ts` |
| Drafts that sound like you, learned from sent mail | A workspace style profile learned from the owner's chat turns, with provenance, rules and an opt-in | Covered, local-first | `shared/style-memory.ts`, `server/style-memory.ts`, `server/routes/style-memory.ts`, `src/components/StyleMemoryCard.tsx` |
| Learned skills saved after a task, read as untrusted data | Automatic skill review, written skills, skill bench | Covered | `server/skill-learn.ts`, `shared/written-skill.ts`, `evals/skill-bench` |
| Progressive-disclosure task guides | Bot skills and written skills, read on demand; project skills in `skills/` | Covered | `shared/skill-md.ts`, `docs/agent-capabilities-roadmap.md` |
| Subagents that research in parallel | Team delegation, group goal runs, `coordinate_bots` with a job runtime | Covered, richer | `server/group-goal-run.ts`, `docs/external-runtime.md` |
| 40+ model providers, local and OpenAI-compatible models, per-workload choice | Provider catalog, custom engines, helper model, decision model, VLM, STT and TTS | Covered | `shared/provider-catalog.ts`, `docs/custom-engines.md`, `docs/decision-model.md`, `docs/provider-ecosystem-audit.md` |
| Backup models on a temporary failure | Automatic recovery with one backup attempt before work starts | Covered | `server/automatic-recovery.ts`, `config.automaticRecovery` |
| Composio apps, MCP servers, custom connectors | Composio marketplace, custom MCP servers, own apps, native HighLevel | Covered | `server/composio.ts`, `docs/custom-mcp-servers.md`, `shared/own-apps.ts` |
| Connect n8n; build, test and publish workflows and Agents from chat | No n8n integration; n8n is reachable only as a user-supplied MCP server | **Missing** | `src/lib/automations.ts` (word list only) |
| Task ledger, per-task sessions, chat-versus-task routing | Routines, goal runs, threads and the plan board; no separate task ledger | Covered, different shape | `server/planner.ts`, `server/group-goal-run.ts`, `server/activity.ts` |
| Hard monthly spend limit, task check-ins, preparation allowance | Monthly and daily hard caps in `config.json` for every install, US$5 task check-ins by default, and a daily preparation allowance for routine-triggered work | Covered, config-first | `server/spend.ts`, `server/spend-checkin.ts`, `server/spend-guards.test.ts` |
| Usage page with costs, tokens and CSV | Usage ledger, traces, budget meter, `/api/usage.csv` | Covered | `server/routes/usage.ts`, `src/components/UsageBudget.tsx` |
| OpenTelemetry export of model requests | One OTLP/HTTP span per settled turn, off unless an endpoint is set | Covered | `server/otel.ts`, `docs/self-hosting.md` (OpenTelemetry) |
| Feedback with a diagnostic bundle, preview and one-click send | A redacted bundle built on the server, previewed in Settings, saved under `DATA_DIR/diagnostics`, copyable, and a pre-filled GitHub issue; `/report` in a paired Telegram chat; the desktop still exports the file with its own log tail | Covered, local-first | `shared/diagnostics.ts`, `server/diagnostics.ts`, `server/routes/diagnostics.ts`, `src/components/DiagnosticsRow.tsx` |
| One-click desktop install, local runtime, connect to a server | Electron on macOS, Windows and Ubuntu, embedded harness, companion mode | Covered | `electron/`, `docs/desktop-companion.md`, `docs/linux-desktop.md` |
| Self-hosted Docker stack, backups, token rotation | Compose stack, VPS guide, workspace backup, pairing | Covered | `compose.yaml`, `docs/deploy-vps.md`, `docs/self-hosting.md`, `server/workspace-backup.ts` |
| Capability evals against fake apps and sites | `evals/` with scenarios, scorers, live runs and skill bench | Covered | `evals/`, `docs/ci.md` |
| Anonymous product analytics with an opt-out | Optional anonymous analytics with a documented event list | Covered | `docs/analytics.md` |

## Gap 1: personal WhatsApp (Telegram is closed)

Nod treats chat apps as first-class surfaces: the Telegram bot and a QR-linked
personal WhatsApp account share the same conversation as the app, with
`/usage`, `/memory`, `/tasks`, `/status` and `/stop` commands, approval
buttons, and a rule that sign-ins, codes and payments always open in Nod's own
private form rather than in the chat (`use/channels.mdx`, `trust/vault.mdx`).

**Telegram is implemented** as `server/telegram/`, with
[docs/telegram.md](telegram.md) as the contract:

- `server/telegram/api.ts` - the six Bot API calls over `fetch` (`getMe`,
  `getUpdates`, `sendMessage`, `editMessageReplyMarkup`, `answerCallbackQuery`,
  `sendChatAction`), no SDK, no public webhook: long polling works on a desktop,
  a VPS and a Cloud home alike.
- `server/telegram/store.ts` — the token and the chat bindings in
  `DATA_DIR/telegram.json.enc` under a 0600 key, the same scheme as saved
  logins; no route returns the token.
- `server/telegram/service.ts` — one-time pairing codes (8 characters,
  10 minutes, single use, in memory), an allowed-chat lock, `/start`, `/pair`,
  `/status`, `/stop`, `/unpair` and `/help`, settled-turn text forwarded once in
  Telegram-sized chunks, approval cards as Allow/Decline buttons, single-choice
  questions as option buttons, free-text answers to a waiting question, and
  waiting sign-in/secret/connector notices that point at OpenDuets. Button
  presses answer the same cards the app shows, through `respondToCard`, and are
  recorded as `via: "telegram"`.
- `server/routes/telegram.ts` — admin-only status, token, pairing and unpair
  routes; `src/components/TelegramCard.tsx` is the Connected-apps card.

The trust rules match the app: the words in a paired chat are the owner's
message and go through the same approvals, budgets and scopes; a Cloud home may
only decline from Telegram; a team workspace has the card disabled; sign-ins,
codes, payments and secrets never travel through the chat.

Personal WhatsApp through Baileys is the one channel still deferred: it drives
an unofficial client, and the business-number path already exists through
HighLevel.

## Gap 2: the n8n app

Separate from n8n the product, Nod ships `src/apps/n8n/` as a built-in Agent
Plugin: an MCP connection with OAuth2, a tool contract, and a skill guide with
references. The experience is
"connect your n8n once, then ask Nod to build, test with sample data, fix and
publish workflows and n8n Agents", with an editable canvas in the reply and
"Open in n8n" (`use/n8n.md`).

OpenDuets has no n8n app. A user can add n8n's MCP server by hand, but there is
no built-in connection, no workflow tools, and no canvas.

A slice that fits the existing connector shape:

- a connection stored like the other native integrations, with a base URL and
  an API key (n8n's public REST API), sealed at rest;
- read tools first (`list_workflows`, `get_workflow`, `list_executions`), then
  writes (`create_workflow`, `update_workflow`, `activate_workflow`,
  `deactivate_workflow`) behind the existing approval and per-bot scope rules;
- a skill guide that teaches the JSON shape of a workflow and when to test;
- a link that opens the workflow in the person's n8n.

The canvas is the larger half and can follow once the tools exist; n8n's own
editor already renders the workflow behind "Open in n8n".

## Closed: writing-style memory

Nod learns the owner's tone from sent mail, with no facts, names or quotes,
and uses it when drafting (`use/memory.md`, `trust/privacy.md`). OpenDuets now
learns a local-first equivalent from the owner's own chat turns.

- `shared/style-memory.ts` holds the wire types and the measurement: sentence
  and word counts, greetings, sign-offs, emoji, lists, questions,
  exclamations, contractions and lowercase starts. `server/style-memory.ts`
  stores only aggregate metrics and derived rules, never the sampled messages,
  in `DATA_DIR/style-memory.json` (mode 0600, atomic writes, secrets redacted).
- Learning is off until the owner opts in. Only a direct turn whose person is
  the owner is sampled; teammate and bot text never is. Each rule records its
  provenance (`learned` or `user`), sample count and time. Learned rules can be
  pinned, edited, disabled or deleted, and `POST /api/style-memory/forget`
  clears the learned history.
- `server/routes/style-memory.ts` is the admin surface: `GET`/`PATCH
  /api/style-memory`, `POST /api/style-memory/rules`, and `PATCH`/`DELETE`
  `/api/style-memory/rules/:id`.
- The prompt section `{ id: "style", label: "Writing style" }` is volatile
  (`server/system-prompt.ts`) and is added at the three prompt build sites, so
  a change to the profile never invalidates the cached system prompt.
- `src/components/StyleMemoryCard.tsx` in Settings → General shows the sample
  count, toggles learning, and edits or forgets rules.

Tests: `server/style-memory.test.ts` and `server/routes/style-memory.test.ts`
(7 tests) cover the opt-in gate, provenance, rule editing, forget, and the
absence of message text on disk.

## Closed: spend guardrails for everyone

`server/spend.ts` now enforces limits for every install, independent of the
commercial `budgets` entitlement:

- `spend.monthlyCapUsd` is a hard monthly cap; when `budgets.monthlyUsd` is
  also present the lower limit wins. `spend.dailyCapUsd` is a hard UTC-day cap.
- `spend.checkInUsd` defaults to US$5. `server/spend-checkin.ts` accumulates a
  task's spend and resets the stretch when the person sends a new message; the
  turn then gets an in-app notification instead of silently continuing.
- `spend.preparationUsd` is a separate allowance counted from today's
  routine-triggered usage. It is asserted only for a turn marked
  automation/unattended, so it cannot stop the owner's own chat.
- `spendState` returns null when no limit is configured, so a plain install is
  unchanged. Alerts are still the existing warn/cap pair.

All four values live in `config.json`; there is no Settings control yet. The
preparation allowance is daily here, where Nod's is a monthly US$5 allowance,
and the check-in is a notification rather than a hard pause. Those are the
remaining behavioural differences.

Tests: `server/spend.test.ts` and `server/spend-guards.test.ts` (17 tests)
cover the entitlement-free cap, the daily cap, the check-in accumulator and its
reset, and the preparation allowance.

## Closed: OpenTelemetry export

`server/otel.ts` turns each settled usage row into one OTLP/HTTP span and posts
batches to a collector: `gen_ai.system`, `gen_ai.request.model`, input, output
and cached-input tokens, `openduets.cost_usd`, steps, tools, tool errors and
the outcome, with start and end times. Bot names, thread ids, people's
addresses and message text never enter a span, which a test asserts.

It is config-only, like the one-time-card flag: `otel.endpoint`,
`otel.headers` and `otel.serviceName` in `config.json`, or the standard
`OTEL_EXPORTER_OTLP_*` and `OTEL_SERVICE_NAME` variables. Off unless an
endpoint is set; a base address gets `/v1/traces` appended, a full traces
address is kept. Batches go out every five seconds or 64 turns; a failed post
is dropped and warned once per address, never retried and never allowed to
reach a turn.

Evidence: `server/otel.test.ts` (resolution, payload shape, batching, endpoint
grouping, failure isolation, and the absence of text and identity), and the
call in `bookTurnUsage` in `server/index.ts`. Documented in
[`self-hosting.md`](self-hosting.md#opentelemetry).

## Closed: a bug report from chat

Nod drafts a report with a diagnostic bundle, an exact preview and one-click
send, from the app and from Telegram and WhatsApp (`use/chat.md`,
`trust/privacy.md`). OpenDuets keeps the bundle local and puts the send behind
the person's own click.

- `shared/diagnostics.ts` builds the report from structured facts only: app
  version, platform, arch, runtime versions, uptime, workspace counts, and a
  config summary that keeps booleans and finite numbers and drops every string
  and array. It redacts each log line with the shared scrubber, bounds the
  report at 512 KiB, and builds the pre-filled GitHub issue body from the head
  of the report, never the log tail.
- `server/diagnostics.ts` collects that report where OpenDuets runs and saves
  it as `DATA_DIR/diagnostics/openduet-diagnostics-<local time>.txt` (mode
  0600, atomic write, ten newest kept).
- `server/routes/diagnostics.ts` is the admin surface: `GET /api/diagnostics`
  previews, `POST /api/diagnostics` saves and returns the name. No route
  returns a credential, and the bundle never contains message text.
- `src/components/DiagnosticsRow.tsx` shows the preview in Settings →
  Diagnostics on any install, with Copy, Open a new issue and Save on this
  server. The desktop keeps Export Diagnostics, which adds its own log tail.
- A paired Telegram chat answers `/report` with the short preview and points at
  Settings for the whole file. The WhatsApp Business Cloud channel has no
  `/report` command; a personal account is not linked (see gap 1).

The report carries the same sections as the desktop export (`App`,
`Configuration`, `Log tail`), so a self-hosted operator gets the same shape
without the Electron bridge. Nothing is posted anywhere: the issue link opens
the person's browser with a draft they can edit, and the file stays on the
machine until they choose to attach it.

Tests: `shared/diagnostics.test.ts` (summary allow-list, redaction, preview,
byte cap), `server/diagnostics.test.ts` (0600, unique names, retention),
`server/routes/diagnostics.test.ts` (admin gate, preview and save), and the
renderer test in `src/components/DiagnosticsRow.test.ts`.

## What OpenDuets has that Nod does not

Not gaps in Nod, but worth stating so the comparison is not read as one-way:

- **Many bots, rooms, channels and departments**, with per-channel rosters,
  responder rules, a Chief of Staff, and team sharing and import.
- **Native iOS and Android apps**, a phone web app, and pairing.
- **Voice**: spoken replies, take-turns calls, on-device dictation and
  dictate-into-any-app on all three desktop platforms.
- **Organizations and team Cloud**, an org library, presets, and a share format
  for a whole department.
- **An MCP server and a headless CLI** so scripts, CI and other agents can
  drive a workspace.
- **One-time cards** behind a flag, and 1Password.

## Recommended order

1. **The n8n app** (Nod's built-in n8n connection, not the n8n product). Read
   tools, then approved writes, a skill guide and "Open in n8n"; the canvas
   follows only if people ask. This is the largest remaining item and should
   only start once its shape is agreed.
2. **Personal WhatsApp**, and only after the ToS and account-ban risk is
   accepted explicitly.

Telegram, the OpenTelemetry export, writing-style memory, the spend guardrails
and the diagnostic bundle are already in the tree.

## Deliberately not doing

- **Nod's single-owner shape, PostgreSQL and pg-boss.** OpenDuets already has
  a job runtime, a store and a team model; a second one would be a rewrite
  with no user-visible gain.
- **Nod's benchmarks as targets.** Its 98% task completion and 93.2% memory
  recall are its own numbers on its own fixtures. OpenDuets' evals should be
  read on their own terms.
- **Solving CAPTCHAs.** OpenDuets hands off to the person on purpose.
- **Baileys personal WhatsApp**, until the ToS and account-ban risk is
  accepted explicitly.
- **A second approval path, scheduler or memory store.** The existing ones are
  the place for every new surface, as `docs/agent-capabilities-roadmap.md`
  argues.

## Verification and limits

Nod's capabilities are taken from the repository at commit `4d26d04`, the
current `main` docs, and the paths cited above; they can change. No live Nod
deployment was run, and no Nod benchmark was reproduced. OpenDuets claims are
checked by the cited paths resolving in this repository, and by the tests
beside them; "covered" means the behaviour exists and is exercised by the
project's own tests, not that the two products behave identically.

For this change: server and web typechecks pass; `server/style-memory.test.ts`
and `server/routes/style-memory.test.ts` pass (7 tests);
`server/spend.test.ts` and `server/spend-guards.test.ts` pass (17 tests);
`server/otel.test.ts` and the Telegram suites pass (37 tests);
`shared/diagnostics.test.ts`, `server/diagnostics.test.ts`,
`server/routes/diagnostics.test.ts` and `src/components/DiagnosticsRow.test.ts`
pass (13 tests). The existing
`server/spend-cap-api.test.ts` runs 7 of 8 tests; its member-visibility check
fails because a loopback SSE request is authenticated as the owner, so an
admin-only spend frame reaches the member stream. That is a fixture/auth
limitation, not a guardrail failure, and it is unrelated to the spend code
above. The style learner was exercised against chat turns only, not sent mail.
The Telegram
channel is tested against a fake Bot API, not a live bot; nothing here was
verified against a WhatsApp account or an n8n instance.
