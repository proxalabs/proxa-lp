#!/usr/bin/env bash
# Installs one pinned scanner on the runner and puts it on PATH for the steps that follow.
#
#   bash .github/ci-kit/tools.sh gitleaks | trivy | semgrep | pip-audit
#
# A release binary is checked against the sha-256 written here before it is unpacked. The same file in every repo:
# to move a version, change it in proxa-operations and copy the file. No action from outside GitHub is used, because
# the organization only allows a fixed list of them.
set -euo pipefail

GITLEAKS_VERSION=8.30.1
GITLEAKS_SHA_X64=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb
GITLEAKS_SHA_ARM64=e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080

TRIVY_VERSION=0.77.0
TRIVY_SHA_X64=c9504e6ff8184b91e8e7266c84ad8538f76347f1e5488e07cb083855883cd9a6
TRIVY_SHA_ARM64=fd74c0251b136a68532f1cdbe38c3a52c2da1b4f11b0b81f643babfbc36ca595

SEMGREP_VERSION=1.189.0
PIP_AUDIT_VERSION=2.10.1

bin="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/ci-kit-bin"
mkdir -p "$bin"

case "$(uname -m)" in
  x86_64) arch=x64 ;;
  aarch64 | arm64) arch=arm64 ;;
  *) echo "tools: no build for $(uname -m)" >&2; exit 2 ;;
esac

# <url> <sha256> <name of the binary inside the archive>
fetch() {
  local dir
  dir=$(mktemp -d)
  curl -fsSL --retry 3 --retry-delay 2 -o "$dir/archive.tar.gz" "$1"
  echo "$2  $dir/archive.tar.gz" | sha256sum -c - >/dev/null
  tar -xzf "$dir/archive.tar.gz" -C "$dir" "$3"
  install -m 0755 "$dir/$3" "$bin/$3"
  rm -rf "$dir"
}

onpath() {
  if [ -n "${GITHUB_PATH:-}" ]; then echo "$1" >> "$GITHUB_PATH"; fi
}

case "${1:-}" in
  gitleaks)
    if [ "$arch" = x64 ]; then sha=$GITLEAKS_SHA_X64; else sha=$GITLEAKS_SHA_ARM64; fi
    fetch "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_linux_${arch}.tar.gz" "$sha" gitleaks
    onpath "$bin"
    "$bin/gitleaks" version
    ;;
  trivy)
    if [ "$arch" = x64 ]; then sha=$TRIVY_SHA_X64; asset=Linux-64bit; else sha=$TRIVY_SHA_ARM64; asset=Linux-ARM64; fi
    fetch "https://github.com/aquasecurity/trivy/releases/download/v${TRIVY_VERSION}/trivy_${TRIVY_VERSION}_${asset}.tar.gz" "$sha" trivy
    onpath "$bin"
    "$bin/trivy" --version
    ;;
  semgrep)
    # pipx is on GitHub's runners; the version is exact, its own dependencies are what pip resolves that day
    pipx install --quiet "semgrep==${SEMGREP_VERSION}"
    semgrep --version
    ;;
  pip-audit)
    pipx install --quiet "pip-audit==${PIP_AUDIT_VERSION}"
    pip-audit --version
    ;;
  *)
    echo "usage: tools.sh gitleaks|trivy|semgrep|pip-audit" >&2
    exit 2
    ;;
esac
