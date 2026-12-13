# Poppy client support, first slice

Run from the repository root:

```sh
pnpm -w exec vitest run server/poppy-discovery.test.ts server/poppy-session.test.ts
```

Both suites are offline: discovery uses a fake `fetch` routed by URL, the
Session layer uses `jose` to sign and verify. No Company, no network, no live
issuer. Nothing here is wired into the app yet, so there is no mutation to
verify against a live install — the isolation rule still holds because there
is nothing to isolate.

The discovery recipe proves the rules spec section 3 forces:

- **Address rules.** An HTTP poppy.json URL, and any loopback or private
  address for a peer-given URL, are refused; a fixture may allow loopback on
  purpose, and then the document must still name that host in
  `organization.domain`.
- **Redirect rules.** A redirect from `www.` to the apex at the well-known
  path works; a redirect that lands anywhere but exactly
  `/.well-known/poppy.json` with no query is refused, so an upload cannot
  speak for a domain.
- **Document rules.** `organization.domain` must equal the serving host; at
  least one of `agent`, `apis` or `web` must be offered; a non-HTTPS URL in a
  protocol field is refused.
- **Issuer rules.** The Company's identifier is found, never assumed: the
  protected resource metadata (RFC 9728) decides whether an issuer exists —
  404, or an empty `authorization_servers`, is the only valid no-issuer, and
  `auth.issuer` naming an issuer the metadata does not back is refused — and
  the issuer's own metadata (RFC 8414) must name the same issuer character
  for character, list `https://{organization.domain}` in
  `protected_resources`, and accept refresh tokens. Several authorization
  servers require `auth.issuer` to name the one to use.
- **Version rules.** The newest compatible version among `protocol_version`
  and `supported_versions` is chosen; a versioned document must match its
  listing, live on the same host, not redirect, and not list
  `supported_versions` itself; an incompatible Company is refused, not
  downgraded silently.

The Session recipe proves the key layer spec section 5 forces:

- **Sealed keys.** The identity key and one delegated key per (Company, User
  ID) round-trip through a reopened store while the sealed file and its key
  contain no readable key material, company or user, and both files are 0600
  (off Windows).
- **One key, one User, one Company.** A delegated key repeats for the same
  pair and differs for another User or another Company, so no thumbprint can
  match a User across Companies; rotation issues a fresh key without breaking
  anything else.
- **Delegations.** Signed with the identity key (verified against the public
  half a `jwks_uri` would publish), `typ: poppy-delegation+jwt`, `cnf.jwk`
  carrying the delegated public key with no private member, `exp` within the
  spec's 24-hour bound, and no `sub`, `sid` or `aud` claim.
- **Session JWTs.** Verify with the key the delegation vouches for (the
  spec's own verification order), carry `typ: poppy-session+jwt`, the
  delegated key's thumbprint as `kid` and the delegation in `poppy_dlg`, bind
  `htm`/`htu` to the request with the query and fragment stripped, bind `ath`
  to the access token's SHA-256 when signed in, omit `ath` when signed out,
  and refuse a non-HTTPS `htu` or an empty `sid`.

Not covered here: a live Company's `poppy.json`, a real issuer, network
requests carrying the header, OAuth sign-in (blocked on the hosted agent
identity decision, `docs/muse-parity.md`), and the app wiring — no flag, tool
or UI exists yet.
