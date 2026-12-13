# Native dictation

The same two synthetic utterances in the isolated browser fixture:

| Before: the first sentence is lost | After: both sentences and the stop control remain |
| --- | --- |
| ![Original composer](../screenshots/dictation/before.png) | ![Fixed composer](../screenshots/dictation/after.png) |

Run the regression tests with synthetic Japanese text:

```sh
node --test electron/speech-transcript.node-test.mjs
pnpm exec vitest run electron/speech.test.mjs src/components/Composer.dictation.test.ts src/components/Composer.ime.test.ts src/components/CallView.composer.test.ts src/components/CallView.voiceSetup.test.ts src/components/ChatView.voice.test.ts --maxWorkers=1
pnpm exec vitest run scripts/testing/dictation.e2e.test.ts --maxWorkers=1
```

Launch the isolated fake-engine browser fixture:

```sh
node --experimental-strip-types scripts/control-omb.ts ui launch --entry dictation
```

Use its printed `ui` handle for every command. Click `Start dictation` with
`control-omb ui click --ui HANDLE --name ...`. This fixture never opens a microphone.

## Desktop dictation startup (Chromium fake device)

`isStreamingDictationAvailable()` must never probe a Web IDL getter off `AudioContext.prototype`
(`AudioContext.prototype.audioWorklet` throws `TypeError: Illegal invocation` on every
Chromium; the capability check reads `"audioWorklet" in AudioContext.prototype` instead).
The regression lives in `src/lib/cross-speech.test.ts`; a full startup pass uses the
packaged build with a synthetic microphone and a CDP-driven mic click:

```sh
$root = "$env:TEMP\opencode\iso-run"
Start-Process <OpenDuets.exe or release\win-unpacked\OpenDuets.exe> `
  -ArgumentList "--user-data-dir=$root\profile", "--use-fake-device-for-media-stream", `
    "--use-fake-ui-for-media-stream", "--remote-debugging-port=9223"
# env OMB_DATA_DIR=$root\data keeps the spawned server off the user's data
```

Open `http://127.0.0.1:9223/json`, attach to the `http://127.0.0.1:<port>/` page, click the
"Start dictation" button over CDP, and assert the button flips to "Stop dictation" with no
`[role=alert]` text. Pass means the capture graph opened and the stream socket connected.
With `control-omb ui eval --ui HANDLE --js ...`, call:

```js
window.dictationFixture.hear({ text: "架空の一文目。", partial: true, utteranceFinal: true, speechStart: 0 });
// Wait for a renderer update before the next simulated callback.
window.dictationFixture.hear({ text: "架空の二文目。", partial: true, utteranceFinal: true, speechStart: 5 });
window.dictationFixture.hear({ text: "", partial: true });
```

The textarea must contain `架空の一文目。 架空の二文目。`. Both the stop-microphone
and send-arrow buttons must remain available. Click `Send message`, then inject:

```js
window.dictationFixture.late("架空の一文目。 架空の二文目。");
window.dictationFixture.hear({ text: "送信後の独り言。", partial: true });
window.dictationFixture.stats();
```

The textarea must stay empty and `capturing` must be false. Fetch `messages`
using the fixture's printed URL and bot ID. It must contain one user message
with both sentences, followed by the fake engine's answer. Stop only the
fixture launcher with Ctrl-C to remove its temporary data.

## Scope

Apple's on-device Speech implementation can return a completed utterance's
metadata with `isFinal == false`, then reset the transcript on the next
utterance. The native helper forwards that boundary and its audio start time;
Electron accumulates utterances before forwarding a cumulative transcript to
the composer and call views. `partial: false` still means session completion,
so call-mode utterance boundaries do not submit extra turns.

The accumulator accepts cumulative recognizers, repeated boundary callbacks,
empty callbacks, partial corrections and distinct utterances with identical
words. The composer cancels capture on send, explicit stop, manual editing or
thread changes, and rejects late callbacks even before React removes listeners.
Rebuild the native Speech helper with `pnpm build:speech` as well as the
renderer; copying only the renderer does not deliver this fix.

The boundary workaround follows observations in the
[Apple Developer Forums](https://developer.apple.com/forums/thread/762952).
These observations are not a guarantee about every macOS Speech version.
If an OS returns truncated text without boundary metadata or distinguishable
audio timing, it cannot always be distinguished from a legitimate partial
correction. The synthetic fixture does not establish real microphone accuracy,
audio-device behavior, or unlimited native recognition duration. Verify those
manually on the target Mac without sending sensitive speech. Recognition
keeps the existing on-device setting; this fix adds no cloud transcription.

## Local verification record (2026-10-18)

The synthetic browser fixture retained both sentences, ignored an empty
callback, sent one combined message to the fake engine, and kept the textarea
empty after both an old callback and additional speech. Capture was false
after the send arrow. The unit suite also exercises 200 utterance boundaries,
Enter-to-send, manual corrections, thread switching, and recognition failure.
The native microphone itself was not used for this automated check.

A separate local file-only check streamed synthetic Japanese speech with
three-second silent gaps into the native on-device recognizer. It retained
all three utterances through the production Electron transport, preload and
Composer. Sending during recognition stopped capture, and the textarea stayed
empty for twenty seconds afterward. The native callback was unchanged; only
the test helper's microphone input was replaced by real-time file buffers.
This checks actual recognition boundaries, but not physical microphone quality.

## Off macOS

The Windows and Linux apps capture in the renderer and stream PCM to
`/api/stt/stream`, which builds a WAV and transcribes it on this computer with
the bundled whisper.cpp engine (`server/stt/local-whisper.ts`) when no Groq or
OpenAI key applies. `pnpm build:whisper` stages the engine and
`ggml-base-q5_1.bin` before packaging; `resolveLocalWhisper` reads
`<resources>/whisper` in a package and `dist-native/whisper` in a checkout, and
`OMB_WHISPER_BIN` / `OMB_WHISPER_MODEL` override both. Probes:

```sh
node scripts/prepare-whisper.mjs
pnpm exec vitest run server/stt/local-whisper.test.ts server/stt/openwhispr.test.ts server/routes/stt.test.ts scripts/prepare-whisper.test.mjs
```

The server half of the socket path is the [voice features](voice-features.md)
fixture, which drives the hello language, a mid-session app frame, a phrase
flush and snippet expansion. The key-missing state and the call gate are
covered by `src/components/CallView.availability.test.ts` and
`src/components/CallView.journeys.test.ts`.

## Local verification record (2026-11-10, Windows 11 x64)

`node scripts/prepare-whisper.mjs` downloaded and verified the pinned archive
and model and staged `dist-native/whisper/win32-x64` (13 files) plus
`dist-native/whisper/model/ggml-base-q5_1.bin`. A 22 kHz mono WAV spoken by
Windows SAPI ("Turn on the hallway lights and tell me the weather.") went
through the production `transcribeLocally` from both the development tree and a
copy laid out as `<resources>/whisper`, and both returned that sentence in
about a second. Two concurrent phrases were serialized and finished in 3.0 s
wall time. `whisper-cli --help` ran from the staged directory, and the temporary
audio directory was gone afterwards.

An isolated fixture (`control-omb.ts launch`, no cloud key) answered
`/api/stt/status` with `providers.local.available: true` and `defaultModel:
"local:whisper"`, and `/api/config` with `stt.transcribeAvailable: true`. The
same 22 kHz PCM then went through the real dictation socket: hello, 100 ms
frames, `speech: end`, and the server returned
`{"t":"final","text":"Turn on the hallway lights and tell me the weather."}`
with no Groq or OpenAI key configured.

Not covered: the Linux engine never ran (no Linux host here; only its archive
list, kept files and shared-library dependencies were inspected), no real
microphone drove the socket path (the PCM came from a file), and no installer
was built, so the packaged `resources/whisper` copy is only exercised through
the simulated tree above. Make one real dictation and one real call per target
before calling that path verified.

## Local verification record (2026-11-13, Windows 11 x64) — live feed and silent states

The packaged app was driven with Chromium's fake audio capture
(`--use-file-for-fake-audio-capture`): real speech came from whisper.cpp's own
`samples/jfk.wav`; a correctly-formed 20 s silent WAV (44-byte PCM16 mono header) played
silence. Each run used a fresh `--user-data-dir` and `OMB_DATA_DIR`, a CDP-driven click on
"Start dictation", and assertions over the page DOM. The user's live app and data were
untouched; every isolated instance was killed afterwards.

- Engine present + jfk speech: partials streamed into the composer mid-speech
  ("And so my fellow America! Ask not!…"), mic flipped to "Stop dictation", no alert.
- Engine hidden (`OMB_WHISPER_BIN=C:\nonexistent\whisper-cli.exe`) + jfk speech: the
  session ended itself (mic back to "Start dictation") and the page showed
  "No speech engine answered…". An earlier pass failed only because the installer
  predated the `no-engine` frame in the packaged `dist-server` bundle — rebuild with
  `pnpm build:server` (or `pnpm package:win`) before packaging; verify the frame exists
  in `release/win-unpacked/resources/server` content.
- Engine present + silent speech: after 15 s the placeholder read
  "Listening… — nothing heard yet. Check the selected microphone." and the session stayed
  live.

The engine gained Wispr-Flow-grade decoding the same day: the personal dictionary prompt
reaches `whisper-cli --prompt … --carry-initial-prompt` on-device (it was cloud-only),
`--suppress-nst` is always on, and the staged Silero VAD model
(`dist-native/whisper/vad/ggml-silero-v5.1.2.bin`, SHA-256 pinned in
`scripts/prepare-whisper.mjs`) runs via `--vad --vad-model` and keeps silence and noise
from becoming hallucinated phrases. Both proven at the engine level — jfk.wav transcript
unchanged, 20 s true silence → empty transcript — and end-to-end through the packaged
9:42 PM build above. `expandVoiceCommands` turns spoken "new line" / "new paragraph" into
breaks on every provider path, and `cleanVoiceTranscript` sentence-cases with the
standalone-"i" fix gated to English or unpinned dictation.

Focused suites (67 tests) covered the server no-engine frame, the client abandon, the
repeated-error capture rebuild and the `engineMissing` sentence. No physical microphone
was used; real-hardware confirmation is still pending the user's reinstall.
