# Hosted webhook relay

Run from the repository root:

```sh
pnpm -w exec vitest run server/webhook-relay.e2e.test.ts
pnpm -w exec vitest run server/webhook-relay.test.ts
pnpm -w exec vitest run --config cloudflare/composio-broker/vitest.config.ts cloudflare/composio-broker/src/relay.test.ts
```

The end-to-end recipe launches a disposable fake-engine workspace whose
connected-apps service is the repository's own broker Worker code over the
fake D1 (`server/testing/broker-fake.ts`), never the real one and never the
user's app. It creates a bot and a webhook automation, checks the handed-out
address is the broker's `/v1/relay/hooks/<endpointId>/<secret>` (the same
`/hooks` shape as the local receiver), delivers to it from outside the
server, and proves:

- the delivery is accepted `202` and a retried delivery id answers
  `202 {duplicate:true}` without a second run;
- the server's poll turns the queued delivery into a completed routine run
  for the webhook, exactly one;
- the attempt is recorded with its delivery id;
- a wrong secret gets 401 and never reaches the queue;
- deleting the webhook revokes the endpoint, so the same address answers 404.

The unit recipes cover reconciliation (register, hash refresh on rotation,
revoke on delete, wait while a secret cannot be unsealed), cursor semantics
(a dispatch failure is retried and dropped after its budget instead of
holding the queue behind it), form-encoded, plain-text and Slack-signed
bodies, and the worker's secret-before-body checks, limits and expiry.

Not covered here: a live deployment of the broker, Slack-format delivery
older than Slack's 300-second signature window (rejected as a replay by
design, see `docs/muse-parity.md`), and the desktop app's UI.
