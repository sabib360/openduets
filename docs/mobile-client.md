# The native phone clients

This repository contains a companion mobile client for both platforms: an Android app in
`android/` and an iOS app in `ios/`. Both are thin clients for a paired computer. The computer
keeps the bots, agent processes, transcripts, credentials and files; the phone keeps one paired
device credential in platform secure storage and nothing else.

## What already existed, and what this adds

Existing, unchanged:

- `companion/` — the sidecar a phone talks to. Pairing, the default-deny route allowlist
  (`companion/src/routes.ts`), response scrubbing, Bonjour and the optional hosted HTTPS route.
- `server/` — the harness, its HTTP API and the `GET /api/events` SSE stream. The harness stays
  loopback-only; the sidecar fronts it.
- `shared/wire.ts` — the wire contract the clients decode.
- `docs/ios-companion.md` — the device/pairing architecture the clients implement.
- The phone web app (`docs/phone-web-app.md`), which is unaffected.

Added here:

| Path | What it is |
| --- | --- |
| `android/core/` | Shared Kotlin/JVM logic: wire models, SSE parser, host validation, state fold, mic state machine, dictation cleanup, API client |
| `android/app/` | Android app: Compose UI, Keystore credential storage, on-device recognizer, audio-route watcher, approval notifications |
| `ios/Sources/CompanionCore/` | The same shared logic in Swift |
| `ios/OpenDuetCompanion/` | SwiftUI app: Keychain credential storage, on-device recognizer, route observation |
| `ios/project.yml` | XcodeGen spec that generates the Xcode project |
| `android/gradlew`, `android/gradle/wrapper/` | Gradle 8.11.1 wrapper |

The Kotlin and Swift cores are deliberate mirrors: the same fold, the same mic transitions, the
same transcript cleanup. Both are pure and testable without a phone, a computer or a network.

## Shape

```text
phone ──HTTPS or LAN/tailnet──▶ companion sidecar ──loopback──▶ harness
  │                                  ▲                          │
  │ Keychain / Android Keystore      │ bearer token,            │ GET /api/events
  │ holds the device token           │ allowlist, Origin denied │ (SSE)
  └─ recognizer runs on the device
```

The client speaks only routes on the sidecar's allowlist. That list has no `/api/stt/stream`,
so a phone cannot hand audio to the computer's transcriber, and dictation is recognized
on-device (`SFSpeechRecognizer` with `requiresOnDeviceRecognition` where the model exists;
Android `SpeechRecognizer` with `EXTRA_PREFER_OFFLINE`).

## Local-first and privacy decisions

- **The credential never lands in plain storage.** Android encrypts it with AES-256-GCM using a
  key held in the Android Keystore and keeps only the ciphertext and IV in preferences. iOS
  stores it as a Keychain item with `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`.
- **Host validation is explicit.** `Hosts.parse` refuses credentials in the URL, paths, queries
  and fragments, and rejects any scheme but `http`/`https`. A bare local or tailnet address
  assumes the companion's port 8810; a public name assumes HTTPS.
- **Cleartext LAN HTTP is documented, not hidden.** `HostEndpoint.protectsToken` is true only
  for HTTPS and `.ts.net`, matching the sidecar's own rule. Android enables cleartext because
  that LAN path is the documented trusted-network-only route; the manifest comment says so.
- **Nothing is optimistic about state.** The client never invents a message row: it renders what
  the stream delivers, so a failed send cannot leave a duplicate.

## Voice and dictation

- Push-to-talk is press-and-hold; hands-free is a toggle that keeps one session open.
- The mic meter comes from the capture buffer's RMS, so it is a real level, not an animation.
- A backgrounded app, a disconnected Bluetooth headset, an unplugged wired headset or a changed
  output route ends the session and says why. Words already heard are committed to the composer
  rather than discarded.
- A whole utterance that is only a send command ("send", "send it", "go ahead") submits the
  draft. "Send the invoice to Sam" is content.
- Spoken "new line" and "new paragraph" become real breaks, and a standalone "i" becomes "I" in
  English only.

## Approvals and companion visibility

- The fleet screen lists every bot with its live activity, its last line and a count of cards
  waiting on this person.
- A card is actionable in place: permission cards answer allow/deny, question cards send the
  chosen words.
- An approval that arrives while the app is not in front raises a notification. On Android it
  opens `openduets://open?thread=…`; on iOS the app is simply resumed. This is a
  foreground-grace alert, not closed-app push: the stream lives only as long as the process.
- The stream resumes from its `<streamId>:<seq>` cursor and re-hydrates the fleet on every
  reconnect, so a gap is filled by a snapshot rather than a partial replay.

## Build

Android, from the repository root, with JDK 17 and an Android SDK:

```sh
cd android
./gradlew :core:test :app:testDebugUnitTest :app:assemblePreview
```

The preview APK is written to `android/app/build/outputs/apk/preview/app-preview.apk`.

iOS, on macOS with Xcode and XcodeGen:

```sh
swift test --package-path ios
xcodegen generate --spec ios/project.yml
xcodebuild -project ios/OpenDuetCompanion.xcodeproj \
  -scheme OpenDuetCompanion \
  -destination 'platform=iOS Simulator,name=iPhone 17 Pro' \
  CODE_SIGNING_ALLOWED=NO build
```

Signing, a development team and a bundle identifier you own are required for a device build;
the project file leaves `CODE_SIGN_STYLE` automatic so Xcode can pick them up.

## Verification

`android/core` carries the parser, host, state, dictation and voice regressions, and drives the
client against a real local HTTP server. `android/app` covers the controller with a fake API:
credential storage, hydration, push-to-talk committing to the draft, the route-change stop and
the allow/deny mapping.

`ios/Tests/CompanionCoreTests` mirrors the core suites. It has not been executed in this
checkout: building or testing iOS needs macOS and Xcode.

Not verified anywhere yet, and not claimed: a physical Android or iPhone paired to a real
computer, real microphone accuracy, Keychain behaviour across a reboot, and closed-app
notification delivery.
