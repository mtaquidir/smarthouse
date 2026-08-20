#!/usr/bin/env bash
# Idempotent bootstrap for the smarthouse Cloud Agent environment.
#
# The repository integrates Cursor with advertising platforms:
#   - Google Ads: official MCP server, launched on demand via `pipx run` (docs/ads-mcp-setup.md)
#   - google-ads-setup/: a Node.js project that creates a Search campaign (google-ads-api)
#
# Node.js and Python 3 are already provided by the base image; this script adds pipx
# (installed via apt so it comes with its python3-venv backend and lands on PATH) and
# refreshes Node dependencies when the relevant project is present on the checked-out branch.
set -euo pipefail

# pipx powers the official Google Ads MCP server (command: `pipx run ... google-ads-mcp`).
if ! command -v pipx >/dev/null 2>&1; then
  sudo apt-get update -qq
  sudo apt-get install -y -qq pipx
fi

# Node dependencies for the Google Ads campaign setup project (present on some branches).
if [ -f google-ads-setup/package.json ]; then
  ( cd google-ads-setup && npm install )
fi

# Root-level Node project, if one exists on this branch.
if [ -f package.json ]; then
  npm install
fi

echo "smarthouse environment ready."
