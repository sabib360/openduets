<div align="center">

# OpenDuets

**Human-like personal AI assistant for desktop, workflows and computer control.**

[Website](https://www.openduet.com) · [Download](https://www.openduet.com/download) · [Releases](https://github.com/sabib360/openduets/releases/latest) · [Architecture](ARCHITECTURE.md) · [Privacy](PRIVACY.md) · [Security](SECURITY.md)

</div>

> This repository is the public showcase for OpenDuets: project overview, documentation, and release downloads. The
> application source, server internals, and host-control implementation are not published here.

OpenDuets is a desktop-first AI assistant built for local-first workflows, visual screen context, multi-channel
communication, and controlled host automation. Each bot in the chat app is a real agent with its own instructions,
model, workspace, memory, computer, and connected apps. It keeps sensitive state and control routines out of the
public tree while still shipping a usable desktop product.

---

## Core capabilities

### 1. Desktop assistant and floating top-bar mode

- **Floating top bar and screen overlay.** A quick access bar stays available without taking over the workspace, and a
  click-through overlay shows what a bot is doing on screen — click pulses, drag trails, typing, and the region a
  vision read focused on.
- **Voice and audio loop.** Dictation for the composer and into other apps, plus text-to-speech replies and take-turns
  calls, so a bot can be used hands-free.
- **Precision-first verification.** Higher-impact actions are broken into visible steps with a confirmation gate, and
  the result of each step is reported before the run is treated as done.

### 2. Computer use and host control

- **Windows host and browser integration.** Bots can drive the desktop, browser panels, and multi-step workflows on
  Windows, macOS, and Ubuntu Xorg, under explicit approval and with sensitive automation internals kept private.
- **Local-first execution.** Transcripts, keys, and events live in `~/.openduets`; the harness listens on loopback and
  remote access is opt-in.

### 3. Channels, workflows, and extensibility

- **Multi-channel and workflow automation.** Messaging channels such as the native WhatsApp Business Cloud channel,
  Telegram, and Slack triggers, plus schedules, webhooks, app events, and reusable workflows.
- **Account and sync architecture.** Optional sign-in and profile sync with session management and a configurable web
  endpoint; no account is required for local use.

---

## Repository structure and source visibility

- **Public showcase (`sabib360/openduets`).** Project overview, documentation, and release downloads, without
  exposing private server, agent, or host-control implementation details.
- **Private source and releases.** The core implementation and internal tooling are maintained in a private
  repository; packaged builds and changelogs are distributed through this repository's
  [Releases](https://github.com/sabib360/openduets/releases).

## Documentation

| Document | Covers |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Processes, trust boundaries, and the local data layout |
| [PRIVACY.md](PRIVACY.md) | What stays local, what optional integrations send, and how analytics works |
| [SECURITY.md](SECURITY.md) | How to report a vulnerability, supported versions, and the security model |
| [LICENSE](LICENSE) | Apache License 2.0 |

## Privacy and security principles

- **Least exposure.** Sensitive control routines, credentials, and internal service endpoints are excluded from the
  public repository.
- **User transparency.** Documented capabilities are separated from private implementation details, so it is clear
  what is public and what is not.
- **Responsible automation.** User oversight stays central during screen, browser, and host actions.
- **Quiet by default.** Usage analytics are off until enabled; diagnostic exports exclude keys and conversations.

Report vulnerabilities through the private advisory flow described in [SECURITY.md](SECURITY.md), not a public issue.

---

## Links and releases

- **Website:** [www.openduet.com](https://www.openduet.com)
- **Download:** [www.openduet.com/download](https://www.openduet.com/download)
- **Releases and changelogs:** [github.com/sabib360/openduets/releases](https://github.com/sabib360/openduets/releases)
- **Issues:** [github.com/sabib360/openduets/issues](https://github.com/sabib360/openduets/issues)
- **Support development:** [GitHub Sponsors](https://github.com/sponsors/sabib360)

Product names such as Grok, Meta Muse, ChatGPT, and Claude are trademarks of their respective owners. OpenDuets is an
independent project and is not affiliated with or endorsed by any of them.
