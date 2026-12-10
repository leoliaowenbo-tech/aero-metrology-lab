#!/bin/bash
set -Eeuo pipefail

COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-$(pwd)}"
PORT="${PORT:-3000}"
DEPLOY_RUN_PORT="${DEPLOY_RUN_PORT:-$PORT}"

cd "${COZE_WORKSPACE_PATH}"
echo "Starting 3D Metrology Lab production server on http://localhost:${DEPLOY_RUN_PORT} ..."
./node_modules/.bin/next start --port "${DEPLOY_RUN_PORT}"
