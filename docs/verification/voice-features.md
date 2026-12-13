# Voice dictation features (dictionary, snippets, per-app style, language)

The Wispr-Flow voice settings live in the server's `stt` config section and ride
the same dictation pipeline every capture uses. The fixture recipe proves the
whole server side without a microphone or a transcription key:

```sh
pnpm exec vitest run scripts/testing/voice-features.e2e.test.ts --maxWorkers=1
```

The test launches the disposable verification fixture itself (the same
`launchVerificationServer` the other e2e recipes use), so no other process is
needed. It checks:

- The config echoes default voice settings (`language: "auto"`, empty
  dictionary, no snippets, no app rules, default style "default", and
  `formatAvailable: false` because no key is saved).
- A `PUT /api/config` with the whole `stt` segment saves it and the echo
  returns every part: dictionary words, snippet shortcuts/texts, per-app
  style rules, default style and language.
- An out-of-shape patch (501 dictionary words or an unknown style) is refused
  with 400 and the previous config survives it.
- The `/api/stt/transcribe` text path expands a saved snippet and honours the
  filler-word cleanup.
- A real WebSocket dictation session accepts the hello `language`, a
  mid-session `{t:"app"}` frame and a phrase flush end to end, finalizing one
  phrase without an error frame.

The fixture has no transcription keys, so the WS final comes back empty the
same way it does for a person without keys; the formatting-over-WebSocket path
(snippet expansion and app matching on a final phrase) is proven by
`server/routes/stt-stream.test.ts` with a stubbed transcriber, and by the text
path above. Per-app rewriting that calls an LLM needs a real Groq or OpenAI
key: verify that by hand with a key on file, dictating into a focused app.

The renderer Settings editors (`VoiceDictationSettings`) and the desktop pill
are not drivable by the `control-omb ui` harness map. The pill is covered by
`electron/flow-dictate.e2e.test.mjs` (a real Electron window drives the
hotkey-toggle → pill → commit → injection contract), and the Settings card by
its render test `src/components/VoiceDictationSettings.test.ts`. Open the
Settings card and save a dictionary word, a snippet and an app rule by hand
before reporting the UI as working.

The launcher owns its own temporary data directory: Ctrl-C (or the vitest
teardown) stops the exact child and removes the temporary data, leaving only
the log under `openduet-verification-evidence`.
