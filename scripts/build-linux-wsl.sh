#!/usr/bin/env bash
# Build the Ubuntu .AppImage/.deb on Linux/x64, then copy the installers to a
# destination folder (scripts/build-linux-wsl.ps1 points that at Windows).
#
# Also usable on a plain Ubuntu host: scripts/build-linux-wsl.sh --source .
set -euo pipefail
# A bare `var=$(missing-tool ...)` aborts the script with the tool's status and
# no message; name the line that died instead of exiting 127 silently.
trap 'printf "build-linux-wsl: failed at line %s (exit %s)\n" "$LINENO" "$?" >&2' ERR

# WSL appends the Windows PATH, so `node`/`pnpm` can resolve to a Windows .exe
# and panic on a drive-letter cwd ("current dir is an absolute path with drive
# letter"). Keep only Linux directories before anything is probed or installed.
PATH="$(printf '%s\n' "$PATH" | tr ':' '\n' | grep -v '^/mnt/' | paste -sd ':' -)"
export PATH

usage() {
  cat <<'EOF'
Usage: scripts/build-linux-wsl.sh [options]

  --source DIR       Project checkout to build (default: this script's repo)
  --build-root DIR   Where the clean copy is synced and built (default: ~/openduets-build)
  --dest DIR         Where the finished installers are copied (default: <source>/release)
  --skip-apt         Do not install system packages (assumes they are present)
  --skip-sync        Reuse --build-root as-is instead of syncing --source into it
  -h, --help         Show this help
EOF
}

die() {
  printf 'build-linux-wsl: %s\n' "$*" >&2
  exit 1
}

step() {
  printf '\n==> %s\n' "$*"
}

SOURCE=""
BUILD_ROOT="$HOME/openduets-build"
DEST=""
SKIP_APT=0
SKIP_SYNC=0

while [ $# -gt 0 ]; do
  case "$1" in
    --source) SOURCE="${2:?--source needs a directory}"; shift 2 ;;
    --build-root) BUILD_ROOT="${2:?--build-root needs a directory}"; shift 2 ;;
    --dest) DEST="${2:?--dest needs a directory}"; shift 2 ;;
    --skip-apt) SKIP_APT=1; shift ;;
    --skip-sync) SKIP_SYNC=1; shift ;;
    -h | --help) usage; exit 0 ;;
    *) usage >&2; die "unknown argument: $1" ;;
  esac
done

SOURCE="${SOURCE:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
SOURCE="$(cd "$SOURCE" && pwd)"
BUILD_ROOT="${BUILD_ROOT/#\~/$HOME}"
DEST="${DEST:-$SOURCE/release}"
DEST="${DEST/#\~/$HOME}"

[ -f "$SOURCE/package.json" ] || die "$SOURCE does not look like the OpenDuets checkout"
[ "$(uname -s)" = Linux ] || die "this build needs Linux; run it through scripts/build-linux-wsl.ps1 on Windows"
[ "$(uname -m)" = x86_64 ] || die "Linux packaging supports x86_64 only, found $(uname -m)"

. /etc/os-release
if [ "${ID:-}" != ubuntu ] || [ "${VERSION_ID:-}" != "24.04" ]; then
  printf 'build-linux-wsl: warning: built for Ubuntu 24.04 x64, this host is %s\n' "${PRETTY_NAME:-unknown}" >&2
fi

available_kib="$(df -Pk "$HOME" | awk 'NR == 2 { print $4 }')"
[ "${available_kib:-0}" -ge $((12 * 1024 * 1024)) ] || die "need at least 12 GiB free under $HOME"

if [ "$SKIP_APT" -eq 0 ]; then
  step "Installing system packages"
  sudo -n true 2>/dev/null || die "passwordless sudo is required to install packages; rerun with --skip-apt after installing them yourself"
  sudo apt-get update -qq
  # libgomp1 is what the bundled whisper-cli links against for OpenMP; unzip
  # extracts the pinned Android platform tools.
  apt_packages=(ca-certificates curl xz-utils rsync squashfs-tools fakeroot desktop-file-utils libgomp1 unzip)
  # Ubuntu 24.04 renamed libfuse2 during the 64-bit time_t transition.
  if apt-cache show libfuse2t64 >/dev/null 2>&1; then
    apt_packages+=(libfuse2t64)
  else
    apt_packages+=(libfuse2)
  fi
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq "${apt_packages[@]}"
fi

export PATH="$HOME/.local/bin:$HOME/.local/node/bin:$PATH"
node_major="$( (node -v 2>/dev/null || true) | sed -E 's/^v([0-9]+).*/\1/')"
if [ "${node_major:-0}" -lt 24 ]; then
  step "Installing Node 24 into $HOME/.local"
  node_base="https://nodejs.org/dist/latest-v24.x"
  sums="$(curl -fsSL "$node_base/SHASUMS256.txt")"
  archive="$(printf '%s\n' "$sums" | awk '$2 ~ /^node-v[0-9.]+-linux-x64\.tar\.xz$/ { print $2; exit }')"
  digest="$(printf '%s\n' "$sums" | awk -v file="$archive" '$2 == file { print $1 }')"
  [ -n "$archive" ] && [ -n "$digest" ] || die "could not resolve the Node 24 linux-x64 archive"
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT
  curl -fsSL "$node_base/$archive" -o "$tmp/$archive"
  (cd "$tmp" && printf '%s  %s\n' "$digest" "$archive" | sha256sum -c -)
  mkdir -p "$HOME/.local"
  tar -xJf "$tmp/$archive" -C "$HOME/.local"
  rm -rf "$tmp"
  trap - EXIT
  ln -sfn "$HOME/.local/${archive%.tar.xz}" "$HOME/.local/node"
  export PATH="$HOME/.local/node/bin:$PATH"
fi

pnpm_version="$(node -e 'console.log(require(process.argv[1]).packageManager.split("@")[1])' "$SOURCE/package.json")"
if ! command -v pnpm >/dev/null 2>&1 || [ "$(pnpm -v 2>/dev/null)" != "$pnpm_version" ]; then
  step "Installing pnpm $pnpm_version into $HOME/.local"
  npm install --global "pnpm@$pnpm_version" --prefix "$HOME/.local" --no-fund --no-audit
fi
command -v pnpm >/dev/null 2>&1 || die "pnpm is not on PATH"
[ "$(pnpm -v)" = "$pnpm_version" ] || die "pnpm $(pnpm -v) does not match package.json's $pnpm_version"

if [ "$SKIP_SYNC" -eq 0 ]; then
  step "Syncing $SOURCE -> $BUILD_ROOT"
  mkdir -p "$BUILD_ROOT"
  # node_modules stays so pnpm can reuse it across runs; everything that would
  # carry a Windows-built native binary or a secret into the Linux package is
  # excluded.
  rsync -a --delete \
    --exclude 'node_modules/' \
    --exclude 'release/' \
    --exclude 'dist/' \
    --exclude 'dist-server/' \
    --exclude 'dist-companion/' \
    --exclude 'dist-native/' \
    --exclude '.git/' \
    --exclude '.env*' \
    --exclude '*.log' \
    "$SOURCE"/ "$BUILD_ROOT"/
fi
rm -rf "$BUILD_ROOT/release"
cd "$BUILD_ROOT"

step "Installing dependencies"
pnpm install --frozen-lockfile

step "Packaging the DEB and AppImage"
NODE_OPTIONS="--max-old-space-size=4096" pnpm package:linux

step "Auditing the packaged resources"
node --experimental-strip-types scripts/release-artifacts.ts --dir release/linux-unpacked/resources
pnpm verify:release --dir release/linux-unpacked/resources

version="$(node -p "require('./package.json').version")"
appimage="release/OpenDuets-$version-x86_64.AppImage"
deb="release/OpenDuets-$version-amd64.deb"
[ -f "$appimage" ] || die "missing $appimage"
[ -f "$deb" ] || die "missing $deb"
[ -f release/latest-linux.yml ] || die "missing release/latest-linux.yml"

chmod 0755 "$appimage"
cp -f "$appimage" release/OpenDuets.AppImage
cp -f "$deb" release/OpenDuets-amd64.deb
(
  cd release
  sha256sum "OpenDuets-$version-x86_64.AppImage" "OpenDuets-$version-amd64.deb" \
    OpenDuets.AppImage OpenDuets-amd64.deb > SHA256SUMS-ubuntu-x64.txt
)

step "Copying installers to $DEST"
mkdir -p "$DEST"
files=(
  "$appimage"
  "$deb"
  release/latest-linux.yml
  release/SHA256SUMS-ubuntu-x64.txt
  release/OpenDuets.AppImage
  release/OpenDuets-amd64.deb
)
for map in release/*.blockmap; do
  [ -e "$map" ] && files+=("$map")
done
for file in "${files[@]}"; do
  cp -f "$file" "$DEST/"
done
chmod 0755 "$DEST/OpenDuets.AppImage" "$DEST/$(basename "$appimage")"

step "Done: OpenDuets $version for Ubuntu 24.04 x64"
ls -lh "$DEST"/OpenDuets-*"$version"* "$DEST"/latest-linux.yml "$DEST"/SHA256SUMS-ubuntu-x64.txt
cat "$DEST/SHA256SUMS-ubuntu-x64.txt"
