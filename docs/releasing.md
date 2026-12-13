# Releasing

For a normal release, run **Actions → Prepare next release → Run workflow** and
choose a patch, minor, or custom version. It opens a tiny version-bump PR;
merging that PR automatically starts **Release** and assembles a draft from the
exact merge commit. Review and publish the draft when it is ready.

The existing **Actions → Release → Run workflow** button remains available for
reruns and recovery. It builds macOS (arm64 + x64), Windows, and Ubuntu from a
single pinned commit, verifies every artifact the way a user would receive it,
and assembles the draft in
[OpenDuets releases](https://github.com/sabib360/openduets/releases).

The workflow also starts from a `v*` tag push. A tag must name the version in
`package.json`: `git tag v0.1.127 && git push origin v0.1.127` releases that
commit, and a mismatched tag is rejected before anything builds.

Choose **release_mode** to decide how far a manual run goes:

- `draft` (default) builds the installers and leaves a draft for review.
- `publish` builds, assembles and publishes; publishing that draft in GitHub's
  UI has the same effect.
- `package` builds and verifies only the platform artifacts (available as
  workflow artifacts) and creates no release, which is the safe way to test a
  packaging change.

Fill in **tag** to build a specific tag, or **ref** for any commit, branch or
tag. Leave both empty to build the branch the run starts from.

The release commit must have passed CI: the **CI passed on the release commit**
job waits (while the platforms build) for ci.yml's `CI` check on the pinned
commit and stops the release before any draft if it failed. If that commit
has no CI run, or a newer merge replaced it, the job runs CI on the commit
itself on a temporary `release-ci/v<version>` branch. After a flaky failure,
re-run the failed CI jobs; a release still waiting picks up the new attempt,
and a release that already stopped needs only `gh run rerun <id> --failed`.
`ship_without_ci` skips the wait, for emergencies only.

The workflow refuses to overwrite an already-published version. Manual Release
runs still require `package.json`'s version to be bumped on the selected ref.
A release is rejected if any installer, stable download
name, updater feed, blockmap, size, or digest is absent or inconsistent.

GitHub generates the release body from pull requests since the previous
tag. The docs changelog lists published releases and caches the list for five
minutes. Configure the optional Vercel hook below to rebuild the docs
immediately after publication; otherwise the live cache or the next normal
docs deployment refreshes it.

## Updater feed

`app-update.yml` is baked into every packaged desktop app and points at
`sabib360/openduets`. The repository and its releases must be public: installed
apps read `latest.yml` and the installers without credentials.

## macOS signing without secrets

The macOS job signs with a Developer ID and notarizes only when
`MAC_CERT_P12_BASE64`/`MAC_CERT_PASSWORD` and the three App Store Connect
values exist. Without the certificate it builds the same four artifacts ad-hoc
signed (`pnpm package:mac:adhoc`); without the notarization key it builds them
and skips notarization and stapling. Both cases warn in the run summary instead
of failing, so a fork or a secret-less repository can still prove that packaging
works. Ad-hoc artifacts open locally but Gatekeeper warns on another Mac; only
the signed, notarized and stapled set is a production download.

`Package macOS` (`package-mac.yml`) is the manual, artifact-only lane: it always
builds ad-hoc signed installers and uploads `*.dmg`, `*.zip`, `*.blockmap` and
`latest-mac.yml`. Use `Release` for production artifacts.

## Local Linux packages from Windows (WSL2)

`scripts/build-linux-wsl.ps1` builds the `.AppImage` and `.deb` on this Windows
machine through a WSL2 Ubuntu distro and copies them into `release/`:

```powershell
pwsh -File scripts/build-linux-wsl.ps1            # build
pwsh -File scripts/build-linux-wsl.ps1 -DryRun    # print the WSL command only
```

It needs a WSL2 distro on Ubuntu 24.04 x64 with passwordless sudo, and network
access on the first run. Inside the distro it installs the pinned Node 24,
`pnpm@10.33.0` and the packaging tools (`squashfs-tools`, `fakeroot`,
`libfuse2t64`, `libgomp1`, `rsync`, `unzip`), syncs a clean copy to `~/openduets-build` (without
`node_modules`, `release`, `dist*` or `.env*`), runs `pnpm package:linux` with a
4 GiB heap, audits the packaged payload with `release-artifacts` and
`verify:release`, then copies the versioned and stable-named installers,
`latest-linux.yml` and `SHA256SUMS-ubuntu-x64.txt` back to `release/`.

Useful switches: `-BuildRoot ~/other-dir`, `-SkipPrerequisites` (system packages
already installed), `-SkipSync` (rebuild the existing copy), `-Destination D:\out`.
The Linux side is `scripts/build-linux-wsl.sh`, which also runs on a plain
Ubuntu host.

## Downloading a finished build

```sh
gh workflow run release.yml -f release_mode=package
gh run watch
gh run download --dir artifacts        # mac-release, windows-release, linux-release
```

`release_mode=package` leaves `release/` untouched: extract the `mac-release`
(`*.dmg`, `*.zip`, `*.blockmap`, `latest-mac.yml`) and `linux-release`
(`*.deb`, `*.AppImage`, `latest-linux.yml`) artifacts into `release/` beside the
Windows installer.

The two platform lanes build the same installers without a release:

```sh
gh workflow run package-linux.yml   # Ubuntu .deb + .AppImage, with the DEB/AppImage smokes
gh workflow run package-mac.yml     # macOS DMG + ZIP (ad-hoc signed), arm64 + x64
gh run download --dir artifacts     # <name>-ubuntu-<version>-x64 / mac-installers
```

The npm package is published separately and its versioned `.tgz` is attached
to the canonical release.

## Why the gates exist

Each verification step in `release.yml` maps to a real incident from the
hand-cut releases (0.1.15–0.1.25): stale build output breaking the code
signature, a bare import killing the packaged server on launch while every
check stayed green, helper paths resolving outside the app after bundling,
stapling silently invalidating every published hash, and a finished release
sitting invisible as a draft. Don't remove a gate without reading the comment
above it.

## Bundled browser gates

Desktop builds also stage a pinned engine and Chromium Headless Shell before
packaging. Pre-signing checks validate complete resources and upstream hashes;
native browser smoke tests and macOS signature checks run on the packaged
output. See [browser packaging](browser-packaging.md) for update ownership,
license provenance and Linux sandbox constraints. Missing browser resources
must fail the build, not ship an installer that downloads them on first use.

## One-time setup: release secrets

Set these in **OpenDuets → Settings → Secrets and variables → Actions**.

The **Prepare next release** workflow also needs
**Settings → Actions → General → Workflow permissions → Allow GitHub Actions
to create and approve pull requests** enabled. The workflow only creates the
version PR; it never approves or merges it.

### 1. `MAC_CERT_P12_BASE64` + `MAC_CERT_PASSWORD`

The Developer ID Application certificate, exported from the Mac that
currently signs releases:

```sh
# Keychain Access → My Certificates → "Developer ID Application: Milind Soni
# (993D98NH4J)" → right-click → Export… → .p12 with a strong password, then:
base64 -i DeveloperID.p12 | pbcopy   # → MAC_CERT_P12_BASE64
# the export password             → MAC_CERT_PASSWORD
```

### 2. `APPLE_API_KEY_P8_BASE64` + `APPLE_API_KEY_ID` + `APPLE_API_ISSUER_ID`

An App Store Connect API key for notarization (better than an app-specific
password for CI — revocable, scoped, no 2FA dance):

1. [App Store Connect → Users and Access → Integrations → App Store Connect API](https://appstoreconnect.apple.com/access/integrations/api)
2. Generate a **Team Key** with the **Developer** role
3. Download the `.p8` (one chance only), note the Key ID and Issuer ID

```sh
base64 -i AuthKey_XXXXXXXX.p8 | pbcopy   # → APPLE_API_KEY_P8_BASE64
```

### 3. Optional `DOCS_DEPLOY_HOOK_URL`

In Vercel, open the docs project and create a **Deploy Hook** for its production
branch. Store that private URL as the `DOCS_DEPLOY_HOOK_URL` repository secret.
Publishing a release then requests a fresh docs deployment so the generated
changelog appears immediately. Do not put the hook URL in source control.

### Local fallback

The hand-cut path still works when Actions is down or a release needs
surgery: `pnpm package:mac`, gate with `codesign --verify --deep --strict`,
notarize with the local keychain profile (`xcrun notarytool submit …
--keychain-profile AC_PASSWORD`), staple, re-zip, regenerate blockmaps and
`node scripts/regenerate-mac-feed.mjs`, upload the complete asset set, publish
it, and always verify the published bytes against the published feed by
downloading them back.
