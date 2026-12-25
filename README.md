<div align="center">

# OpenDuets

**A local-first chat app where every conversation is a real AI agent.**

[Website](https://openduets.com) · [Download](https://openduets.com/download) · [GitHub](https://github.com/sabib360/openduets) · [Documentation](#documentation) · Contributing

![License](https://img.shields.io/badge/license-Apache--2.0-1084fe)
![Node](https://img.shields.io/badge/node-24%2B-339933?logo=node.js&logoColor=white)
![Platforms](https://img.shields.io/badge/platform-macOS%20%C2%B7%20Windows%20%C2%B7%20Ubuntu-2b2e3a)
[![Website](https://img.shields.io/badge/web-openduets.com-1084fe)](https://openduets.com)
[![Release](https://img.shields.io/github/v/release/sabib360/openduets?label=release&color=1084fe&cacheSeconds=300)](https://github.com/sabib360/openduets/releases/latest)
![PRs](https://img.shields.io/badge/PRs-welcome-38d591)

<img src="docs/screenshots/duet-chat.png" alt="Duet in the OpenDuets chat, turning a reminder request into a scheduled weekday routine" width="100%">

**Duet, your Chief of Staff, turns a sentence into a verified weekday reminder — and shows the work.**

</div>

> **Early software.** macOS and Windows builds are usable day to day; the Ubuntu desktop is a beta. A few capabilities
> are deliberately disabled where the platform safety boundary is not certified. See [Status](#status) before relying
> on it for anything important.

## What it is

OpenDuets is an open-source, local-first desktop app, server, and phone client for running a team of AI agents you
control. Every bot in the sidebar is a separate agent process with its own instructions, model, workspace, memory,
computer, and connected apps. You message them like contacts; they work, ask for approval when an action is
consequential, and report back in the same thread. Bots can also work together in shared channels, with **Duet** acting
as your personal assistant and Chief of Staff.

**Bring your own engine.** A bot runs on the Claude Code, Codex, or Grok CLI already installed and logged in on your
machine, or on 20+ other engines: Gemini, Antigravity, Cursor, OpenCode, Kimi, Qwen, Cline, Hermes, Droid, DeepSeek,
pi, any ACP-speaking CLI, and any OpenAI-compatible endpoint. Adding a provider is one file in
`server/drivers/`.

**Local first.** One harness server on `127.0.0.1` owns every agent process. Transcripts, keys, and events live in
`~/.openduets`, not a cloud account. The app holds no transports of its own: it sends typed commands over HTTP and
folds a single SSE event stream into state.

**Independent.** Not affiliated with, endorsed by, or associated with xAI, Meta, OpenAI, Anthropic, or Manus.

## Get OpenDuets

**Released builds** ([latest release](https://github.com/sabib360/openduets/releases/latest) ·
[openduets.com/download](https://openduets.com/download)) embed the harness server; no separate setup is required.

| Platform | Download | Install |
|---|---|---|
| **macOS** (Apple silicon) | [OpenDuets.dmg](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets.dmg) | Drag it to Applications and open it. Ad-hoc signed and not notarized — right-click → Open the first time. |
| **macOS** (Intel) | [OpenDuets-intel.dmg](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets-intel.dmg) | Same app, built for Intel Macs. Ad-hoc signed and not notarized — right-click → Open the first time. |
| **Windows** (x64) | [OpenDuets-setup.exe](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets-setup.exe) | One-click, per-user, no admin rights. The installer is **not code-signed yet**, so SmartScreen shows "unknown publisher": **More info → Run anyway**. |
| **Ubuntu 24.04** (x64) | [OpenDuets-amd64.deb](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets-amd64.deb) · [OpenDuets.AppImage](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets.AppImage) | Install the `.deb` with APT (recommended), or make the AppImage executable and run it. Beta; GNOME is the supported desktop. |

Any desktop build can also pair as a client to another Windows, macOS, or Ubuntu host over Tailscale; see
[desktop-to-desktop companion mode](docs/desktop-companion.md). iPhone and Android clients live in `ios/` and
`android/`.

<details>
<summary><b>Run from source</b></summary>

```sh
git clone https://github.com/sabib360/openduets && cd openduets
pnpm install

pnpm dev:server    # harness server → 127.0.0.1:8799
pnpm dev           # app → http://127.0.0.1:5199
pnpm dev:desktop   # Electron shell; keep the two commands above running
```

Requirements: **macOS, Windows, or Ubuntu 24.04 x64**, **Node 24+**, **pnpm**, and at least one agent CLI (such as
`claude`, `codex`, or `grok`) installed and logged in, or an API key / OpenAI-compatible endpoint.

**Package the desktop app:**

```sh
pnpm package:mac      # macOS: DMG + ZIP; requires Swift/Xcode tools
pnpm package:win      # Windows: installer + ZIP
pnpm package:linux    # Ubuntu x64: .deb + AppImage + verified CUA runtime
```

**Checks:**

```sh
pnpm typecheck        # app + server
pnpm test             # unit, driver, API, broker, and desktop capability tests
pnpm build            # typecheck + production build
pnpm check:electron   # syntax-check Electron main/preload files
```

</details>

## A team, not just a chat window

<img src="docs/screenshots/team-map.png" alt="Team map showing Duet as Chief of Staff handing work to Miso the bot" width="100%">

Duet is the generalist in front of your day. Specialist bots do the deep work: research, code, design, operations, a
particular client, or a single recurring job. The **Team map** shows who exists, which model each one runs on, and how
work flows between them.

- **Separate agents, shared context.** Each bot keeps its own transcript, instructions, workspace folder, memory,
  model, and voice.
- **Channels for context.** Work, personal, and each project keep their own transcript, shared instructions, working
  folder, responder rules, and roster without cloning bots.
- **Coordination built in.** Duet plans multi-step work, delegates through `coordinate_bots`, verifies results before
  calling work done, and sends a short daily brief.
- **Teams that travel.** Share a department or import a team from one Markdown file; Team Cloud adds shared rooms,
  roles, and an organization library.

## Build a bot that feels like yours

<img src="docs/screenshots/bot-identity.png" alt="New bot identity tab with avatar shape and expression controls" width="100%">

A bot is more than a model behind a text box. Every profile tab changes how the agent looks, thinks, remembers, and
acts:

| Tab | What you control |
|---|---|
| **Identity** | Starting role, avatar, shape, and expression |
| **Soul** | Instructions, personality, and boundaries |
| **Skills** | Learned skills, imported `SKILL.md` files, and slash commands |
| **Memory** | `MEMORY.md` plus per-topic notes |
| **Routines** | Schedules for unattended work |
| **Access** | Tools, files, apps, and computer access |
| **Model** | Engine and model, switchable mid-conversation |
| **Permissions** | Approval modes and per-action rules |
| **Voice & alerts** | Voice provider, spoken replies, voice notes, and notifications |

### Memory that compounds

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/bot-memory.png" alt="Bot memory editor showing MEMORY.md and topic notes">
      <br><sub><b>Per-bot memory.</b> A durable <code>MEMORY.md</code> and focused topic files the bot can reread.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/bot-skills.png" alt="Learned skills and custom command editor">
      <br><sub><b>Skills and commands.</b> Save a verified run as a skill, import one from GitHub or skills.sh, or teach a <code>/command</code>.</sub>
    </td>
  </tr>
</table>

Memory and skills belong to the bot, not the model. Swap engines and the agent still knows the project, the house
style, and the steps that worked last time.

## Work that runs on its own

<img src="docs/screenshots/bot-routines.png" alt="New bot routines tab with a create schedule action" width="100%">

A routine is a bot that keeps working after you close the window. Schedules run once, on selected weekdays, or every
5–1,440 minutes; webhooks, app events, watches, and saved workflows cover the rest
([`docs/routine-schedules.md`](docs/routine-schedules.md), [`docs/proactive-routines.md`](docs/proactive-routines.md)).

- **Schedules:** once, weekly, interval, or cron-style, with optional day and end-date restrictions.
- **Webhooks:** a dedicated receiver (`127.0.0.1:8800` by default) exposing `/health` and `/hooks/...`.
- **App events:** a long-polled event queue via Composio, so "when an email from Acme arrives" becomes a trigger.
- **Saved workflows:** replay a reviewed step sequence in one conversation ([`docs/workflows.md`](docs/workflows.md)).
- **Morning brief:** a short daily summary of what changed, what is due, and what needs you.

## Voice, both ways

<img src="docs/screenshots/bot-voice-and-alerts.png" alt="Voice and alerts settings with ElevenLabs, Fish Audio, Grok, system voices, and local Chatterbox" width="100%">

Give each bot a voice for calls and spoken replies. The choice belongs to the agent; a shared ElevenLabs key belongs
to the installation.

- **Providers:** ElevenLabs, Fish Audio, Grok (xAI), built-in system voices, or a local Chatterbox server.
- **Spoken replies and voice notes:** have answers read aloud as they arrive, even from another chat.
- **Take-turns calls and dictation:** talk to a bot, or dictate on-device into the composer and any app.
- **Stays local where it can:** on-device dictation uses Apple speech on macOS and bundled Whisper elsewhere.

## The rest of the toolbox

- **Approvals you control.** Shell commands, file edits, outbound sends, purchases, and questions surface as inline
  cards. A permission broker and an outbound hold turn risky actions into decisions
  ([`docs/approval-levels.md`](docs/approval-levels.md)).
- **A computer per bot.** A cloud Linux desktop, an isolated Local VM, a native Chromium browser, or the computer in
  front of you, with live screen preview and human takeover.
- **Connected apps.** A Composio project plus any MCP server you add. OAuth once and the tools are available to bots;
  the catalog is whichever apps your project exposes.
- **Many surfaces.** Electron desktop, web UI, iOS and Android companion clients, an installable phone web app,
  Telegram, WhatsApp Business Cloud (text), Slack triggers, a Chrome side panel, a stdio MCP server, and a headless
  `openduet` CLI.
- **Credentials the model never sees.** A sealed login vault, 1Password, and per-bot grants keep secrets out of the
  prompt.

## Ideas in, plans out

<img src="docs/screenshots/ideas.png" alt="Ideas page with a capture field and an empty idea list" width="100%">

**Ideas** is the scratchpad between thinking and doing. Capture a thought and the constraints around it on this
computer; when it is ready, promote it into the **Task planner** as a task you can schedule, assign, and track.
Nothing gets lost between the shower thought and the project board.

## Yours to control

<img src="docs/screenshots/settings-general.png" alt="Settings general page with advanced mode, account, and local profile" width="100%">

The app is yours to tune, and the defaults are deliberately quiet. **Advanced mode** reveals the builder controls —
usage and tokens, the inspector, and other technical surfaces — without deleting anything when it is off. Sign in with
Supabase to carry your profile and appearance across computers, or stay signed out and keep everything in a local
profile. Providers, capabilities, API keys, servers, logs, and bot desktops live in the same settings window.

## See it in action

**Product launch · 47 seconds**

<video src="assets/openduets-product-launch.mp4" controls muted playsinline width="100%"></video>

[Open the launch video](assets/openduets-product-launch.mp4)

**Quick tour · 24 seconds**

<video src="assets/openduets-demo.mp4" controls muted playsinline width="100%"></video>

[Open the quick tour](assets/openduets-demo.mp4)

## How OpenDuets compares

Products like **OpenAI dots**, **Meta Muse**, **Claude Duet**, and **OpenBot** offer personal AI agents that work
across apps and computers, typically as closed, cloud-hosted services tied to a single vendor's models. OpenDuets
brings the same core capabilities to a local-first, open-source architecture where you choose your own models and keep
your data on your own machine.

| Capability | OpenAI dots | Meta Muse | Claude Duet | OpenBot | OpenDuets |
|---|---|---|---|---|---|
| **Open source & local-first** | No (cloud-hosted) | No (cloud-hosted) | No (cloud-hosted) | Optional | **Yes (default; `~/.openduets`)** |
| **Model & engine choice** | GPT models | Meta models | Claude | Multi-engine | **20+ engines (Claude, Codex, Grok, Gemini, local, ACP)** |
| **Keep bot & memory across model switches** | — | — | — | Yes | **Yes (workspace, memory & history belong to the bot)** |
| **Control your own computer** | Connects laptop | — | — | Runs on your computer | **Windows, macOS, Ubuntu Xorg under one approval broker** |
| **Cloud / isolated VM & browser** | Cloud computer + browser | Secure VM + browser | VM + browser | Local or server | **Cloud computer, Local VM, native Chromium + takeover** |
| **Multi-agent teamwork** | Specialist dots | — | — | Roles, handoffs, shared files | **Channels, `coordinate_bots`, durable handoffs, Chief of Staff** |
| **Approval & safety controls** | Allow / approve / block rules | Approve emails & purchases | Approve sends, payments, deletes | Approval steps | **Per-action rules, permission modes, outbound hold, decision log** |
| **Proactive & scheduled work** | Background research | Goals | Morning brief, periodic checks | Reusable workflows | **Routines, webhooks, app events, watches, morning brief, workflows** |
| **Apps & connectors** | 4,000+ apps | Email, calendar, Instagram | 6,000+ connectors | Plugins | **Composio projects, custom MCP servers, Chrome side panel** |
| **Surfaces & chat channels** | ChatGPT apps, Slack, Teams | Mobile, desktop, web, WhatsApp | iOS, Android, web | iOS, Android, desktop, WhatsApp | **Electron, web, iOS, Android, phone web, Telegram, Slack, WhatsApp Business Cloud** |
| **Voice** | Voice calls | Voice mode | Typing or voice | — | **ElevenLabs, Fish Audio, Grok, system voices, local Whisper & Chatterbox** |
| **Credentials the model never sees** | Saved passwords | Sealed logins | Managed credentials | — | **Sealed login vault, 1Password, per-bot grants** |
| **Team multiplayer** | Specialist dots in a company | — | — | Invite teammates, shared channels | **Team Cloud, shared rooms, owner & member roles** |

> For a detailed feature-by-feature breakdown—including honest gaps such as personal QR-linked WhatsApp, Microsoft
> Teams, and commercial checkout rails (Shop Pay, PayPal, Link)—see
> [`docs/four-product-parity.md`](docs/four-product-parity.md).

## Engines

The driver registry in `server/drivers/` is the whole provider layer. It covers local agent CLIs over stream-JSON,
JSON-RPC, and ACP; dedicated API drivers; and an OpenAI-compatible runtime for OpenRouter, Fireworks AI, DeepSeek,
Cline, named gateways, and local inference servers. A full inventory with tests is in
[`docs/provider-ecosystem-audit.md`](docs/provider-ecosystem-audit.md).

| How you authenticate | Examples |
|---|---|
| Existing CLI login | Claude Code, Codex, Cursor, OpenCode, Kimi, Qwen, Cline, Hermes, Droid, pi |
| Device or browser auth | Codex, Grok CLI, Antigravity, ChatGPT-plan auth, MCP OAuth |
| API key | Anthropic, OpenAI, xAI, Gemini, Mistral, Cerebras, Groq, Meta, MiniMax, DeepSeek |
| Your own endpoint | Any ACP-speaking CLI, any OpenAI-compatible server |

No code is needed for custom engines: point a driver at a versioned binary or wrapper in **Settings → Engines**
([`docs/custom-engines.md`](docs/custom-engines.md)). Custom MCP tool servers need no code either
([`docs/custom-mcp-servers.md`](docs/custom-mcp-servers.md)).

## Architecture

| Layer | Where | What it does |
|---|---|---|
| Drivers | `server/drivers/` | One per provider. Unknown drivers degrade to "unavailable"; they never crash the fleet. |
| Harness | `server/harness/` | Registry (configs → live instances) and the fan-in event bus every client folds. |
| API | `server/index.ts` | Bots, turns, approvals, model catalog, computer lifecycle, connectors, config — HTTP + SSE. |
| Voice | `server/tts/` | ElevenLabs, Fish Audio, Grok (xAI), system voices, or local Chatterbox. Cloud keys stay on the harness. |
| App | `src/` | Server-backed store and one reducer; no client-side transports. |
| Desktop | `electron/` | macOS, Windows, and Ubuntu shells with an embedded harness and platform capabilities. |

The driver contract lives in `server/contracts.ts`: adding a provider is one file plus a one-line registration.

## Platform support

| Capability | macOS | Windows x64 | Ubuntu 24.04 Xorg | Ubuntu 24.04 Wayland |
|---|---|---|---|---|
| Packaged app, embedded harness, local agent CLIs | Supported | Supported | Beta | Beta |
| Composio and Boat/cloud computers | Supported | Supported | Beta | Beta |
| Explicit preview-only local screen capture | Supported | Supported | Beta | Beta |
| Bot control of this computer | Supported | Supported, explicit opt-in | Beta, explicit opt-in | Disabled: Wayland safety gate |
| Voice dictation and take-turns calls | Supported, on-device (Apple speech) | On-device (bundled Whisper) | On-device (bundled Whisper) | On-device (bundled Whisper) |

Windows has no separate system grant to approve: the bot's computer selection, approval level, and permissions are
the whole opt-in, and the Windows secure desktop (UAC, lock screen) stays out of reach by design. Windows can also
start with your session, hidden in the notification area, so schedules and incoming messages keep running after a
restart. See the [Windows guide](docs/windows-desktop.md) and the [Ubuntu Desktop guide](docs/linux-desktop.md).

## Automation & external orchestration

- **Schedules:** run once, on selected weekdays, or every 5–1,440 minutes
  ([`docs/routine-schedules.md`](docs/routine-schedules.md),
  [`docs/proactive-routines.md`](docs/proactive-routines.md)).
- **Webhooks:** dedicated receiver (`127.0.0.1:8800` by default) exposing `/health` and `/hooks/...`.
- **App events:** long-polled event queue via Composio ([`docs/composio.md`](docs/composio.md)).
- **Saved workflows:** replay a reviewed step sequence in one conversation
  ([`docs/workflows.md`](docs/workflows.md)).
- **MCP server:** `pnpm mcp` starts a stdio MCP server for Claude Desktop, Cursor, and similar clients
  ([`docs/mcp-server.md`](docs/mcp-server.md)).
- **Headless CLI:** `pnpm omb` drives a running workspace without a screen
  ([`docs/headless-cli.md`](docs/headless-cli.md)).

## Repository layout

| Path | What lives there |
|---|---|
| [`.claude/skills`](.claude/skills) | Project skills that guide agent-assisted verification and Windows releases. |
| [`.env.example`](.env.example) | Environment template for Compose and self-hosted deployments. |
| [`.gitignore`](.gitignore) | Build output, dependencies, secrets, and local artifacts kept out of Git. |
| [`LICENSE`](LICENSE) | Apache License 2.0. |
| [`README.md`](README.md) | This overview. |
| [`package.json`](package.json) | Workspace scripts for development, tests, builds, and packaging. |
| [`.github`](.github) | CI, packaging, release workflows, and issue and pull-request templates. |
| [`assets`](assets) | Product launch and quick-tour videos used by this README. |
| [`docs`](docs) | Setup, self-hosting, computer use, verification, and feature references. |
| [`evals`](evals) | Golden scenarios, providers, scorers, runners, and evaluation reports. |
| [`scripts`](scripts) | Build, packaging, release, model-catalog, and maintenance scripts. |

The harness, app, and desktop shell are described in [Architecture](#architecture).

## Documentation

| Topic | Covers |
|---|---|
| [Setup guide](docs/cli-onboarding.md) | Terminal install, account choices, phone pairing |
| [Self-hosting](docs/self-hosting.md) | Docker, VPS, Tailscale, managed tunnel |
| [Computer use](docs/computer-use-integration.md) | Cloud, Local VM, embedded browser, host control |
| [Windows desktop](docs/windows-desktop.md) | Embedded CUA driver, tray mode, start-at-login, limits |
| [Approval levels](docs/approval-levels.md) | Permission modes, outbound hold, decision log |
| [Voice mode](docs/voice-mode.md) | Speech synthesis, calls, dictation, known gaps |
| [Team sharing](docs/team-sharing.md) | Departments, presets, portable team files |
| Chrome side panel | Pair `browser-extension` with the app and send a page to a bot |
| [WhatsApp channel](docs/whatsapp.md) | Business Cloud setup, paired numbers, delivery limits |
| [Feature audit](docs/four-product-parity.md) | Comparison with OpenAI dots, Meta Muse, Claude Duet, and OpenBot |

## Status

The core loop works end to end: message → agent → streamed reply → tools → approvals → computer use. macOS and
Windows have released builds; Ubuntu remains a beta.

Known limits:

- Hosted and mobile connectivity is still being built; pairing covers the common cases but is not finished.
- The Windows installer is not code-signed. The Linux package is a beta; Wayland host control is disabled while the
  safety gate is unresolved.
- A personal WhatsApp account is not linked; the native channel uses the WhatsApp Business Cloud API. Microsoft Teams
  has no dedicated channel.
- Cloud computers depend on Boat, a paid third-party service, and connected apps depend on a Composio project.
- Local host control is certified per platform and is intentionally fail-closed; it does not guarantee arbitrary input
  works in every application.

## Privacy

Usage analytics are **off by default** and anonymous. See [`docs/analytics.md`](docs/analytics.md) for the exact events
and properties. Transcripts, keys, and events stay in `~/.openduets` unless you enable a cloud computer, connected
apps, hosted voice, or Team Cloud.

## Contributing

Contributions are welcome. Keep `pnpm typecheck && pnpm test` green and add tests for server changes. Start with
`CONTRIBUTING.md`.

## License

[Apache License 2.0](LICENSE) © 2026 OpenDuets contributors, except `enterprise/`, which is source-available under its
own license. See `LICENSING.md` for details.

Packaged Cua Driver components retain their upstream notices, license texts, and SBOM in `third_party/cua-driver/`.
