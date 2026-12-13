# One-time cards

Run from the repository root:

```sh
pnpm -w exec vitest run server/payment-methods.test.ts server/payment-fill.test.ts server/payment-release.test.ts
pnpm -w exec vitest run server/routes/payment-methods.test.ts
pnpm -w exec vitest run server/drivers/agents-bridge-wire.test.ts server/drivers/agents-catalog-wire.test.ts
```

The feature ships off by default: `features.oneTimeCards` in
`~/.openduets/config.json`, set by hand, with no Settings toggle. The sealed
store is the repository's own AES-256-GCM shape (`server/payment-methods.ts`),
never a live card and never a network service.

The unit recipes prove the audit's acceptance criteria:

- **Nothing plaintext on disk.** A saved card round-trips through a reopened
  store while the sealed file and its key contain no number, CVC, holder or
  label, and both files are 0600 (off Windows).
- **No route answers a number.** The masked list, the write-only create and
  the patch answer label, brand, last four and expiry only; the number and
  CVC appear nowhere in any JSON body, and a bad checksum, a bad expiry or a
  bot that does not exist is refused before anything is stored.
- **One card, one release.** A card releases once for a granted bot, a second
  release answers `already-released`, and an ungranted bot or a missing id is
  refused. Deleting and re-adding arms a retry.
- **The fill boundary never tells the bot a value.** With a fake engine, the
  values are typed in checkout order as real input, the outcome names the
  fields and the page, never a value, and a failure after the number reached
  the page still carries the secret hold (page scripts refused for a minute).
  A missing number field types nothing at all.
- **Denied or timed out fills nothing.** The release review shows which card,
  merchant and amount (never a number), Deny and a timeout answer refusal
  text, and the decision log records the review (`card-shown`) and the
  person's answer (`user-approved`/`user-denied`) with the masked summary
  only.

The two wire suites pin the bot-facing `fill_payment` tool byte for byte in
the catalog goldens, so the tool cannot change description or schema without
a reviewed golden diff.

Not covered here: a real card issuer, 3-D Secure, a live checkout page, and
the desktop app's UI — the feature has no Settings UI yet, and the PCI and
issuer questions are still open (`docs/muse-parity.md`, Gap 1).
