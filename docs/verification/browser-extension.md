# Chrome side panel in a real Chrome

`scripts/verify-browser-extension.ts` loads `browser-extension/` into a
throwaway Chrome for Testing profile and drives the real panel against a
loopback stand-in for the four app endpoints it uses. It never opens the
operator's Chrome profile, app, tokens or pages.

```sh
node --experimental-strip-types scripts/verify-browser-extension.ts
```

The script uses a Chrome for Testing installed under
`.omb-scratch/verify-tools` or `~/.agent-browser`, and downloads it the same way
`pnpm control:omb ui launch` does when neither exists. Set
`OMB_EXTENSION_CHROME` to name one explicitly.

Branded Google Chrome 137 and later ignore `--load-extension`, so a system
Chrome will fail with "the OpenDuets extension never loaded". Use Chrome for
Testing or Chromium.

## What it proves

1. The manifest, background worker and side panel load as an MV3 extension.
2. A wrong pairing code is explained and stores no token; the right one is sent
   as `label: "Chrome side panel"` and the token is kept in
   `chrome.storage.local`.
3. The panel lists the bot, reads its conversation, and shows the bot's text.
4. Pairing alone captures and sends nothing.
5. **Add this page** reads only the active `127.0.0.1` tab and shows the
   character count; the page still is not sent.
6. **Send** posts the page as clearly marked untrusted data, with its URL and
   title, followed by the question, to the bot's thread; the bot's reply appears
   in the panel.
7. **Disconnect** returns to setup and removes the stored token.

The evidence printed at the end contains the Chrome path, the extension id and
the exact message the panel sent.

## What it does not cover

- The side-panel surface itself and the toolbar gesture: the panel is opened as
  a `chrome-extension://…/sidepanel.html` tab so its own DOM can be driven. The
  `chrome.sidePanel` open behaviour in `background.js` still needs a manual
  click in a loaded unpacked extension.
- The real app server, real bots and model replies. Those are covered by
  `server/index.test.ts`; this fixture isolates Chrome and the extension.
- Profile persistence across a browser restart. The fixture uses a fresh profile
  each run by design.
