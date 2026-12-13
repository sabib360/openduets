# Access pass: server-enforced time

The pass gate runs in the harness, not the renderer: the app can show the
remaining time and paste a renewal code, but only the server decides whether a
turn, tool call or approval may start.

## Run the fixture

```sh
pnpm verify:access-pass
```

The script starts a disposable server (its own temporary home, data directory
and port, the repository's fake engine) with the gate on and a per-run signing
secret, then walks the whole lifecycle over HTTP. It never touches the user's
app, port or data. It ends by deleting its own temporary directory.

What it proves, in order:

1. With no pass: `/api/access-pass` reports `enforced`, `none`,
   `PASS_REQUIRED`; a POST is refused `402 PASS_REQUIRED`; `/api/config` still
   answers so the app can show the renewal prompt.
2. A signed `6h` code activates the pass; the same code is refused the second
   time (`409 PASS_TOKEN_USED`); the previously refused POST now succeeds.
3. `/api/config` carries `accessPass.kind` and `remainingMs`.
4. Restarting the server keeps the pass and its clock (`active`, `6h`).
5. With `endsAt` moved into the past, the status is `expired` /
   `PASS_EXPIRED`, work is refused `402`, and config is still readable.
6. With `lastSeenAt` ahead of the wall clock, the status is `clock_tampered` /
   `CLOCK_TAMPERED` and nothing is granted.

## What it does not prove

- A stream cut off mid-turn by the expiry timer. The gate refuses new work,
  interrupts direct threads when a pass ends, and stops tool calls because they
  are POSTs, but the fixture does not time a turn across the boundary.
- The Settings card (`AccessPassCard`) is not driven by `control-omb ui`; it is
  a renderer-only surface, like the rest of Settings.
- Resistance to someone who replaces the binary or edits the data directory.
  The gate is tamper-evident (atomic write, hash-chained audit log, clock
  high-water mark), not remote attestation. See
  [Private source, public binaries](../release/private-binaries.md).

## Make a code by hand

```sh
OMB_ACCESS_PASS_SECRET="$(openssl rand -base64 48)" pnpm pass:token --kind 24h --days 2
```

Run that on the machine that also runs the enforcing server, or share only the
secret through your own secret store, never the code's signing key in a release.

## Evidence to keep

The script prints one `PASS`/`FAIL` line per check and a final count. Keep it
with the command line and the commit; a green unit test alone does not prove
the gate stops a running server's work.
