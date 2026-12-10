#!/bin/bash
set -Eeuo pipefail

PORT="${PORT:-3000}"
COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-$(pwd)}"
NODE_ENV=development
DEPLOY_RUN_PORT="${DEPLOY_RUN_PORT:-${PORT}}"

cd "${COZE_WORKSPACE_PATH}"

if command -v lsof >/dev/null 2>&1; then
  pids=$(lsof -ti:"${DEPLOY_RUN_PORT}" 2>/dev/null || true)
  if [[ -n "${pids}" ]]; then
    echo "Clearing port ${DEPLOY_RUN_PORT} (PIDs: ${pids})..."
    echo "${pids}" | xargs kill -9 2>/dev/null || true
    sleep 0.5
  fi
fi

echo "Starting 3D Metrology Lab dev server on http://localhost:${DEPLOY_RUN_PORT} ..."
./node_modules/.bin/next dev --port "${DEPLOY_RUN_PORT}"
