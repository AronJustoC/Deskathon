#!/usr/bin/env bash
# Arranca el núcleo real con un HOME temporal que contiene un instalador de 600 MB (disperso).
set -euo pipefail
cd "$(dirname "$0")/.."
T=$(mktemp -d)
mkdir -p "$T/Downloads"
truncate -s 600M "$T/Downloads/instalador-demo.deb"
printf '%s' "$T" > e2e/.home-e2e
exec env HOME="$T" uv run --project ../core python -m companion.api
