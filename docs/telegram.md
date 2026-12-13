# Telegram channel

One card, **Telegram**, in Connected apps. It binds a Telegram bot to one conversation per chat, so the same agent that
answers in OpenDuets answers in Telegram: settled replies, approvals, questions and waiting sign-ins arrive there, and
the person's words there become messages on the conversation. The server talks to the official Bot API directly
(`server/telegram/`); no relay, webhook or public address is needed, so it works on a personal desktop, a VPS and a
personal Cloud home alike.

## Setup

1. In Telegram, open [@BotFather](https://t.me/BotFather), send `/newbot`, pick a name and a username, and copy the
   token it answers with (`123456789:AA…`).
2. In OpenDuets, open **Settings → Connected apps → Telegram → Connect Telegram** and paste the token. The server checks
   it with `getMe` before saving it; a refused token is not stored.
3. **Pair a chat**: on the card choose the bot conversation and **Create code**, then send `/start <code>` (or
   `/pair <code>`) to the bot in Telegram. That chat is now bound to the conversation; the code is single use and
   expires after 10 minutes.
4. Several chats may point at one conversation (a DM and a group, say); one chat points at one conversation. Unpair a
   chat from the card, or send `/unpair` in it.

## What arrives in Telegram

- The text of a **settled turn**, once, in messages under Telegram's 4,096-character limit. A turn that fails forwards
  its failure text too; activity rows, drafts and tool output do not.
- **Approval cards** as a message with **Allow** and **Decline** buttons.
- A **single-choice question** as one button per option. Other questions (several questions, multi-select) say to reply
  in the chat; the next message is taken as the answer while the bot is waiting on it.
- A **waiting sign-in, connector or secret request** as a short notice that points at OpenDuets. The form, the code and
  the secret itself never travel through Telegram.
- When a card is answered in the app, its buttons disappear in Telegram, and the reverse is true: a button press
  answers the same card the app shows, recorded in the decision log as `from Telegram`.

## Commands

| Command | Does |
|---|---|
| `/start [code]`, `/pair <code>` | Binds this chat with a code from the card |
| `/status` | The conversation and whether it is working |
| `/stop` | Stops the conversation's current turn |
| `/unpair` | Stops messages to this chat |
| `/help` | The list above |

## Trust and limits

- **The token is a secret.** It is stored in `DATA_DIR/telegram.json.enc`, AES-256-GCM under
  `DATA_DIR/telegram-key` (0600), the same scheme as saved logins. No route returns it, and no error message repeats it.
- **Bound chats only.** Words from a chat that is not paired are refused with the setup instructions; they never reach a
  bot. A pairing code is 8 characters from an unambiguous alphabet, lives 10 minutes, is single use, and is kept in
  memory only, so a server restart needs a new code.
- **The person in a paired chat speaks as the owner of this machine.** Their words are appended as the owner's message
  (`trigger: owner`, person present) and go through the same approvals, budgets and tool scopes as words typed in the
  app. Pair only chats whose members you trust: a group's other members can talk to the bot too.
- **A Cloud home may only decline.** On a Cloud home, Telegram can press **Decline**, but approving or answering a
  question must happen in OpenDuets, where the person is signed in. The card says so when it refuses.
- **A team workspace has no Telegram.** The card is shown disabled there; chat apps belong to the team's own surfaces.
- **One poller per token.** A second OpenDuets instance using the same token gets Telegram's `409 Conflict`; the card
  says another app is polling the bot.
- **At-least-once on a crash.** The last handled update id is persisted so a restart never replays older words; a crash
  between handling an update and saving its id can replay that one update.
- **Telegram's limits apply:** rate limits per chat (the sender waits 60 ms between chunks and honours `retry_after`
  on `429`), 4,096 characters per message, 64 bytes of callback data (the buttons carry only the request id).

## Owner routes (`server/routes/telegram.ts`, admin or owner session only)

| Route | Answer |
|---|---|
| `GET /api/telegram` | `{ state: off \| connecting \| connected \| error, username?, botName?, problem?, disabledReason?, chats: [{chatId, label, botId, threadId, boundAt}], pairing }` |
| `POST /api/telegram/token` | body `{ token }` → the status; 400 with a plain sentence when Telegram refuses it |
| `DELETE /api/telegram` | disconnects, keeping chats for the same bot → the status |
| `POST /api/telegram/pairing` | body `{ botId, threadId }` → `{ code, expiresAt, botId, threadId }` |
| `DELETE /api/telegram/chats/:chatId` | unpairs that chat |

## Environment

None. The channel uses `https://api.telegram.org` directly; the tests point a fake Bot API at the client.

## Not in v1

Personal WhatsApp (Baileys), photos, voice notes and files in either direction, `setWebhook` instead of long polling,
per-group mention rules, `/usage`, `/memory` and `/tasks` commands, and several bot tokens at once.

## Tests

- `server/telegram/api.test.ts`: request paths and shapes, update mapping, inline keyboards, Telegram's error text and
  `retry_after`, and that a failed call never names the token.
- `server/telegram/telegram.test.ts`: the sealed store, chunking, pairing (single use, expiry, a typo does not burn the
  code), commands, the waiting-question reply, dedupe and chunking of a settled turn, approval and question buttons,
  card buttons disappearing when the card settles, sign-in and secret notices, `401` and `409` handling, and the
  disabled workspace.
- `server/routes/telegram.test.ts`: the admin gate, the token never appearing in a response, token and pairing
  validation, a bot the caller cannot manage, unpair, and paths the channel leaves to other routes.
- `src/components/TelegramCard.test.ts`: connect, refusal, pairing code and chat list, unpair, disconnect, error and
  unavailable states.

## Verified on an isolated fixture

A launch of `node --experimental-strip-types scripts/control-omb.ts launch` (temporary home and data directory)
answered `GET /api/telegram` with `{"state":"off","chats":[],"pairing":null}`, refused a malformed token with the
BotFather sentence before any network call, refused pairing with `409 Connect a Telegram bot first.`, and answered
`DELETE /api/telegram/chats/123` with `404 That chat is not paired.`. A valid-shaped but unregistered token came back
from Telegram as `400 {"error":"Unauthorized"}` and left the state `off`; no `telegram.json.enc` or `telegram-key` was
written. The fake Bot API in `server/telegram/*.test.ts` covers the rest without a token or a live bot.
