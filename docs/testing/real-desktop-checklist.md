# Real-Desktop Voice Test Checklist

This checklist drives the features built in the real-time Bengali fast lane:
native millisecond commands, grounded click/double-click/hotkey dispatch with
voice feedback, hybrid Ollama/cloud grounding, the spatial map cache, and the
DynamicTopBar status indicators. Automation cannot press your mouse, use your
microphone, or see your monitor: this part is run by a person, by hand, on a
real PC. Never verify mutations on someone else's live app or data; use your
own machine and your own browser profiles.

## Before you start

1. Build and start the desktop app normally (your local dev entry, the same way
   you run OpenDuets daily).
2. Optional: to exercise the full voice→dispatch→verify→cache loop without a
   real CUA driver, start the app with `OMB_DRIVER_HARNESS=1` set. The lane
   then dispatches through the stub state machine: clicks are accepted, the
   fake screen changes, and verification passes, while your real mouse is never
   touched. Without it, every dispatch is refused with the driver reason code
   and you will hear "Desktop control isn't connected yet..." — that is also a
   valid test (case 6 below).
3. Status feeds the desktop answers live: `/api/vlm/status` (Ollama running,
   which vision model, cloud keys present) and
   `/api/computer/fast-lane/spatial-cache` (entries, hits, misses, hit rate).
   Poll these directly, e.g.
   `curl http://127.0.0.1:8799/api/vlm/status`, to see the same numbers the
   indicators use.

## Cases

1. **Native fast command (spoken):** say
   "ইউটিউব খোলো দিতে" (or "open youtube").
   Expected: an app action starts inside a second, with no "thinking" round
   trip. If the native router matches, the turn never reaches an LLM. A
   compound command ("open x and check the post activity") never fast-paths:
   the whole line goes to a normal turn, and the newest request decides —
   an earlier turn's command (say, an open YouTube) must not resurface.
2. **Grounded click, first time (VLM):** say
   "সেন্ড বাটন ক্লিক কর দিদ" pointing at a button that is on screen — for
   example the search button in YouTube.
   Expected: right after you stop speaking you hear "Working on it." and the
   status caption shows the recognized line with "Executing", then
   "Clicking on সেন্ড বাটন." plays and the click lands. With a real driver the
   button is pressed; with the harness the fake screen still verifies.
3. **Spatial cache, repeat:** say the exact same click sentence again.
   Expected: the same announce and dispatch, and the cache chip in the expanded
   panel ticks up its hit percentage. Zero new VLM round trip.
4. **Double-click and hotkey:** say
   "ডাউনলোড ডাবল ক্লিক কর দিদ" over a folder icon, then "প্রেস কন্ট্রোল এস
   কর দিদ" (modifier + named key only; Latin letter shortcuts stay English).
   Expected: double-click variant announce, then "Pressing ctrl s." with no
   screenshot upload.
5. **Refusal classes:** hold the mouse button (if a
   real driver is connected), or say a click while the fast lane is halted
   (`POST /api/computer/fast-lane/halt`), or say a shortcut-shaped line like
   "press ctrl+banana".
   Expected: friendly spoken reasons ("You're holding the mouse, so I held
   off.", "Desktop control is paused...", and the banana line goes to a normal
   chat turn instead of a silent dispatch).
6. **Status feeds live:** the two feeds above update as you repeat case 3 —
   the cache hit rate must only move after real lookups, and the vision feed
   reflects Ollama coming up or down (restart Ollama between polls and re-curl).
7. **Fallback delivery:** run with
   Ollama stopped and no cloud key → grounding asks refuse honestly; click
   commands still classify and announce, then answer with the unresolved
   reason ("I couldn't find the target on the screen."). With a cloud key only,
   the vision dot is violet.
8. **Real-time endpointing:** say a short command, then stay silent, and time
   the gap from your last word.
   Expected: within about a second of silence the call leaves "Listening":
   the recognized line appears in the caption, the status flips to
   "Executing", and you hear "Working on it." — no need to wait or repeat
   yourself. Repeat 5–10 times with varied sentences (short commands, a
   longer sentence, a Bengali sentence): the call must never sit silent in
   "Listening" after you stop speaking. Kill the server (or let it restart)
   mid-listen: the call must fall back to on-device recognition or show a
   microphone note — it must never hang deaf in "Listening" forever. If a
   sent turn is never taken up at all (engine offline), the call leaves
   "Executing" after a while and listens again — the mic never locks.
9. **Send button keeps the tail:** dictate into the chat composer and press
   Send (or Enter) while you are still mid-dictation.
   Expected: the buffered tail finishes transcribing and rides inside the
   sent message — nothing hangs in "Listening" and no words vanish. Send
   once more after the mic closed: nothing duplicates. Escape during
   dictation still cancels instantly (cancel semantics, no flush).
10. **Pairing code (server plane):** open Settings → the server pairing card
    and press "Create pairing code".
    Expected: a card appears with a 12-character code
    (`XXXX-XXXX-XXXX`) and, when the server has a public address, a QR /
    link; no "no route: POST /api/auth/pairing" error. Redeem the code
    (the app's pair screen or `POST /api/auth/pair`), then check the paired
    device shows up in the devices list and "Sign out" ends it. The code is
    single-use: redeeming it twice fails the second time, and it dies after
    five minutes if unused.

## Log your feedback

Note, per case: what you said (exact words), what you heard, what happened on
screen, and anything that felt wrong (wrong target, wrong wording, delay,
silence). File failures with the spoken sentence and the top bar state at the
moment it failed. The classifier grammar lives in
`server/intent/grounded-click-executor.ts`, the desktop voice path in
`src/lib/vision/click-executor.ts` — a sentence that misclassifies is one test
case away from a fix.
