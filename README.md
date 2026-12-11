<div align="center">

# OpenDuets

**A local-first chat app where every conversation is a real AI agent.**

[Website](https://www.openduet.com) · [Download](https://www.openduet.com/download) · [Releases](https://github.com/sabib360/openduets/releases/latest) · [Architecture](ARCHITECTURE.md) · [Privacy](PRIVACY.md) · [Security](SECURITY.md)

![License](https://img.shields.io/badge/license-Apache--2.0-1084fe)
![Platforms](https://img.shields.io/badge/platform-macOS%20%C2%B7%20Windows%20%C2%B7%20Ubuntu-2b2e3a)
[![Release](https://img.shields.io/github/v/release/sabib360/openduets?label=release&color=1084fe&cacheSeconds=300)](https://github.com/sabib360/openduets/releases/latest)

</div>

> **This repository is the public home for documentation and release downloads.** The application's source code is not
> published here, so links below point at this repository's docs, the website, or release assets.

<img src="docs/screenshots/hero.png" alt="OpenDuets chat app with a roster of AI bots" width="100%">

> **Early software.** macOS and Windows builds are usable day to day; the Ubuntu desktop is a beta. A few capabilities
> are deliberately disabled where the platform safety boundary is not certified. See [Status](#status) before relying
> on it for anything important.

## What it is

OpenDuets is a desktop app, server, and phone client for running a team of agents you control. Each bot in the
sidebar is a separate agent process with its own instructions, model, workspace, memory, computer, and connected
apps. You message them like contacts; they work, ask for approval when an action is consequential, and report back in
the same thread. Bots can also work together in shared channels.

**Bring your own engine.** A bot runs on the Claude Code, Codex, or Grok CLI already installed and logged in on your
machine, or on 20+ other engines: Gemini, Antigravity, Cursor, OpenCode, Kimi, Qwen, Cline, Hermes, Droid, DeepSeek,
pi, any ACP-speaking CLI, and any OpenAI-compatible endpoint.

**Local first.** One harness server on `127.0.0.1` owns every agent process. Transcripts, keys, and events live in
`~/.openduets`, not a cloud account. The app holds no transports of its own: it sends typed commands over HTTP and
folds a single event stream into state. [ARCHITECTURE.md](ARCHITECTURE.md) describes the shape at a high level.

**Independent.** Not affiliated with, endorsed by, or associated with xAI, Meta, OpenAI, or Manus.

## What you get

- **One agent per chat.** Per-bot instructions, model, avatar, workspace folder, memory, skills, and voice. Switch a
  bot's model mid-conversation.
- **Channels for context.** Work, personal, and each project keep their own transcript, shared instructions, working
  folder, responder rules, and roster without cloning bots.
- **Approvals you control.** Shell commands, file edits, outbound sends, purchases, and questions surface as inline
  cards. Risky actions become decisions you make.
- **A computer per bot.** A cloud Linux desktop, an isolated Local VM, a native Chromium, or the computer in front of
  you, with live screen preview and human takeover.
- **Connected apps.** A Composio project plus any MCP server you add. Authorize once and the tools are available to
  bots; the catalog is whichever apps your project exposes.
- **Automation that runs unattended.** Routines on once/weekly/interval schedules, webhooks, app events ("when an email
  from Acme arrives"), watches, saved multi-step workflows, and a morning brief.
- **Voice both ways.** Spoken replies and take-turns calls through ElevenLabs, Fish Audio, Grok (xAI), built-in system
  voices, or a local Chatterbox server; on-device dictation in the composer and into any app.
- **Memory and skills.** Per-bot and team memory, style memory, and a skills library the bot can extend.
- **Teams.** Share a department or import a team from one Markdown file; Team Cloud adds shared rooms, roles, and an
  organization library.
- **Many surfaces.** Electron desktop, web UI, iOS and Android companion clients, installable phone web app, Telegram,
  WhatsApp Business Cloud (text), Slack triggers, a Chrome side panel, and an MCP server.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/model-picker.png" alt="Per-bot model picker"><br><sub>A model from any configured engine, per bot.</sub></td>
<td width="50%" valign="top"><img src="docs/screenshots/computer-panel.png" alt="Computer panel with live preview"><br><sub>The bot's computer, with live preview and takeover.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/approval-card.png" alt="Approval and question cards"><br><sub>Consequential actions become cards you approve.</sub></td>
<td width="50%" valign="top"><img src="docs/screenshots/marketplace.png" alt="Connected apps marketplace"><br><sub>Connected apps, shared across bots.</sub></td>
</tr>
</table>

## Download

Released builds ([latest release](https://github.com/sabib360/openduets/releases/latest)) embed the harness server; no
separate setup is required.

| Platform | Download | Install |
|---|---|---|
| **macOS** (Apple silicon) | [OpenDuets.dmg](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets.dmg) | Drag it to Applications and open it. Signed and notarized. |
| **macOS** (Intel) | [OpenDuets-intel.dmg](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets-intel.dmg) | Same app, built for Intel Macs. Signed and notarized. |
| **Windows** (x64) | [OpenDuets-setup.exe](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets-setup.exe) | One-click, per-user, no admin rights. The installer is **not code-signed yet**, so SmartScreen shows "unknown publisher": **More info → Run anyway**. |
| **Ubuntu 24.04** (x64) | [OpenDuets-amd64.deb](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets-amd64.deb) · [OpenDuets.AppImage](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets.AppImage) | Install the `.deb` with APT (recommended), or make the AppImage executable and run it. Beta; GNOME is the supported desktop. |

Requirements once installed: an agent CLI — [`claude`](https://claude.com/claude-code),
[`codex`](https://github.com/openai/codex), or [`grok`](https://x.ai/cli) — installed and logged in. Detected engines
appear in the model picker automatically. Any desktop build can also pair as a client to another Windows, macOS, or
Ubuntu host over Tailscale.

## Engines

| How you authenticate | Examples |
|---|---|
| Existing CLI login | Claude Code, Codex, Cursor, OpenCode, Kimi, Qwen, Cline, Hermes, Droid, pi |
| Device or browser auth | Codex, Grok CLI, Antigravity, ChatGPT-plan auth, MCP OAuth |
| API key | Anthropic, OpenAI, xAI, Gemini, Mistral, Cerebras, Groq, Meta, MiniMax, DeepSeek |
| Your own endpoint | Any ACP-speaking CLI, any OpenAI-compatible server |

Custom engines and custom MCP tool servers are configured in the app, without writing code.

## How it works

Two processes. The app holds no transports of its own — it sends typed commands over HTTP and folds one event stream
into state. The harness server owns every agent process and normalizes each provider's native protocol into one event
stream. See [ARCHITECTURE.md](ARCHITECTURE.md) for the boundaries and the local data layout.

```mermaid
flowchart LR
    subgraph app ["App — React + Tailwind (5199)"]
        UI[Chat UI · model picker · computer panel]
    end
    subgraph server ["Harness server (127.0.0.1:8799)"]
        REG[Driver registry] --> BUS[Event bus → SSE]
        BROKER[Permission broker]
    end
    subgraph agents ["Agents on your computer"]
        CL[claude CLI]
        CX[codex CLI]
        GR[grok CLI]
    end
    UI -- "HTTP commands" --> server
    BUS -- "one SSE stream" --> UI
    REG --> CL & CX & GR
    CL & CX & GR -- "permission requests" --> BROKER
    server -- "Boat API" --> BOAT[("Cloud computer<br/>boat.dev")]
    server -- "Composio Session" --> APPS[("Gmail · Slack · GitHub · …")]
```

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
restart. The Linux preview is user-initiated and never enables local bot control or Auto routing. On Xorg the bundled
automation runtime starts only after explicit opt-in; on Wayland the app never starts it.

## Truly optional services

Local chat works without any of these. Paste a key once in **App Settings → Connections** to enable an integration.

| Credential | Enables | Where to get it |
|---|---|---|
| Composio project key (`ak_…`) | Gmail, GitHub, Slack, Notion, Linear, and other apps | [Composio](https://composio.dev) |
| Boat API key | An isolated remote Linux computer with a desktop and terminal | [Boat API keys](https://docs.boat.dev/api-keys) |
| ElevenLabs key | Spoken replies and calls | [ElevenLabs API keys](https://elevenlabs.io/app/settings/api-keys) |
| Fish Audio key | Spoken replies and calls with Fish voices | [Fish Audio API keys](https://fish.audio/app/api-keys/) |

Composio and Boat are third-party services with their own accounts and terms. Boat is paid after its trial, and a
cloud computer may incur charges. Hosted voice needs a key; built-in system voices and local Chatterbox need none.
[PRIVACY.md](PRIVACY.md) lists what each integration sends and what stays on your computer.

## Automation

A trigger is "when something happens, a bot does something". Ask a bot for it in chat and it creates the trigger with
a live card (Edit, Pause, Undo), or use **Triggers**, first in the sidebar, for the calendar and run history.

- **Schedules** run once, on selected weekdays, or at intervals, using the bot's model/computer or the Cloud VM
  runner. An occurrence is skipped while the previous run is still active, so slow work cannot build an unbounded
  queue.
- **Webhooks** listen on a dedicated receiver (`127.0.0.1:8800` by default, or one port above `OMB_PORT`;
  `OMB_WEBHOOK_PORT` to change). The secret is shown once; bearer authentication is recommended. The receiver exposes
  only `/health` and `/hooks/...`.
- **App events** start a bot when a connected app does something. Composio delivers to OpenDuets' connected-apps
  service and the desktop long-polls the queue, so no public address is needed and events wait while the app is
  closed.
- **Saved workflows** replay a reviewed step sequence in one conversation, with a confirm gate and run history.

OpenDuets must be running to accept a webhook. When the included connected-apps service is configured, the trigger's
address is that service instead, so deliveries wait in its queue (up to 7 days) and need no public address.

## Orchestrate from outside

The desktop app includes a local stdio MCP server for external clients such as Claude Desktop and Cursor. It exposes a
bounded team control plane: inspect bots and channels, read and search compact transcript pages, create and configure
bots/channels/tasks, send work, wait for completion, switch models, and interrupt turns. It does not expose approvals,
deletion, arbitrary settings, credentials, or computer lifecycle. Those stay in the human-facing app.

## Documentation

| Document | Covers |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Processes, trust boundaries, and the local data layout — no internal control logic |
| [PRIVACY.md](PRIVACY.md) | What stays local, what optional integrations send, and how analytics works |
| [SECURITY.md](SECURITY.md) | How to report a vulnerability, supported versions, and the security model |

## Status

The loop works end to end: message → agent → streamed reply → tools → approvals → computer use. macOS and Windows
have released builds; Ubuntu remains a beta. The product also includes bot control of Windows PCs, a native WhatsApp
Business Cloud channel, reusable workflows, and a Chrome side panel that pairs with the running app.

Known limits, in plain terms:

- Hosted and mobile connectivity is still being built; pairing covers the common cases but is not finished.
- The Windows installer is not code-signed. The Linux package is a beta; Wayland host control is disabled while the
  safety gate is unresolved.
- A personal WhatsApp account is not linked. The native channel uses the supported Business Cloud API and a business
  number. Microsoft Teams has no dedicated channel.
- Cloud computers depend on Boat, a paid third-party service, and connected apps depend on a Composio project.
- Payment rails (card issuing, Shop Pay, PayPal, Link) are not implemented; the one-time-card fill is a scaffold.
- Local host control is certified per platform and is intentionally fail-closed. It is not a guarantee that arbitrary
  input works in every application.

## Privacy and security

Usage analytics are **off by default** and anonymous: product events and a once-a-day count of what is set up, never
keys, names, addresses, or conversations. Turn them on or off in **Settings → General → Usage analytics**. See
[PRIVACY.md](PRIVACY.md) for the full description.

Report vulnerabilities through this repository's private advisory flow described in [SECURITY.md](SECURITY.md), not a
public issue.

## Feedback

Bugs and feature requests are welcome in [Issues](https://github.com/sabib360/openduets/issues). Diagnostic exports
from Settings exclude keys and conversations, so they are safe to attach.

## Support the project

OpenDuets is free to use. If it does real work for you, you can
[support development through GitHub Sponsors](https://github.com/sponsors/sabib360) with a one-time or monthly
contribution.

## License

The OpenDuets application is distributed under the [Apache License 2.0](LICENSE). Bundled third-party components keep
their own licenses, which ship with the app. Product names such as Grok, Meta Muse, ChatGPT, and Claude are trademarks
of their respective owners. OpenDuets is an independent project and is not affiliated with or endorsed by any of them.
