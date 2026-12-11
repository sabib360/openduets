# Privacy

OpenDuets is local-first by default. This page explains what stays on your computer, what leaves it, and how to
control both.

## Summary

- **No account is required.** Local chat works without signing in to anything.
- **Your data lives on your computer.** Transcripts, bot profiles, memory, workspaces, and credentials are stored in
  `~/.openduets`.
- **Optional services are opt-in.** Model providers see the prompts needed to answer; cloud computers, connected apps,
  hosted voice, and Team Cloud only receive data after you configure them.
- **Analytics are off by default.** Nothing is sent until you turn them on.

## What stays on your computer

- Conversations and message history.
- Bot instructions, profiles, memory, skills, and settings.
- API keys and provider credentials in `config.json`, written privately (`0600` on Unix). They are stored as
  plaintext, not encrypted.
- Working folders, generated files, and screenshots.
- Event logs used for replay and diagnostics.

Removing `~/.openduets` removes this local data. If you use a self-hosted server, the same data lives on that server
instead.

## What leaves your computer, and when

| Destination | What is sent | When |
|---|---|---|
| Your model provider | Prompts, conversation context, tool results, and images needed for the turn | Whenever a bot uses that engine. This is inherent to using a hosted model. |
| A local agent CLI | The same turn data | Whenever you use a CLI engine; that CLI then talks to its provider under its own terms. |
| Composio | Connected-app requests and the data needed to perform them | Only after you connect a Composio project and authorize an app. |
| Boat | Commands, screen activity, and files for the bot's cloud computer | Only while a cloud computer is enabled and running. |
| ElevenLabs, Fish Audio, or xAI | The reply text to be spoken (and audio for calls) | Only when you use that voice provider. |
| OpenDuets' connected-apps relay | App-event deliveries and webhook payloads | Only when the included connected-apps service is configured. |
| Paired devices | The parts of the conversation the paired client requests | Only after a device is paired, and only over the approved route. |
| Team Cloud | Workspace data that belongs to the shared organization | Only if you join or create a Team Cloud workspace. |

Third-party services process data under their own privacy policies. OpenDuets cannot delete data they hold; use their
controls for that.

## Usage analytics

Usage analytics are **off by default**. A fresh install sends nothing until the switch is turned on in
**Settings → General → Usage analytics**. With the switch off, the analytics library is not downloaded and no events
are sent.

When enabled, analytics are anonymous product telemetry:

- events for feature set-up and use, plus a once-a-day count of what is configured;
- the app version and whether the surface is local or a server;
- device facts added by the analytics service: operating system, browser and version, device type, screen and window
  size, language, time zone, and the IP address any server sees.

Analytics never include API keys, names, addresses, message contents, or file contents. Events are tied to a random
identifier. If you enter an email on the first-run screen, later events can be associated with that email.

Turn analytics off at any time in the same settings panel. Each server page and browser keeps its own switch; switch it
off there as well if you use several surfaces.

## Diagnostics

The diagnostic export in Settings is designed to be safe to share: it contains configuration shape and a log tail, and
it excludes keys and conversation contents. Review it before attaching it to a public issue.

## Your choices

| You want | What to do |
|---|---|
| No cloud features at all | Use a local CLI or local model only, and do not connect Composio, Boat, or hosted voice. |
| No analytics | Leave the switch off; it is off by default. |
| Remove local data | Delete `~/.openduets`, or the data directory you configured. |
| Revoke a paired device | Remove it in the app's device list. |
| Stop a connected app | Disconnect it in App Settings or in your Composio project. |
| Stop a cloud computer | Turn it off in the computer panel; billing stops with the provider. |

## Changes

This policy describes current behavior and may be updated as features change. Material changes will be reflected
here. Questions can be raised in [Issues](https://github.com/sabib360/openduets/issues).

_Last updated: 2026-12-11._
