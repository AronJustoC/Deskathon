#!/usr/bin/env bash
# Levanta el núcleo (API en 127.0.0.1:8765) y la UI en modo dev (Vite en :5173) a la vez.
# Ctrl+C baja los dos procesos. Abre http://localhost:5173 en el navegador.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
trap 'kill 0' EXIT INT TERM

(cd "$ROOT/core" && PENGUIN_OPS_DEV=1 uv run python -m companion.api) &
(cd "$ROOT/ui" && bun run dev) &
wait
