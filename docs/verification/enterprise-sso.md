# Company SSO sign-in (enterprise `sso`)

This repository ships the sign-in side of the OIDC `sso` entitlement, not an
identity provider. The `enterprise/server/sso.ts` adapter turns a company
issuer's verified email into an ordinary workspace session; it adds no
dependency to the desktop or ordinary self-hosted server and stays optional.

## Configuration and protocol

An operator sets `OMB_SSO_ISSUER` (HTTPS; plain `http` only for a loopback
`127.*`/`localhost` issuer, which the fixtures use), `OMB_SSO_CLIENT_ID` and
optionally `OMB_SSO_CLIENT_SECRET`, plus an active `sso` entitlement in the
license. A partial or invalid configuration fails closed at every use rather
than vanishing. The email allow-list (`config.json` `signIn`, also editable
from Settings) remains the only membership authority: it both scopes and
continuously revokes SSO sessions exactly as it does email sign-in sessions.

The sign-in dance runs over the public routes under this server's HTTPS
address; no local owner credential is involved and none is needed:

1. `GET /api/auth/sso/start` checks the entitlement, advances per-source
   bounded start counters (HTTP 429 on exhaustion without evicting live
   sign-ins) and redirects to the issuer's `authorization_endpoint` with
   response type `code`, `nonce`, and a PKCE S256 challenge. It refuses an
   issuer whose metadata does not offer S256. A `omb_sso_handoff` cookie
   carries `state.verifier` bound to the request's own origin
   (or the configured public origin).
2. The issuer returns a code to `GET /api/auth/sso/callback`. The origin and
   the handoff cookie must match the recorded start; local state is consumed
   before the token request so a concurrent replay fails. The token exchange
   posts the code and verifier to the issuer's `token_endpoint` only.
3. The `id_token` must verify against the issuer's JWKS for its own issuer,
   the configured client id and supported algorithms, and carry the recorded
   nonce. Claims are accepted only when the issuer certifies them; an
   `email_verified: false` claim signs nobody in, and a failed proof is a
   refused sign-in, never a fallback.
4. The session issues through `sessions.issueSso`: a `sso:<grant>` user id
   with no separate membership authority, so the allow-list that minted its
   scopes also keeps ending them. Loss of membership ends access within the
   ordinary revalidation cadence; promotion never widens an existing
   credential, and a new sign-in re-reads current permission.

The session's cookie is the same browser cookie other sessions use. A
presented-but-dead credential answers `401` ("session has ended") while a
bare remote request keeps the usual remote refusal, so clients can tell
"not signed in" from "signed out mid-session". The authorized routes treat
every non-`sso` session as foreign on an SSO-only deployment: pairing
credentials and portal sessions do not ride the `sso` entitlement.

The static app shell stays public; after sign-in the browser's API calls
carry the session cookie, and the local loopback owner is untouched.

## Isolated verification

Read [the verification entry point](README.md) first. Run only disposable
fixtures and an owner-trust server; do not point these tests at an existing
app, workspace or issuer.

```sh
pnpm typecheck
pnpm lint
pnpm exec vitest run server/sso-access.test.ts enterprise/server/sso.test.ts enterprise/server/workspace-access.test.ts server/enterprise.test.ts server/request-auth.test.ts server/sessions.test.ts server/routes/auth.test.ts server/account-signin.test.ts
```

- `enterprise/server/sso.test.ts` drives the composed access object over real
  HTTP with a real RSA JWKS on loopback: the full dance, admin/stranger scope
  mapping, start-rate limits, host and cookie binding, replay, IdP-signed
  proof failures and a dead backchannel, no-S256 metadata, entitlement loss
  and live allow-list revocation.
- `server/sso-access.test.ts` boots the full server with a licensed layer and
  a real loopback discovery/JWKS/token issuer on a disposable home: the
  browser's legs of the dance, scope answers through `/api/auth/session`,
  stranger refusal, a bad-signature refusal, allow-list edits ending the
  session live (and requiring a fresh sign-in to regain), pairing bearers
  kept out, and entitlement loss/restoration across restarts.

## Observed local result — 2026-11-10

The commands above passed: 123 tests across the listed files, plus typecheck
and lint. `server/index.test.ts` showed its nine known environment failures
(MCP OAuth, pairing, VPS validation, Composio) unchanged. All issuers,
identities and homes were disposable synthetic fixtures; no real IdP, mail
or user data was touched.
