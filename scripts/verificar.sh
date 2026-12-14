#!/usr/bin/env bash
# Verificación completa del proyecto en el Folio (lo mismo que hace la CI), con memoria acotada.
#   scripts/verificar.sh            frontend + backend
#   scripts/verificar.sh frontend   solo frontend
#   scripts/verificar.sh backend    solo backend
set -euo pipefail
cd "$(dirname "$0")/.."
target="${1:-todo}"

if [[ "$target" == "todo" || "$target" == "frontend" ]]; then
  echo "▶ frontend: npm ci + lint + formato + pruebas + build"
  (cd frontend && export NODE_OPTIONS=--max-old-space-size=1536 && npm ci --no-audit --no-fund && npm run verify)
fi

if [[ "$target" == "todo" || "$target" == "backend" ]]; then
  echo "▶ backend: compilación + pruebas (unitarias, arquitectura, integración)"
  # JDK de usuario del Folio (el Java del sistema es solo JRE). En otro equipo basta con un JDK 25 en JAVA_HOME.
  if [[ -z "${JAVA_HOME:-}" && -d "$HOME/.local/jdk/temurin-25" ]]; then export JAVA_HOME="$HOME/.local/jdk/temurin-25"; fi
  (cd backend && MAVEN_OPTS=-Xmx768m ./mvnw -B -ntp verify)
fi
echo "✔ verificación completa"
