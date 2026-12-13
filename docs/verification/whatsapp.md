# WhatsApp webhook through the real server

`scripts/verify-whatsapp-channel.ts` launches the isolated verification server
with the fake engine, connects the WhatsApp channel to a loopback stand-in for
Graph, and signs webhook bodies exactly as Meta does. No request reaches Meta,
and no operator data or account is used.

```sh
node --experimental-strip-types scripts/verify-whatsapp-channel.ts
```

The launcher writes a disposable home under the system temporary directory and
removes it on exit; the server log is kept, and the fixture writes its evidence
beside it as `<log>.whatsapp.json`. The fixture adds only `OMB_WHATSAPP_API` to
the launcher's environment, and only when it is a `127.0.0.1` HTTP address:
`server/whatsapp/api.ts` refuses any other origin so a stray variable cannot
send the channel's access token off the machine.

## What it proves

1. The pre-auth webhook answers Meta's GET handshake only for the configured
   verify token.
2. An unsigned POST and a POST signed with the wrong secret are refused; a
   correctly signed one is accepted. The signature covers the raw bytes.
3. A pairing code sent from a number is redeemed once, the number is masked in
   status, and the confirmation goes back through the Graph client.
4. A paired number's text enters the real bot conversation, starts a turn, and
   the bot's settled reply is delivered back to that number through the Graph
   client.
5. A repeated `wamid` is handled once and adds no second message.
6. Events for another business number are ignored.
7. `STOP` unpairs the number and sends the confirmation.

The evidence printed at the end contains the bot and thread ids, the forwarded
text and the bot reply captured by the stand-in.

## What it does not cover

- Meta's public HTTPS reachability. Meta must be able to reach the deployed
  `/api/whatsapp/webhook`; a desktop needs a tunnel or the hosted relay.
- Meta's own delivery schedule and retry timing. The fixture reuses the same
  signed payload to prove exactly-once handling, not Meta's cadence.
- Meta's approval of the business number, templates or messaging limits.
- A real Graph response body beyond a successful send.
