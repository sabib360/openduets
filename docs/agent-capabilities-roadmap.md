# Agent-capability expansion roadmap

This roadmap maps the requested Grok Bot, Meta Muse, OpenAI Dots and Claude Duet capability themes onto OpenDuets' existing architecture. It is not a plan to recreate those products or add parallel subsystems. “Core capability” means an observable behavior to evaluate, not a claim of feature parity with proprietary products; implement only gaps validated by fixtures and the product's trust boundaries.

## Product positioning

Position OpenDuets as **AI teammates that get work done**: agents own clear operational responsibilities, work in parallel around the clock, and return concise, inspectable outcomes instead of requiring every job to be driven as a single-turn chat.

The product promise has four connected parts:

1. **Operational teammates:** a person assigns specific recurring or one-off jobs to specialist bots. They coordinate and work in parallel where the room/runtime allows it; each assignment has an owner, status, bounded execution, and a result that can be reviewed.
2. **Everyday logistics:** OpenDuets can help with personal travel, financial tracking and daily logistics by combining permitted data sources, memory and routines. Begin with read/organize/prepare workflows; external commitments, purchases and financial actions remain behind explicit user approval and connected-account scope.
3. **Persistent goals:** a bot can keep responsibility for a long-running goal across conversations and scheduled runs, preserve progress and blockers, and resume from durable state. “Always-on” means persistent ownership and reliable scheduled work, not an unbounded autonomous loop or a promise that a machine is awake 24/7.
4. **Proactive executive assistant:** the existing morning brief surfaces the few things needing attention. Routine work can run quietly when it has authority to do so, and pauses for a person when it reaches a question, missing credential, approval or safety boundary.

The near-term sequence is to make existing responsibility visible and reliable (delegation receipts, goal/run status and recovery), then broaden read-only personal workflows and briefing sources, and only then consider additional write actions behind the existing approval broker. Do not promise 24/7 availability unless the runtime is hosted and its uptime/notification behavior is measured.

## Current architecture and decision

| Requested area | Existing OpenDuets implementation | Roadmap disposition |
| --- | --- | --- |
| Delegation and shared memory | Durable handoff tree, `coordinate_bots`, `assignment_status`, peer scopes, Chief access and per-bot/team memory; searchable DuckDB-backed data surfaces | Extend the existing runtime and search contract. No new `server/harness/coordinator.ts`, coordinator loop or DuckDB memory store. |
| Cron, headless runs and morning pulse | `server/routines.ts`, Croner-backed schedules, startup/manual/webhook execution, checks, `server/host/brief.ts` and the proactive routine | Expand only from user evidence. No parallel `server/cron.ts` scheduler or second Pulse dashboard. |
| Browser/computer tools | Provider-aware harness tools, native Chromium/agent-browser and Boat/VPS/local computer routing | Keep one tool surface and existing per-bot/workspace gates. Verify provider coverage before adding adapters. |
| Approvals and safety | Provider permission modes, outbound holds/cards and daily caps, command/MCP grants, secret redaction, sandbox and container limits, safety floor | Make risk classification fail closed and retain the central execution-time broker. Never infer consent from provider labels. |

## Milestones

### 1. Delegation and team coordination — existing foundation, incremental expansion

**Available now:** specialized recipients are selected with `list_room_targets` and work is handed off through `coordinate_bots`; direct chats, rooms and routines share the durable runtime. Results return to the originating conversation. Team notes are searched with `session_search` (`scope: "team"`) and the team-memory APIs; per-bot memory and session search remain access-scoped. DuckDB serves the data viewer/query surface, not team-memory ownership.

**Next, when requested by concrete usage:** improve recipient skill discovery and handoff summaries, add a bounded coordinator-quality evaluation set for Sales → Dev bug triage, and improve relevant memory citations/filters without widening room or private-chat access. Acceptance must show one durable assignment per accepted task, no duplicate execution on retry, correct permissions at each hop, and scoped search results. Use `docs/verification/room-coordination.md` and disposable fake-engine fixtures.

**Not planned:** a second coordinator implementation, a new task database, or a DuckDB copy of memory. Those would introduce competing ownership and access rules.

### 2. Proactive routines and morning pulse — existing scheduler and brief

**Available now:** Croner-backed routines support recurring cron schedules, headless execution, run history, pause/resume, delivery destinations, checks and bounded catch-up. `server/host/brief.ts` assembles a proactive daily brief from available app data; no standalone dashboard is needed to show it.

**Next:** choose one user-visible gap at a time (for example, a user-configurable briefing window or a specific additional metric source). Specify source permissions, timezone/DST behavior, empty/failure states, rate limits and notification behavior before implementation. Add an isolated scheduler and renderer fixture. Do not add a second scheduler or run unreviewed background actions.

**Acceptance:** scheduled work runs once at the expected local time, survives restart without duplication, reports failures, obeys connected-app permissions and does not send or transact without the existing approval policy.

### 3. Computer and browser automation — common provider surface

**Available now:** provider tool assembly uses the existing harness/browser stack. The native browser uses agent-browser with packaged Chromium where applicable; local, VPS and Boat computers are routed through the existing computer integrations. Browser availability, session isolation, egress restrictions, credentials and human takeover are separately enforced.

**Next:** maintain a provider-by-provider capability matrix and cover each active provider with tool-shape/routing tests. Add a provider adapter only when a reproducible missing tool path is demonstrated. Preserve bot/workspace switches, per-session profiles, network egress policy, human-control leases and secret masking.

**Acceptance:** a disposable fixture proves the selected browser/computer receives the command, no other bot/session does, denied routes fail closed, and no action is replayed after reconnect or stale responses.

### 4. Approval and safety broker — close classification gaps

**Available now:** risky outbound connector calls receive inline approval cards or spend an explicit per-bot daily allowance. Provider approval modes, command/MCP grants, approval decision logs, secret scrubbing, bounded computer/browser actions and container execution limits are implemented in the central harness.

**Completed gap from this roadmap:** extend outbound action-name classification to identify checkout/order/purchase and payment capture/authorization operations as risky. Keep read-shaped order lookups unblocked. This uses the existing outbound hold, not a new approval path.

**Next:** add representative fixtures whenever new payment or shell integrations enter the tool catalog; audit opaque/wrapper calls for fail-closed behavior; test secrets in arguments, approval cards, tool results and logs. Do not auto-approve shell updates based only on natural-language descriptions. Keep execution limits enforced at the point of dispatch.

**Acceptance:** risky actions cannot reach the connector before explicit approval or a configured allowance; denial, timeout, stale approval and policy changes do not dispatch; read-only calls remain available; secret values do not reach transcripts or logs.

### 5. Verification and rollout

Run targeted tests for changed boundaries first, then the requested `pnpm typecheck`, `pnpm lint` and full `pnpm test`. Server and conversation changes must use the isolated fixture rules in `docs/verification/README.md`; never verify mutations against a live user's app or data. Report full-suite limitations precisely (for example, unavailable external build tools or platform-only native acceptance) rather than treating a partial run as a pass.

## Capability themes to evaluate

The product names in the request are used as prompts for evaluation, not as asserted OpenDuets architecture or verified feature inventories. Evaluate them against the product promise above and concrete workflows:

- **Grok Bot:** current information and targeted specialist delegation, with citations/receipts and source access boundaries.
- **Meta Muse:** proactive assistance that safely prepares personal and operational work, with explicit user review for external effects.
- **OpenAI Dots:** parallel task decomposition, durable responsibility and bounded, inspectable completion reporting.
- **Claude Duet:** persistent personalized assistance, memory recall, morning briefing and computer/browser tasks under per-bot permissions.

For any proposed expansion, record the user outcome, existing owner subsystem, data/access boundary, observable acceptance test, and rollback path before code changes. Avoid provider-specific claims until verified against an authoritative artifact or a reproducible test.
