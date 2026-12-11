# Architecture

This page describes how OpenDuets is put together at a level useful to users, operators, and security reviewers. It
does not document internal control logic, and the application source is not published in this repository.

## Shape

OpenDuets is local-first. The desktop app embeds a small harness server that owns every agent process, and the user
interface is a client of that server over loopback. There is no OpenDuets account in the middle and no relay service
required for local use.

```text
┌──────────────────────────────────────────────────────────────┐
│ Desktop app (Electron)                                       │
│                                                              │
│  ┌────────────────────────┐      ┌────────────────────────┐  │
│  │ Chat UI (React)        │ HTTP │ Harness server         │  │
│  │ · bot roster           │─────▶│ · agent processes      │  │
│  │ · approvals            │◀─────│ · one event stream     │  │
│  │ · computer panel       │ SSE  │ · permission broker    │  │
│  └────────────────────────┘      └───────────┬────────────┘  │
│                                              │               │
└──────────────────────────────────────────────┼───────────────┘
                                               │
                    ┌──────────────────────────┼──────────────────────────┐
                    │                          │                          │
              ┌─────▼─────┐            ┌───────▼───────┐          ┌───────▼───────┐
              │ Agent CLI │            │ Model API     │          │ Optional      │
              │ (vendor)  │            │ (vendor)      │          │ services      │
              └───────────┘            └───────────────┘          └───────────────┘
```

## Components

**Desktop app.** An Electron shell for macOS, Windows, and Ubuntu that hosts the chat interface, the embedded harness,
and the platform capabilities the person has enabled. The interface holds no transports of its own: it sends typed
commands over HTTP and folds one server-sent event stream into state.

**Harness server.** A plain Node process bound to `127.0.0.1` (port `8799` by default). It starts and stops agent
processes, normalizes each provider's native protocol into one event stream, and exposes the API the app and paired
clients use. It also runs the permission broker, which turns requests that need a decision into cards in the
conversation.

**Agent processes.** Each bot maps to an engine. The engine is either a vendor CLI already installed and logged in on
the machine (for example Claude Code, Codex, or Grok) or an authenticated API or compatible endpoint. Engines are
interchangeable per bot; the conversation, workspace, and memory belong to the bot, not to the engine.

**Optional services.** Cloud computers, connected apps, hosted voices, Team Cloud, and phone pairing are off until the
person configures them. They are always outbound connections from the local harness or the app; nothing requires an
inbound public address for local use.

**Webhook receiver.** Automation webhooks use a separate listener (port `8800` by default). It exposes only a health
endpoint and secret webhook paths, never the broader application API.

**Companion clients.** The iOS and Android apps and the phone web app are thin clients for a paired computer. Pairing
issues a device credential with a narrow route allowlist; the computer keeps the bots, transcripts, and files.

## Turning a message into work

1. The app sends a message for a bot.
2. The harness starts or resumes that bot's engine with the bot's instructions, workspace, and context.
3. The engine streams text and tool activity back. The harness normalizes the events and forwards them to every
   connected client.
4. Actions that need a decision become approval or question cards. The response goes back to the same agent turn.
5. The transcript is written to local storage as the turn progresses, so reconnecting clients can catch up.

## Local data

All application state lives in `~/.openduets` (or the directory chosen with `OMB_DATA_DIR`):

- `config.json` — application settings and credentials, written privately (`0600` on Unix).
- transcripts and bot state — conversations, bot profiles, memory, skills, and tasks.
- `events/` — per-thread event logs used for replay and diagnostics.
- workspaces and files — bot working folders and generated artifacts.

Deleting that directory removes the local installation's data. Optional services keep their own copies under their
own terms.

## Trust boundaries

- **Loopback first.** The harness listens on `127.0.0.1`. Remote access is opt-in: a paired client, a managed tunnel,
  Tailscale, or a self-hosted reverse proxy.
- **Explicit pairing.** Remote devices pair with a short code and hold a device credential that can be revoked in the
  app.
- **Approvals.** Consequential actions are gated by the bot's approval level and by the permission broker. Host
  computer control is separately opt-in per platform.
- **Optional host control.** macOS, Windows, and Ubuntu Xorg can expose the local computer after explicit opt-in.
  Ubuntu Wayland remains disabled while its safety gate is unresolved.
- **Third-party services.** Cloud computers, connected apps, hosted voice, and Team Cloud are separate processors.
  Their access is visible in settings and can be revoked.
- **Updates.** Desktop builds ship with the harness and native runtime they use; the installed app does not download
  or self-update native automation code at runtime.

## Deployment shapes

- **Desktop, all in one.** The common case: the app starts the harness and agent processes on the same computer.
- **Self-hosted server.** The same harness runs headless on a VPS or always-on computer, with a browser client. This
  is for people who want one workspace reachable from several devices.
- **Paired client.** A desktop, phone, or browser client connects to another host over an approved route.

## Scope

This repository documents the product and distributes releases. It intentionally does not include the source tree,
internal APIs, database schemas, or automation control logic. Questions about the design that are not answered here
can be raised in [Issues](https://github.com/sabib360/openduets/issues).
