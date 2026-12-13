# Windows: using this computer and staying hands-off

Windows runs the same bundled CUA provider as macOS: Electron starts an embedded driver, and a bot reaches it through
the stdio MCP proxy. There is no Windows equivalent of macOS Accessibility or Screen Recording to approve; the app's
own gates (a bot's computer selection, approval level and per-bot permissions) are the whole opt-in.

## What ships

- `cua-driver.exe` — the upstream CLI and stdio MCP proxy, byte-for-byte as pinned.
- `cua-driver-background.exe` — the same executable sections, derived at package time with the Windows GUI subsystem
  so the daemon has no console window. The portable conversion removes upstream's obsolete signature and recalculates
  the PE checksum.
- `cua-sdk` with `native\cua_driver_sdk.dll`, patched so the SDK loads that exact library from the app's resources.

`prepare-cua-win.mjs` stages these; `electron/cua.mjs` resolves the packaged pair from `process.resourcesPath`, starts
`EmbeddedCuaDriverHost`, and publishes an `embedded` connection descriptor (named pipe, `mcp` args, embedded env) for
the harness. A pipe owned by another driver is never adopted: Windows stays on the host this app started.

## Routing

`server/local-routing.ts` treats Windows like macOS: an explicit **This computer** mounts the host, and **Auto** also
falls back to it when no Cloud, VPS or Local VM is chosen and the bot's model provider supports local control. A bot
whose provider cannot request approvals never mounts the host. The same descriptor reader (`server/local-computer.ts`)
accepts only an `embedded` descriptor, rejects symlinks, and ignores an `unavailable` record except as a diagnostic
reason.

## Hands-off checklist

1. **Approval level → Full access** on the bot (or the thread). Commands, edits and computer actions then run without
   a card; real questions, missing credentials and OS prompts still stop.
2. **Computer → This computer** (or leave it on Auto). The computer panel shows why a mount failed; the Retry button
   restarts the embedded host.
3. **Start OpenDuets when I sign in** — Triggers, under the scheduled-work switch. The app starts hidden in the
   notification area, so routines, webhooks and incoming messages keep working after a restart.
4. **Keep this computer awake for scheduled automations** — the switch just above it. It holds `prevent-app-suspension`
   only while a run is due or running and the machine is on AC power; the display may still sleep.
5. Closing the window hides the app to the tray on Windows; **Quit OpenDuets** in the tray menu is the only way to stop
   it. The morning brief and per-bot activity views show what ran while nobody watched.

Start-at-login stores its choice in `start-at-login.json` under this app's data folder and keeps one login item shared
with **Let my bots use this Mac/PC** (lending): the item stays while either owner wants it, so turning one off never
strands the other. The switch is offered on Windows only—a hidden launch elsewhere could leave no window to return
to—and a development build registers no login item, so it stays hidden there too.

## Limits

Full access does not bypass the Windows secure desktop: UAC consent, the lock screen and elevated windows are outside
the driver's background-input contract. CAPTCHAs, MFA and service permissions are handed back to the person. The
verification below proves startup, transport ownership and a real embedded host; it does not certify arbitrary input
into every application, so an interactive acceptance pass on a disposable Windows desktop is still required before
claiming that.

## Verification

```sh
pnpm build:cua:win
pnpm smoke:cua-win
pnpm exec vitest run server/local-routing.test.ts server/local-computer.test.ts \
  electron/cua-windows-isolation.test.mjs
pnpm test:electron
```

`smoke:cua-win` loads the staged bundle through the packaged library redirect, checks the derived background image
matches the CLI's sections and headers, starts an embedded host, proves via `AttachConsole` that its daemon has no
console, lists the proxy's tools, and proves the owned daemon exits after Stop. It captures no screen and sends no
input.

`cua-windows-isolation.test.mjs` covers the Windows branch with a disposable directory and a mocked SDK: private
embedded startup, a failed host, cancellation, replacement isolation, shutdown and development binary discovery.
`start-at-login.node-test.mjs` covers the switch's stored default, a damaged record, and the shared-owner rule.
