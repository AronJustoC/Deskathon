#!/usr/bin/env bash
# Arranca el núcleo real con un HOME temporal que contiene un instalador de 600 MB (disperso).
# Se quitan las variables XDG para que cuarentena y caché usen solo el HOME temporal.
set -euo pipefail
cd "$(dirname "$0")/.."
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT INT TERM
mkdir -p "$T/Downloads"
truncate -s 600M "$T/Downloads/instalador-demo.deb"
printf '%s' "$T" > e2e/.home-e2e
env -u XDG_DATA_HOME -u XDG_CACHE_HOME -u XDG_CONFIG_HOME HOME="$T" uv run --project ../core python -m companion.api
