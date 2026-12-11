<div align="center">

# OpenDuets

**Your own team of AI agents, in a chat app that runs on your computer.**

[Website](https://www.openduet.com) · [Download](https://www.openduet.com/download) · [Releases](https://github.com/sabib360/openduets/releases/latest) · [Documentation](#documentation)

![License](https://img.shields.io/badge/license-Apache--2.0-1084fe)
![Platforms](https://img.shields.io/badge/platform-macOS%20%C2%B7%20Windows%20%C2%B7%20Ubuntu-2b2e3a)
[![Release](https://img.shields.io/github/v/release/sabib360/openduets?label=release&color=1084fe&cacheSeconds=300)](https://github.com/sabib360/openduets/releases/latest)

</div>

> **This repository hosts documentation and release downloads.** The application's source code is not published here.

## About

OpenDuets is a desktop app, server, and phone client for running a team of agents you control. Each bot is a separate
agent process with its own instructions, model, workspace, memory, computer, and connected apps. You message them like
contacts; they work, ask for approval when an action is consequential, and report back in the same thread. Bots can
work together in shared channels.

**Bring your own engine.** A bot runs on the Claude Code, Codex, or Grok CLI already installed and logged in on your
machine, or on 20+ other engines: Gemini, Antigravity, Cursor, OpenCode, Kimi, Qwen, Cline, Hermes, Droid, DeepSeek,
pi, any ACP-speaking CLI, and any OpenAI-compatible endpoint.

**Local first.** One harness server on `127.0.0.1` owns every agent process. Transcripts, keys, and events live in
`~/.openduets`, not a cloud account. Optional services are outbound and off until you configure them.

**Independent.** Not affiliated with, endorsed by, or associated with xAI, Meta, OpenAI, or Manus.

## Highlights

- **One agent per chat.** Per-bot instructions, model, avatar, workspace folder, memory, skills, and voice. Switch a
  bot's model mid-conversation.
- **Channels for context.** Keep work, personal, and each project in separate transcripts with their own roster and
  shared instructions.
- **Approvals you control.** Shell commands, file edits, outbound sends, purchases, and questions surface as inline
  cards; consequential actions wait for your decision.
- **A computer per bot.** A cloud Linux desktop, an isolated Local VM, a native Chromium, or the computer in front of
  you, with live preview and human takeover.
- **Connected apps.** A Composio project plus any MCP server you add, so bots can use Gmail, GitHub, Slack, Notion,
  Linear, and other tools.
- **Unattended automation.** Schedules, webhooks, app events, watches, saved workflows, and a morning brief.
- **Voice both ways.** Spoken replies and take-turns calls through ElevenLabs, Fish Audio, Grok (xAI), built-in system
  voices, or a local Chatterbox server, plus on-device dictation.
- **Memory and skills.** Per-bot and team memory, style memory, and a skills library the bot can extend.
- **Teams.** Share a department or import a team from one Markdown file; Team Cloud adds shared rooms and roles.
- **Many surfaces.** Electron desktop, web UI, iOS and Android companion clients, phone web app, Telegram, WhatsApp
  Business Cloud (text), Slack triggers, a Chrome side panel, and an MCP server.

## Download

Released builds embed the harness server; no separate setup is required.

| Platform | Download | Notes |
|---|---|---|
| **macOS** (Apple silicon) | [OpenDuets.dmg](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets.dmg) | Signed and notarized. Drag to Applications and open. |
| **macOS** (Intel) | [OpenDuets-intel.dmg](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets-intel.dmg) | Same app, built for Intel Macs. |
| **Windows** (x64) | [OpenDuets-setup.exe](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets-setup.exe) | Per-user, no admin rights. Not code-signed yet: SmartScreen shows "unknown publisher", so choose **More info → Run anyway**. |
| **Ubuntu 24.04** (x64) | [OpenDuets-amd64.deb](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets-amd64.deb) · [OpenDuets.AppImage](https://github.com/sabib360/openduets/releases/latest/download/OpenDuets.AppImage) | Beta; GNOME is the supported desktop. Install the `.deb` with APT, or run the AppImage. |

You also need one agent CLI installed and logged in: [`claude`](https://claude.com/claude-code),
[`codex`](https://github.com/openai/codex), or [`grok`](https://x.ai/cli). Detected engines appear in the model picker
automatically.

## Documentation

| Document | Covers |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Processes, trust boundaries, and the local data layout |
| [PRIVACY.md](PRIVACY.md) | What stays local, what optional integrations send, and how analytics works |
| [SECURITY.md](SECURITY.md) | How to report a vulnerability, supported versions, and the security model |
| [LICENSE](LICENSE) | Apache License 2.0 |

## Status

The loop works end to end: message → agent → streamed reply → tools → approvals → computer use. macOS and Windows
have released builds; Ubuntu remains a beta.

Known limits:

- Hosted and mobile connectivity is still being built.
- The Windows installer is not code-signed; the Ubuntu package is a beta and Wayland host control is disabled.
- A personal WhatsApp account is not linked; the native channel uses the Business Cloud API and a business number.
- Cloud computers depend on Boat, a paid third-party service; connected apps depend on a Composio project.
- Local host control is certified per platform and intentionally fail-closed.

## Privacy and security

Usage analytics are **off by default** and anonymous; they never include keys, names, addresses, or conversations.
Turn them on or off in **Settings → General → Usage analytics**. [PRIVACY.md](PRIVACY.md) explains every category.

Report vulnerabilities through this repository's private advisory flow, described in [SECURITY.md](SECURITY.md), not
a public issue.

## Feedback and support

- Bugs and feature requests: [Issues](https://github.com/sabib360/openduets/issues).
- Diagnostics exported from Settings exclude keys and conversations and are safe to attach.
- Development is supported through [GitHub Sponsors](https://github.com/sponsors/sabib360).

## License

The OpenDuets application is distributed under the [Apache License 2.0](LICENSE). Bundled third-party components keep
their own licenses, which ship with the app. Product names such as Grok, Meta Muse, ChatGPT, and Claude are trademarks
of their respective owners. OpenDuets is an independent project and is not affiliated with or endorsed by any of them.
