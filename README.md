<div align="center">

# OpenDuets

**Local-first, human-like personal AI assistant for desktop, browser and computer control.**

[Website](https://www.openduet.com) · [Download](https://www.openduet.com/download) · [Releases](https://github.com/sabib360/openduets/releases/latest) · [Architecture](ARCHITECTURE.md) · [Privacy](PRIVACY.md) · [Security](SECURITY.md)

</div>

<img src="docs/screenshots/hero.png" alt="OpenDuets chat app with a roster of AI bots" width="100%">

OpenDuets is a desktop-native, privacy-first AI assistant engineered to operate directly alongside you on your own
machine — combining a non-intrusive floating top bar, real-time screen overlay, voice dictation with spoken replies,
multi-channel workflows (including WhatsApp), and precision-verified Windows and browser host control.

Unlike cloud-only autonomous agents that require handing your sessions and credentials to remote virtual machines,
OpenDuets keeps execution local-first, transparent, and under your direct supervision.

---

## Core features and capabilities

### 1. Desktop-native interface and floating top-bar mode

- **Floating top bar and workspace overlay.** An always-accessible bar stays out of the way until needed, so you keep
  your active desktop workflow instead of switching into a heavy web portal.
- **Real-time visual screen overlay.** Draws the bot's pointer, click pulses, drag trails, typing flags, and the region
  a vision read focused on directly over your screen, so you can see where it is acting and what it inspected.
- **Natural voice dictation and spoken replies.** Speak commands with on-device dictation and hear answers through
  text-to-speech — including take-turns calls — for a hands-free loop.

### 2. Precision-first computer use and host control

- **Windows host automation.** Executes desktop actions, window management, and local system tasks with structured,
  step-by-step verification.
- **Embedded browser and Chrome panel.** The app's embedded browser inspects pages, fills forms, and works through
  multi-step web tasks; a Manifest V3 Chrome side panel puts the conversation beside the tab you are on and captures
  a page only when you press **Add this page**.
- **Human-in-the-loop guardrails.** High-impact actions — sending messages, modifying files, submitting forms — can
  require explicit confirmation with a preview before execution, depending on the bot's approval level.

### 3. Multi-channel connectivity and workflow engine

- **WhatsApp channel integration.** A native WhatsApp Business Cloud channel for text, with paired numbers sharing one
  conversation; credentials stay in the local harness rather than a third-party cloud container.
- **Composable workflows and routines.** Chain desktop, browser, and communication steps into repeatable workflows,
  schedules, webhooks, and app events.
- **Session and account continuity.** Optional sign-in and profile sync keep preferences and account state consistent
  across updates; local use needs no account.

### 4. Local-first privacy and security architecture

- **Your machine, your execution.** Runs directly on your own Windows, macOS, or Ubuntu computer rather than spinning
  up remote cloud computers with copies of your browser profile and logins.
- **Zero-exposure public showcase.** Sensitive host-control drivers, authentication handlers, and internal automation
  logic remain private, protecting both user security and system integrity.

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

## How OpenDuets compares to other AI agents

Modern agent platforms focus primarily on cloud containers or server-hosted background bots. OpenDuets is built as a
local-first, desktop-native, screen-aware assistant.

| Feature / Dimension | **OpenDuets** | **OpenDuet (CopilotKit, now OpenBot)** | **OpenAI Dots** | **xAI Grok Bot** |
| :--- | :--- | :--- | :--- | :--- |
| **Primary runtime** | **Local-first desktop app (Windows, macOS, Ubuntu)** | Self-hosted Docker backend or OpenBot desktop app | OpenAI cloud computer (GPT-6 Astra) | xAI persistent cloud computer |
| **Desktop and screen UI** | **Floating top bar + live screen overlay** | OpenBot web, desktop, mobile, Slack, and Teams | ChatGPT web, mobile, desktop, Slack and Teams | Messenger-style web and mobile app |
| **Browser control** | **Embedded browser + Chrome side panel** | Agent browser in OpenBot | Cloud browser; local laptop is opt-in | Cloud-hosted browser and terminal |
| **Voice and live feedback** | **Built-in dictation + spoken replies** | Chat-first; voice depends on the client | Voice calls inside ChatGPT | Text and chat-driven bot roster |
| **Messaging channels** | **WhatsApp Business Cloud, Telegram, Slack triggers** | Slack, Microsoft Teams, web | Slack and Teams; texting coming soon | Built-in multi-bot messenger |
| **Data and credential control** | **Stays local on your own computer** | Self-hosted container; masked secret input | OpenAI cloud and connected plugins | Cloud workspace and shared bot sessions |
| **Setup and cost model** | **Desktop installer; bring your own agent CLI** | Desktop installer or Docker; open source | ChatGPT Pro / Business Premium / Enterprise | SuperGrok or legacy Cursor plan |

Product details reflect public pages checked on 2026-12-11 and can change. CopilotKit's OpenDuet is no longer
maintained and now ships as a skin of OpenBot.

### Why choose OpenDuets?

1. **No remote cloud VM required.** You do not need a paid cloud computer or a copy of your personal logins on a
   remote server to automate tasks on your own PC.
2. **Visual transparency on your screen.** Instead of guessing what a background cloud bot is clicking, OpenDuets
   draws the bot's actions on the screen in real time.
3. **Built for Windows and Chrome daily drivers.** Works with your existing desktop apps, browser tabs, and WhatsApp
   workflows.

---

## Repository and source policy

- **Public showcase (`sabib360/openduets`).** Official documentation, architectural overviews, and release
  announcements.
- **Protected core implementation.** To prevent abuse of host-level automation routines and to protect user privacy,
  internal control modules and backend services are maintained in a private repository.
- **Official releases.** Compiled desktop installers and verified updates are published through this repository's
  [Releases](https://github.com/sabib360/openduets/releases).

## Links and documentation

- **Official website:** [www.openduet.com](https://www.openduet.com)
- **Download:** [www.openduet.com/download](https://www.openduet.com/download)
- **Releases and changelogs:** [github.com/sabib360/openduets/releases](https://github.com/sabib360/openduets/releases)
- **Architecture:** [ARCHITECTURE.md](ARCHITECTURE.md)
- **Privacy:** [PRIVACY.md](PRIVACY.md)
- **Security:** [SECURITY.md](SECURITY.md)
- **License:** [Apache License 2.0](LICENSE)
- **Issues:** [github.com/sabib360/openduets/issues](https://github.com/sabib360/openduets/issues)

Product names such as Grok, Meta Muse, ChatGPT, and Claude are trademarks of their respective owners. OpenDuets is an
independent project and is not affiliated with or endorsed by any of them.
