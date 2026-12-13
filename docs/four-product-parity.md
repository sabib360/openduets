# Four-product feature audit

**Date:** 2026-12-10.
**Sources:** [muse.ai](https://muse.ai/), [Introducing dots](https://openai.com/index/introducing-dots/), [OpenBot](https://openbot.run/), [Introducing Claude Duet](https://claude.com/resources/articles/claude-duet). Product marketing moves; this page records what those pages claimed on that date.

This is an inventory of what OpenDuets already does, not a claim of feature parity with hosted services. Each product is closed, cloud-hosted and, in parts, commercially licensed; OpenDuets is local-first, bring-your-own-engine. "Covered" means the behaviour exists here with tests, usually in a different place and under different trust boundaries.

Companion audits: [Muse](muse-parity.md), [Nod](nod-parity.md) (n8n's agent product, which overlaps OpenBot's workflow claim), and the architecture [roadmap](agent-capabilities-roadmap.md).

## Verdict

The advertised capability of all four products is present or narrower-but-present. Of the five gaps recorded in the first pass, three now have a shipped implementation:

| Shipped | Named by | Where |
| --- | --- | --- |
| Reusable multi-step workflows | OpenBot | `docs/workflows.md`, `server/workflows.ts` |
| Chrome side panel | OpenBot | `browser-extension/README.md` |
| WhatsApp channel over the Business Cloud API | Muse, OpenBot, dots ("texting coming soon") | `docs/whatsapp.md`, `server/whatsapp/` |

Three remain genuine exceptions:

| # | Missing | Named by | Why it is not shipped |
| --- | --- | --- | --- |
| 1 | Personal WhatsApp linked as your own account (QR, multi-device) | Muse, OpenBot | The native channel uses the supported Business Cloud API and a business number. Linking a personal account needs an unofficial protocol client, lasts only while the linked session does, and carries terms-of-service risk. A product decision, not a code gap. |
| 2 | Microsoft Teams as a channel | dots | Slack (native trigger and hosted management) and Telegram (native channel) exist; no Teams bot or Graph channel was found. Composio may expose Teams tools as connected apps. |
| 3 | Payment rails: one-time card issuing, Shop Pay, PayPal, Link | Muse, Duet | Commerce and issuer programs, not code. The one-time-card fill is a scaffold behind `features.oneTimeCards` (`server/payment-methods.ts`, `docs/muse-parity.md`). |

Everything else on those pages maps to an existing subsystem. What follows is the evidence per product.

## Cross-product matrix

| Theme | Muse | dots | Duet | OpenBot | OpenDuets |
| --- | --- | --- | --- | --- | --- |
| Always-on work with its own computer and browser | Secure VM, full browser | Cloud computer, browser | VM with browser while you are away | Your computer or a server | Cloud computer, Local VM, native Chromium, host control (`server/cloud-home.ts`, `docs/computer-use-integration.md`, `docs/windows-desktop.md`) |
| Use my own computer | — | Connects your laptop | — | Runs on your computer | Windows, macOS and Ubuntu Xorg under one approval broker (`server/local-routing.ts`, `electron/cua.mjs`) |
| Multi-agent teamwork | — | Specialist dots | — | Roles, messages, handoffs, shared files | Channels, `coordinate_bots`, durable handoff runtime, peer scopes (`server/runtime/`, `docs/runtime-contract.md`) |
| Approve before consequential actions | Emails, purchases | Custom rules allow/approve/block | Sends, payments, signatures, deletes | Approval steps | Per-action rules, permission modes, outbound hold, decision log (`server/outbound-hold.ts`, `server/decision-log.ts`, `docs/approval-levels.md`) |
| Audit trail and activity | Complete trail | Activity view | Progress visible | — | Activity feed, fleet timeline, decision log (`server/activity.ts`, `src/components/ActivityPanel.tsx`, `src/components/FleetActivityPanel.tsx`) |
| Proactive / scheduled work | Goals | Background research | Morning brief, checks every few hours | Workflows | Routines with checks, webhooks, app events, watches, morning brief, saved workflows (`server/routines.ts`, `server/workflows.ts`, `server/host/brief.ts`) |
| Memory that carries over | Learns from conversations | Learns preferences | Memory and skills from Claude | Per-agent workspace and context | Memory store, team memory, style memory, skills (`server/memory-store.ts`, `server/team-memory.ts`, `server/style-memory.ts`, `server/skills.ts`) |
| Channel: app and phone | Mobile, desktop | ChatGPT apps | iOS, Android, claude.ai | iOS, Android, desktop | Electron, web, iOS, Android, phone web (`docs/ios-companion.md`, `docs/phone-web-app.md`) |
| Channel: chat app | WhatsApp | Slack, Teams | — | WhatsApp | Telegram; native WhatsApp Business Cloud; Slack trigger and hosted management; a personal WhatsApp account is not linked (see gaps) |
| Voice | Voice mode | Voice calls | Typing or voice | — | Speech synthesis, calls, on-device dictation (`docs/voice-mode.md`) |
| Apps and connectors | Email, calendar, Instagram; builds tools | 4,000+ apps | 6,000+ connectors | Plugins | Composio self-hosted projects, custom MCP servers, HighLevel CRM, helper tools (`docs/composio.md`, `docs/custom-mcp-servers.md`, `server/highlevel/`) |
| Credentials the model never sees | Sealed logins | Saved passwords | Managed credentials | — | Sealed login vault, 1Password, per-bot grants (`server/login-store.ts`, `server/onepassword.ts`) |
| Provider choice and fallback | Meta models | GPT models | Claude | Codex, Claude, Gemini, Grok, OpenCode, local models, ACP | 20+ engines, per-bot models, one explicit backup model (`server/automatic-recovery.ts`, `docs/provider-ecosystem-audit.md`) |
| Keep the agent when the provider changes | — | — | — | Workspace and conversation survive | Workspace, memory and conversation belong to the bot, not the driver (`server/engine-homes/engine-homes.ts`, `docs/provider-ecosystem-audit.md`) |
| Human multiplayer | — | Specialist dots in a company | — | Invite teammates, shared channels | Team Cloud, shared rooms, owner and member roles (`docs/team-cloud.md`, `docs/team-sharing.md`) |
| Runs on your own machine, data stays local | No | No | No | Optional | The default (`README.md`, `docs/self-hosting.md`) |

## Muse

| Muse says | OpenDuets | Status | Evidence |
| --- | --- | --- | --- |
| Persistent isolated VM with a full browser; intervene any time | Cloud computer, Local VM, native Chromium, human takeover leases | Covered, different provider | `server/cloud-home.ts`, `docs/computer-use-integration.md` |
| Mobile, desktop, web and WhatsApp | Apps and phone web covered; native WhatsApp Business Cloud channel for text | Partial | `docs/whatsapp.md`, `server/whatsapp/` |
| Approve emails and purchases before they happen | Outbound hold, approval cards, risk classification, decision log | Covered | `server/outbound-hold.ts`, `server/decision-log.ts` |
| Complete audit trail of done and planned work | Activity feed, plan board, decision log | Covered | `server/activity.ts`, `server/planner.ts` |
| Proactive goals, suggestions and ideas | Goal runs, routines, brief, ideas inbox | Covered | `server/group-goal-run.ts`, `server/digest.ts` |
| Connect email, calendar, Instagram; build its own tools | Composio, custom MCP, helper tools, skills | Covered | `docs/composio.md`, `server/routes/helper-tools.ts` |
| One-time card at checkout | Scaffold behind a flag; needs an issuer | Scaffold | `docs/muse-parity.md` |
| Shop Pay, PayPal, Link | Not available | Missing, commercial | — |
| Personal Agent Protocol (Poppy) | Not implemented | Missing, client side is feasible | `docs/muse-parity.md` |
| Sealed credentials and privacy | Login vault, 1Password, redaction | Covered | `server/login-store.ts`, `server/redact.ts` |

## OpenAI dots

| dots says | OpenDuets | Status | Evidence |
| --- | --- | --- | --- |
| Own cloud computer, browser and connected apps | Same provider set, per-bot isolation | Covered | `server/cloud-home.ts`, `server/browser/` |
| Connect your laptop as another device | Host control with background input | Covered | `docs/windows-desktop.md`, `electron/cua.mjs` |
| Works 24/7 toward goals; learns from feedback | Routines, goal runs, memory and learned skills | Covered; "24/7" only on Cloud | `server/routines.ts`, `server/host/skills-library.ts` |
| Custom rules: allow, approve or block actions | Per-action rules and approval levels | Covered | `server/agent-tool-policy.ts`, `src/components/ApprovalModeSelector.tsx`, `docs/approval-levels.md` |
| Activity view, redirect while running | Activity feed, in-turn status, stop and redirect | Covered | `server/activity.ts`, `src/components/TaskMonitoringDashboard.tsx` |
| Proactive research with read-only tools | Watches, brief and checks run without outbound effects | Covered, different design | `server/web-watches.ts`, `server/host/brief.ts`, `server/outbound-hold.ts` |
| Message in Slack and Teams | Slack native; Telegram native; no Teams channel found | Partial | `server/webhook-slack.ts`, `server/hosted-slack.ts`, `server/telegram/` |
| Voice calls | Voice mode | Covered | `docs/voice-mode.md` |
| Saved passwords used without exposing them | Sealed logins with per-bot grants | Covered | `server/login-store.ts` |
| Specialist dots with their own identity and access | Bots with own instructions, model, folder; Team Cloud roles; company workspaces | Covered, different shape | `docs/team-cloud.md`, `server/enterprise.ts` |
| Auto-review classifier for risky actions | Fail-closed risk classification plus execution-time broker | Covered | `docs/approval-levels.md` |

## Claude Duet

| Duet says | OpenDuets | Status | Evidence |
| --- | --- | --- | --- |
| Morning brief across connected apps | `server/host/brief.ts` and the digest | Covered | `docs/proactive-routines.md` |
| Keeps tabs and messages only when something needs attention | Routines with checks, watches, notification settings | Covered | `server/routine-check-pacing.ts`, `src/components/NotificationSettingsRows.tsx` |
| Background work while you step away | Routines and webhooks run on the harness or a Cloud computer | Covered | `server/routines.ts`, `docs/proactive-routines.md` |
| Hands tasks: admin, dashboards, forecasts, prototypes | General agent work with skills, files and browser | Covered | `server/skills.ts`, `server/browser/` |
| One ongoing thread, typing or voice | Direct threads plus voice mode | Covered | `docs/voice-mode.md` |
| Notification when done or when review is needed | Waiting states, notifications, approval cards | Covered | `server/notify.ts`, `src/components/NotificationsPanel.tsx` |
| Checks connected accounts every few hours, adjustable | Cron and interval routines, per-routine timezone and window | Covered | `server/routine-schedules.ts`, `docs/routine-schedules.md` |
| Approve sends, payments, signatures and deletes | Outbound hold with risk classes | Covered | `server/outbound-hold.ts`, `shared/outbound.ts` |
| Some actions off-limits even with approval | Approval levels gate risky work; no separate hard-block list for securities or transfers | Partial | `docs/approval-levels.md` |
| 6,000+ connectors | Composio projects and custom MCP; the catalog is whichever project is connected | Covered, count depends on the project | `docs/composio.md` |
| Classifier against leaking card and ID numbers | Redaction across transcripts, logs and cards | Partial | `server/redact.ts`, `server/message-redaction.ts` |
| Link/Shop Pay purchases with approval | Not available | Missing, commercial | — |
| Memory and skills carry over from Claude | Memory and skills are native, not imported from Claude | Covered differently | `server/memory-store.ts`, `server/skills.ts` |

## OpenBot.run

| OpenBot says | OpenDuets | Status | Evidence |
| --- | --- | --- | --- |
| Agents work as a team with roles, messages, handoffs and shared files | Channels, `coordinate_bots`, durable assignments, shared folders | Covered | `docs/runtime-contract.md`, `server/runtime/` |
| Use the AI plan you have | 20+ engines including Codex, Claude, Gemini, Grok, OpenCode, local models and ACP agents | Covered | `docs/provider-ecosystem-audit.md` |
| Stored on your computer | Local-first default | Covered | `docs/self-hosting.md` |
| Workflows: agents, models and approval steps, reusable and editable | Saved step sequences in one conversation, with a confirm gate and a run history; no visual canvas | Covered, different shape | `docs/workflows.md`, `server/workflows.ts` |
| Multiplayer: invite teammates to shared channels | Team Cloud with owner and member roles, shared rooms | Covered | `docs/team-cloud.md`, `docs/team-sharing.md` |
| Change the provider, keep the agent | Workspace, memory and conversation live with the bot | Covered | `server/engine-homes/engine-homes.ts` |
| Move to a backup model at plan limits | One explicit backup model, one safe attempt, pre-prompt failures only | Covered, narrower | `server/automatic-recovery.ts` |
| iOS, Android, desktop; phone connects to the computer | iOS, Android, phone web and desktop pairing | Covered | `docs/ios-companion.md`, `docs/phone-web-app.md`, `docs/desktop-companion.md` |
| Chrome extension: agents beside any page | Manifest V3 side panel that pairs with the running app over `127.0.0.1` | Covered | `browser-extension/README.md` |
| WhatsApp | Native Business Cloud channel for text; a personal account is not linked | Partial | `docs/whatsapp.md`, `server/whatsapp/` |

## Remaining work and build order

Workflows, the Chrome extension and the WhatsApp Business Cloud channel are
built (see the verdict table). What remains:

Both shipped network surfaces have isolated fixtures that do not touch an
operator's app, account or data: the real extension in a throwaway Chrome for
Testing profile (`docs/verification/browser-extension.md`) and a Meta-signed
webhook through the real server with a loopback Graph stand-in
(`docs/verification/whatsapp.md`). Meta's public HTTPS reachability and the real
side-panel gesture still need a deployed host and a manual click.

### 1. Personal WhatsApp linking

The native channel uses the supported Business Cloud API with a business
number. Linking a personal account as a second device is the one route to
true personal-number parity, and it is a product decision before it is a code
decision: it needs an unofficial protocol client and carries terms-of-service
risk. See `docs/whatsapp.md` for what the Business Cloud route already covers.

### 2. Microsoft Teams

A connector or bot registration, not a new runtime. Prefer Composio's Teams
tools as connected apps first; add a native channel only if the tools cannot
receive messages.

### 3. Poppy (Personal Agent Protocol)

Open standard with a client-side implementation path; discovery plus tool-source
presentation fit the existing connector and MCP flow. Session hand-off and
company-agent conversation are the larger parts. See `docs/muse-parity.md`.

### 4. Payments

Card issuing, Shop Pay, PayPal and Link are issuer and partner programs. The
one-time-card fill stays a scaffold until an issuer exists; do not imply
otherwise in the UI.

## What OpenDuets will not copy

- **Hosted-only availability promises.** "24/7" is true on a Cloud computer; a desktop that sleeps is not awake. The brief says what is true.
- **A closed model or account.** Every capability has to work with the person's own engine and keys.
- **Unrequested autonomous writes.** External effects stay behind the existing approval broker; no product copy changes that.
- **A second scheduler, memory store or approval path** for parity's sake (`docs/agent-capabilities-roadmap.md`).

## Recommendation

The three local, testable gaps are shipped. What is left is a WhatsApp personal-account decision (terms and protocol, only the maintainer can make it), Teams (a connector first) and payments (issuer programs).
