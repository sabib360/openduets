# Security

## Reporting a vulnerability

Please report security issues privately through GitHub's
[Report a vulnerability](https://github.com/sabib360/openduets/security/advisories/new) form. Do not open a public
issue for a vulnerability.

Include what you can:

- the version and platform;
- what configuration was in use (local only, paired device, self-hosted, connected apps);
- reproduction steps or a proof of concept;
- the impact you believe it has.

You will get a response as soon as practical. There is no paid bounty program; credit is given in the advisory if you
want it.

## Supported versions

Security fixes are made against the latest released version. Older releases are not maintained. Update from the
[latest release](https://github.com/sabib360/openduets/releases/latest) before reporting an issue that may already be
fixed.

## Security model

OpenDuets is local-first and fails closed where it can.

- **Loopback by default.** The harness server listens on `127.0.0.1`. Remote access requires an explicit choice: a
  paired device, a managed tunnel, Tailscale, or your own reverse proxy.
- **Pairing.** Remote clients pair with a short, single-use code and receive a device credential that can be revoked
  in the app. Pairing scopes are narrow; a client gets only the routes its scope allows.
- **Approvals.** Consequential actions are gated by the bot's approval level and by a permission broker. Questions and
  sign-in requests go back to the person instead of being answered by the bot.
- **Host computer control.** Bot control of the local computer is a separate opt-in on macOS, Windows, and Ubuntu
  Xorg. Ubuntu Wayland stays disabled while its safety gate is unresolved. On Windows, UAC, the lock screen, and
  elevated windows remain outside the background-input contract.
- **Credentials.** API keys are stored locally in a private `config.json` (`0600` on Unix), are not shown back in the
  interface, and are redacted from logs, transcripts, and diagnostic exports. They are stored as plaintext, not
  encrypted, so protect the account that can read the data directory.
- **Webhooks.** The webhook receiver exposes only a health endpoint and secret webhook paths. Secrets are shown once;
  bearer authentication is preferred over putting the secret in a URL.
- **Native runtime.** Packaged builds ship the automation runtime they use. The installed app does not download or
  self-update native automation code at runtime.
- **Analytics.** Off by default. See [PRIVACY.md](PRIVACY.md).

## Known limitations

- The Windows installer is not code-signed yet, so SmartScreen shows "unknown publisher". Verify you downloaded it
  from the official release page.
- The Ubuntu desktop is a beta.
- Cloud computers, connected apps, hosted voice, and Team Cloud are third-party services. Their security and
  availability are governed by their own terms.
- A local attacker who can already read your user account can read the data directory, including plaintext keys.

## Scope

In scope:

- the desktop app and its embedded server, installer, and update path;
- the local HTTP API and event stream;
- pairing and device credentials;
- the webhook receiver;
- the included Chrome side panel;
- handling of untrusted content such as web pages, files, app-event payloads, and model output.

Out of scope:

- vulnerabilities in third-party services, model providers, or vendor agent CLIs;
- operating-system or hardware issues;
- configurations that intentionally expose the server to the public internet without authentication;
- social engineering and physical access;
- reports that require an already-compromised machine or account.
