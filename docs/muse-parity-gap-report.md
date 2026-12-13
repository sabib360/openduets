# Muse AI parity: capability matrix and gap report

**Date:** 2026-11-27 (renderer check 2026-11-28)
**Checklist:** the five groups agreed for this audit (A core loop, B isolated
workspace and hand-off, C memory/Feed/Goals/Ideas surfaces, D connectors and
voice, E approval, credentials, audit and privacy).
**Basis:** [`muse-parity.md`](muse-parity.md) (the inventory of Muse's
advertised capabilities), [`agent-capabilities-roadmap.md`](agent-capabilities-roadmap.md)
(which forbids a second scheduler, memory store or approval path), and a read of
the code paths named below.

This report does not repeat the feature-by-feature Muse inventory. It maps the
audit checklist onto the code that already exists, marks the three surfaces that
are genuinely thin, and records what this slice changed. "Covered" means the
behaviour exists and has tests; it does not mean it is identical to Muse.

## Verdict

Fifteen of the eighteen checklist items were already implemented before this
slice. The exceptions were all in group C:

| Item | Before this slice | Now |
| --- | --- | --- |
| C2 Feed | Today report and weekly recap exist, but only inside the fleet panel and notifications; no dedicated Feed screen | Still partial |
| C3 Goals | Goal runs are conversation cards and the planner is a board; there is no durable goals list with milestones and blockers | Still partial |
| C4 Ideas | No store, route, page or navigation entry; "ideas" appeared only in onboarding copy | **Added**: capture inbox that promotes to the planner |

The other items are covered by existing subsystems and were not rebuilt.

## Capability matrix

### A. Core loop

| # | Requirement | Status | Where it lives | Notes |
| --- | --- | --- | --- | --- |
| A1 | Turn a goal into a plan | Covered | `shared/planner.ts`, `server/planner.ts`, `server/routes/planner.ts`, `src/lib/planner.ts`, `src/components/TaskPlannerPage.tsx`; goal runs in `shared/group-goal-run.ts`, `server/group-goal-run.ts`, `src/components/GoalRunCard.tsx` | Planner tasks are owner-scoped, persisted atomically (`planner.json`, mode 0600) and streamed as `planner.task` / `planner.task.deleted`. Goal runs are durable conversation cards on the task runtime. |
| A2 | Keep working in the background | Covered | `server/routines.ts`, `server/routine-execution.ts`, `server/routine-schedules.ts`, `server/cloud-home.ts`, `server/webhook-relay.ts` | Routines, webhooks and app events run on the harness or a Cloud computer; the hosted relay queues deliveries while a desktop is closed. |
| A3 | Create tools or helpers on demand | Covered | `server/skills.ts`, `server/routes/helper-tools.ts`, `server/mcp-registry.ts`, `server/mcp-bridge.ts`, `server/routes/mcp-servers.ts`, `server/host/helper-suggestion.ts`, `server/routes/helper-suggestion.ts` | Skills, custom MCP servers, chat pages and the "this needs a key" helper card. A helper is a skill/MCP source, not a new runtime. |
| A4 | Proactive suggestions | Covered | `server/notify.ts`, `server/digest.ts`, `server/routes/today.ts`, `src/components/NotificationsPanel.tsx`, `src/components/DigestChip.tsx`, `src/components/HelperKeySuggestion.tsx` | The daily brief, notification rail, digest chips and helper-key suggestions; a person can dismiss a suggestion without muting the source. |

### B. Isolated workspace, browser, shared visibility and hand-off

| # | Requirement | Status | Where it lives | Notes |
| --- | --- | --- | --- | --- |
| B1 | Isolated workspace and browser | Covered | `server/cloud-home.ts`, `server/local-vm-*.ts`, `server/browser-lane.ts`, `server/browser-live.ts`, `server/browser-runtime.ts`, `src/components/ComputerPanel.tsx`, `src/components/BrowserPanel.tsx` | Per-bot Cloud computer, Local VM and native Chromium routing; each is leased per bot and thread, with a profile directory per bot. |
| B2 | Shared visibility and hand-off | Covered | `server/browser-relay.ts`, `server/routes/browser-live.ts` (stream/take-over), `src/components/ComputerPanel.takeover` paths, `src/components/computer-takeover.ts`, `docs/verification/take-control.md` | Watching and taking control of the same desktop/browser; the person's input and the agent's turn cannot both drive it at once. |

### C. Memory, Feed, Goals and Ideas

| # | Requirement | Status | Where it lives | Notes |
| --- | --- | --- | --- | --- |
| C1 | Memory | Covered | `server/memory-store.ts`, `server/memory-capture.ts`, `server/memory-topics.ts`, `server/memory-upkeep.ts`, `server/memory-tidy.ts`, `server/routes/bot-memory.ts`, `src/components/ChatMemoryChip.tsx`, `src/components/TeamMemoryDialog.tsx` | Capture, recall, per-bot files, nightly tidy-up and a person's "forget" path. |
| C2 | Feed | Partial | `server/today.ts`, `server/routes/today.ts`, `src/components/WeeklyRecap.tsx`, `src/components/FleetActivityPanel.tsx`, `src/components/NotificationsPanel.tsx` | The data and the weekly recap exist; the feed is a panel, not a first-class screen. This is a presentation gap, not a data gap. |
| C3 | Goals | Partial | Goal runs: `shared/group-goal-run.ts`, `server/group-goal-run.ts`, `src/components/GoalRunCard.tsx`; board: `server/planner.ts`, `src/components/TaskPlannerPage.tsx` | Goals live as conversation cards plus planner tasks. There is no `goals.json` record with milestones, blockers and a goal-level status, so a durable goals list is still missing. |
| C4 | Ideas | **Added** | `shared/ideas.ts`, `server/ideas.ts`, `server/routes/ideas.ts`, `src/lib/ideas.ts`, `src/components/IdeasPage.tsx`; wired in `server/index.ts`, `server/request-auth.ts`, `shared/wire.ts`, `src/App.tsx`, `src/state/store.tsx`, `src/components/lazy-screens.tsx`, `src/components/SidebarFooterNav.tsx` | A capture inbox: write a thought, edit it, delete it, and add it to the planner once. A planned idea keeps the one task it became; deleting the idea leaves the task alone. |

### D. Connectors, scoped permissions, surfaces and voice

| # | Requirement | Status | Where it lives | Notes |
| --- | --- | --- | --- | --- |
| D1 | Connectors | Covered | `server/composio.ts`, `server/mcp-*.ts`, `server/routes/mcp-servers.ts`, `src/components/ConnectorCard` paths, `docs/composio.md`, `docs/custom-mcp-servers.md` | Composio apps, custom MCP servers, OAuth, per-bot grants and the included connected-apps service. |
| D2 | Scoped permissions | Covered | `server/request-auth.ts` (route scope table), `server/mcp-gate.ts`, `server/mcp-gate-config.ts`, `server/command-allowlist.ts`, `server/login-store.ts` (per-bot grants) | Every route resolves to `client` or `admin`; the ideas routes are in the client allow-list because every call is scoped to the session's owner, never a body field. |
| D3 | Multiple surfaces | Covered | `electron/`, `src/` (web/desktop renderer), `companion/`, `android/`, `docs/phone-web-app.md`, `server/highlevel/` | Desktop, browser, iOS companion, phone web app and WhatsApp through HighLevel. |
| D4 | Voice | Covered | `server/tts.ts`, `server/stt.ts`, `server/stt-stream.ts`, `server/routes/tts.ts`, `server/routes/stt.ts`, `src/lib/cross-speech.ts`, `src/components/VoiceSettings.tsx`, `docs/voice-mode.md` | Speech synthesis, dictation and calls; Windows and Linux ship whisper.cpp, so no key is needed. |

### E. Approval, credential isolation, audit and privacy

| # | Requirement | Status | Where it lives | Notes |
| --- | --- | --- | --- | --- |
| E1 | Approval gate before actions | Covered | `server/outbound-hold.ts`, `shared/outbound.ts`, `server/peer-approval.ts`, `server/approval-mode.ts`, `src/components/ApprovalCard.tsx`, `docs/approval-levels.md` | One approval path for risky outbound actions and commands; the payment verbs are risk-classified. |
| E2 | Credential isolation | Covered | `server/login-store.ts`, `server/credential-env.ts`, `server/cloud-secrets.ts`, `server/browser-secret-hold.ts`, `src/components/SecretRequestCard.tsx` | Sealed logins with a 0600 key, write-only from the UI, per-bot grants, masked across the transcript boundary; one-time cards stay behind `features.oneTimeCards`. |
| E3 | Audit log | Covered | `server/decision-log.ts`, `server/activity.ts`, `server/routes/activity.ts`, `src/components/ActivityPanel.tsx`, `docs/verification/shared-workspace-trust.md` | Every approval, refusal and admin action; the Activity panel also shows the newest plan a bot wrote. |
| E4 | Privacy controls | Covered | `server/bot-wire-privacy.e2e.test.ts`, `src/components/SettingsModal.tsx` privacy rows, `server/memory-store.ts` forget path, `docs/memory.md` | Per-bot visibility, memory forget, secret scrubbing and the local-first data directory. No telemetry is required for the features above. |

## What this slice added

The Ideas surface follows the planner's existing shape rather than creating a
second task system:

- **Wire type and validation.** `shared/ideas.ts` defines `Idea` and the zod
  input/patch schemas; titles are trimmed and bounded, notes are bounded, and
  the status is `open` or `planned`.
- **Store.** `server/ideas.ts` persists `ideas.json` with `writeFileAtomic`
  (mode 0600), isolates every read and write by owner, and publishes changes to
  listeners for SSE.
- **Routes.** `server/routes/ideas.ts` serves `GET/POST /api/ideas`,
  `PATCH/DELETE /api/ideas/:id` and `POST /api/ideas/:id/promote`. Promotion
  creates one planner task through `PlannerStore`, marks the idea planned, and
  is idempotent: a second call returns the same task, and if the task was
  deleted a new one is created and recorded. Deleting an idea never deletes the
  planner task.
- **Client.** `src/lib/ideas.ts` is a `useSyncExternalStore` snapshot fed by the
  same SSE stream (`idea`, `idea.deleted`) as the rest of the app; the promote
  call also seeds the planner store so the planner page is current without a
  refetch.
- **UI.** `src/components/IdeasPage.tsx` captures a title and optional note,
  lists open and planned ideas, confirms deletes, and links a planned idea to
  the planner. It has loading, error and crash states like the planner.
- **Navigation.** A sidebar row (`sidebar.nav.ideas`), the `showIdeas` action,
  `activeView: "ideas"`, and a lazy screen registration.

Deliberately not done: no new scheduler, memory store, approval path or task
database. An idea is not work until a person promotes it, and the planner
remains the only place work is tracked.

## Remaining genuine gaps, in order

1. **A durable goals list (C3).** Goal runs are per-conversation cards, and the
   planner is task-shaped. A goal record with milestones, blockers and a
   goal-level status would let a person see every goal across conversations.
   This should extend the planner/goal-run data rather than add a second task
   store; the open question is whether a goal is a planner task with children or
   its own owner-scoped record.
2. **A first-class Feed screen (C2).** `/api/today` already returns the data and
   `WeeklyRecap` already summarizes it. The missing piece is a route and a page
   that present the feed outside the fleet panel; no new backend is needed.
3. **Poppy client wiring.** Discovery and the Session key layer exist but are
   not wired behind a flag; sign-in needs a hosted `client_id` with a
   `jwks_uri`. This is the largest open design item and is tracked in
   `muse-parity.md`.
4. **One-time cards.** The vault and release path exist behind an off-by-default
   flag; a per-checkout generated number needs an issuing provider and a PCI
   decision.

## Verification

Run on 2026-11-27 from the repository root on Windows:

```sh
pnpm typecheck
pnpm exec vitest run server/ideas.test.ts server/routes/ideas.test.ts src/components/IdeasPage.test.ts src/components/TaskPlannerPage.test.ts src/components/SidebarFooterNav.test.ts
pnpm lint
```

Results:

- `pnpm typecheck` — passed (`tsc -b` and `tsc -p tsconfig.server.json`).
- Targeted tests — 5 files, 50 tests passed. Coverage: store persistence and
  owner isolation, route validation and owner isolation, idempotent promotion,
  the task surviving idea deletion, the page's loading/capture/plan/delete/error
  flows, and the new sidebar row.
- Reducer tests — `src/state/store.test.ts` and `src/state/live-frames.test.ts`,
  236 tests passed, covering the new `showIdeas` action and view.
- `pnpm lint` — passed (`oxlint --deny-warnings .`).

Isolated fixture (`node --experimental-strip-types scripts/control-omb.ts launch`,
then HTTP calls against the printed loopback URL; the launcher owned a temporary
data directory and fake engine):

- `GET /api/ideas` → `200 {"ideas":[]}`.
- `POST /api/ideas` → `201`, title trimmed, `owner: "local-owner"`,
  `status: "open"`.
- `POST /api/ideas/:id/promote` → `201`, idea `status: "planned"` with a
  `plannerTaskId`, and `GET /api/planner/tasks` returned the matching backlog
  task with the idea's title and note.
- A second promote → `200` and the same task id; the planner still had one task.
- After deleting that planner task, a third promote → `201` with a new task id,
  and the idea's `plannerTaskId` pointed at the new task; the planner still had
  one task.
- `POST /api/ideas` with a blank title → `400`.
- `DELETE /api/ideas/:id` → `200`; the idea list was empty and the planner task
  remained.
- `ideas.json` in the fixture data directory contained `{"version":1,...}` with
  the created idea, proving the atomic write path.

### Real renderer

The same fixture was also driven in a real browser: `launchVerificationServer`
plus `scripts/testing/preview-fixture.ts` mounted `/__threads.html` from
`scripts/testing/threads-preview.tsx` (Vite, React, real DOM), and
`agent-browser 0.36.0-omb.1` with the bundled `chrome-headless-shell` from
`dist-native/browser/win32-x64` drove the page. Observed:

- The sidebar row "Ideas" opened the page; the empty state read "No ideas yet"
  and "Save idea" was disabled.
- Typing a title and note enabled "Save idea"; saving rendered the idea card
  under "IDEAS" with its note and date.
- "Add to Planner" moved the card under "IN PLANNER", replaced the button with
  "Open planner" and added the "In planner" marker.
- "Open planner" navigated to the Task planner, where the task sat in Backlog
  with the idea's title and note.
- A full page reload followed by reopening Ideas still showed the planned idea,
  served by the initial `GET /api/ideas` fetch.
- Deleting the idea (confirm dialog accepted) emptied the list; the planner task
  stayed in Backlog.
- `ideas.json` and `planner.json` in the fixture data directory matched the
  screen, and the idea's `plannerTaskId` equalled the task's `id`.
- The page console held no errors: only the React DevTools hint and Vite HMR
  lines.

### Limits and environment blockers

- **`control-omb ui launch` cannot bootstrap on Windows from a clean machine.**
  The Windows pin in `server/browser-engine-release.ts` points at
  `https://github.com/sabib360/openduets/releases/download/browser-engine-v0.36.0-omb.1/agent-browser-win32-x64-0.36.0-omb.1.exe`,
  and that release does not exist (the repository publishes none), so the
  download returns `HTTP 404`. The renderer evidence above therefore came from
  the fixture launcher with the engine already present in `dist-native`, not from
  `ui launch`. Publishing that vendor asset, or moving the pin to an upstream
  build, is a separate fix.
- **Live frames were not exercised in the renderer.** The first navigation to the
  Vite page stalled while the fake engine held `/api/events` open; aborting that
  route with `network route --abort` let the page load. The initial fetch and the
  store updates that follow each mutation were proven in the browser; frame
  handling is covered by `src/state/live-frames.test.ts`.
- **`pnpm i18n:check` fails on baseline.** The check reports many
  "English source changed" entries for de/es/fr/hi/ja/pl/pt-br/tr/uk/vi/zh-tw/zh
  that predate this slice. The new `ideas.*` keys are English-only and fall back
  to English in the other locales, which the check treats as a missing
  translation, not a changed source.
- **`src/locales/words.test.ts` and `src/locales/everyday-words.test.ts` fail on
  baseline.** The failures name `activity.fleet.*`, `composer.dictation.*` and
  `call.capability.*`, not the new keys; they were not introduced here.
- **No live Muse or issuer qualification** was performed. Muse's capabilities
  are taken from its public pages, as in `muse-parity.md`.
