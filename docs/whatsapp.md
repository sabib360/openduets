# WhatsApp channel

OpenDuets speaks to WhatsApp through Meta's **Business Cloud API**. One business
number is connected once; each WhatsApp number that pairs with it shares one
existing bot conversation. It is a native channel, like Telegram, not a
connector and not a second agent runtime.

This is the supported route. WhatsApp Web multi-device linking (QR) would give
personal-number parity without a public endpoint, but it needs an unofficial
protocol client and carries terms-of-service risk; it is not implemented. The
channel is offered on a personal or self-hosted workspace, not a team workspace.

## What the person does

1. Create a Meta app with the WhatsApp product and note the **Phone number ID**,
   the **permanent access token**, the **app secret**, and a **verify token** you
   choose.
2. In **Connected apps → WhatsApp**, paste those values and connect.
3. Expose the app's public HTTPS address to Meta and set the webhook to
   `https://<your-host>/api/whatsapp/webhook` with that verify token. Meta must
   be able to reach it; a local-only desktop needs a tunnel or the hosted relay.
4. Choose a conversation and press **Pair a number**. Send the eight-character
   code from WhatsApp to the business number within ten minutes. That number is
   now paired with that conversation.

A paired number can send text. The bot's own settled replies come back to every
number paired to that conversation. Reply `STOP` to unpair.

## What never travels in chat

Only the bot's own words leave the app. A card, sign-in or secret request is
announced with "Open OpenDuets to review this request." — it is never answered
from WhatsApp, so an approval still needs the app and the same broker as always.
Tokens, the app secret and full phone numbers stay on disk and are never in a
response: the status call shows a masked number.

## Trust boundaries

- The webhook is the only unauthenticated route. It verifies
  `X-Hub-Signature-256` over the raw request bytes against the app secret before
  reading a single message, and ignores events for another business number.
- Meta retries a delivery, so each message id is handled once and remembered for
  a day.
- An unpaired number is told how to pair at most once per ten minutes and its
  text is never forwarded.
- A paired message enters exactly the same path as a message typed in the app,
  under the same permissions, approval broker, outbound hold and spend guards.

## Files

| File | Role |
| --- | --- |
| `server/whatsapp/api.ts` | Graph `POST /messages` client (send text, mark read). |
| `server/whatsapp/store.ts` | `DATA_DIR/whatsapp.json` (mode `0600`): connection, pairs, open codes, recent webhook ids. |
| `server/whatsapp/service.ts` | Verification, signature check, pairs, forwarding, delivery, chunking. |
| `server/routes/whatsapp.ts` | Owner routes and the pre-auth webhook. |
| `shared/whatsapp.ts` | What the app may see. |
| `src/components/WhatsAppCard.tsx` | The card in Connected apps. |

## API

| Call | Purpose |
| --- | --- |
| `GET /api/whatsapp` | Status: configured, masked pairs, webhook path. |
| `POST /api/whatsapp/connection` | `{ phoneNumberId, accessToken, appSecret, verifyToken, displayNumber? }`. |
| `DELETE /api/whatsapp` | Disconnect and forget codes. |
| `POST /api/whatsapp/pairings` | `{ botId, threadId }` → a one-use code and a `wa.me` link when the number is known. |
| `DELETE /api/whatsapp/pairs/:id` | Unpair a number by the opaque id the settings card shows. |
| `GET /api/whatsapp/webhook` | Meta's verification handshake. |
| `POST /api/whatsapp/webhook` | Meta's events; signature required. |

## Verification

```sh
pnpm exec vitest run server/whatsapp/whatsapp.test.ts server/routes/whatsapp.test.ts server/whatsapp/api.test.ts
node --experimental-strip-types scripts/verify-whatsapp-channel.ts
```

The unit and route tests cover the handshake, signature refusal, pairing by
code, exactly-once delivery, guidance for unpaired numbers, another number's
events, `STOP`, masking, chunking and the owner-only routes. They use a fake
Graph client; no real Meta call is made.

The fixture launches the real isolated server, connects the channel to a
loopback Graph stand-in, signs webhook bodies as Meta does, and proves a coded
pairing, a forwarded text, the bot's settled reply, replay handling and `STOP`
without reaching Meta. See `docs/verification/whatsapp.md` for what it cannot
cover, chiefly Meta's public HTTPS reachability.
