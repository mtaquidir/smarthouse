#!/usr/bin/env bash
# Valida pré-requisitos para Google Ads + Meta Ads MCP no Cursor.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${ROOT}/.env"
EXAMPLE_MCP="${ROOT}/.cursor/mcp.json.example"
OUT_MCP="${ROOT}/.cursor/mcp.json"

ok()   { printf '  OK  %s\n' "$*"; }
warn() { printf ' WARN %s\n' "$*"; }
fail() { printf ' FAIL %s\n' "$*"; }

echo "== Ads MCP — checklist =="

# --- Python / pipx ---
if command -v python3 >/dev/null 2>&1; then
  ok "python3 ($(python3 --version 2>&1))"
else
  fail "python3 não encontrado"
fi

if command -v pipx >/dev/null 2>&1; then
  ok "pipx ($(pipx --version 2>&1))"
else
  warn "pipx em falta — instala com: python3 -m pip install --user pipx && python3 -m pipx ensurepath"
fi

# --- .env ---
if [[ -f "$ENV_FILE" ]]; then
  ok ".env encontrado"
  # shellcheck disable=SC1090
  set -a; source "$ENV_FILE"; set +a
else
  warn ".env em falta — copia .env.example para .env e preenche"
fi

# --- Google ---
echo
echo "-- Google Ads --"
if [[ -n "${GOOGLE_PROJECT_ID:-}" ]]; then
  ok "GOOGLE_PROJECT_ID definido"
else
  fail "GOOGLE_PROJECT_ID vazio (Google Cloud Console → Project ID)"
fi

if [[ -n "${GOOGLE_ADS_DEVELOPER_TOKEN:-}" ]]; then
  ok "GOOGLE_ADS_DEVELOPER_TOKEN definido"
else
  fail "GOOGLE_ADS_DEVELOPER_TOKEN vazio (ads.google.com → API Center)"
fi

# --- Meta / Pipeboard ---
echo
echo "-- Meta Ads (Pipeboard) --"
if [[ -n "${PIPEBOARD_API_TOKEN:-}" ]]; then
  ok "PIPEBOARD_API_TOKEN definido (auth por URL)"
else
  warn "PIPEBOARD_API_TOKEN vazio — usa login interativo no Cursor (Needs login)"
fi

# --- Gerar mcp.json local (não commitado) ---
echo
if [[ ! -f "$EXAMPLE_MCP" ]]; then
  fail "Falta $EXAMPLE_MCP"
  exit 1
fi

mkdir -p "$(dirname "$OUT_MCP")"

META_URL="https://meta-ads.mcp.pipeboard.co/"
if [[ -n "${PIPEBOARD_API_TOKEN:-}" ]]; then
  META_URL="https://meta-ads.mcp.pipeboard.co/?token=${PIPEBOARD_API_TOKEN}"
fi

PROJECT_ID="${GOOGLE_PROJECT_ID:-YOUR_GCP_PROJECT_ID}"
DEV_TOKEN="${GOOGLE_ADS_DEVELOPER_TOKEN:-YOUR_DEVELOPER_TOKEN}"

cat > "$OUT_MCP" <<EOF
{
  "mcpServers": {
    "google-ads": {
      "command": "pipx",
      "args": [
        "run",
        "--spec",
        "git+https://github.com/googleads/google-ads-mcp.git",
        "google-ads-mcp"
      ],
      "env": {
        "GOOGLE_PROJECT_ID": "${PROJECT_ID}",
        "GOOGLE_ADS_DEVELOPER_TOKEN": "${DEV_TOKEN}"
      }
    },
    "meta-ads": {
      "url": "${META_URL}"
    }
  }
}
EOF

ok "Gerado ${OUT_MCP}"
warn "Copia também para ~/.cursor/mcp.json (config global do Cursor Desktop) se o projeto não carregar MCP local"
warn "NÃO faças commit de .cursor/mcp.json nem de .env"

echo
echo "Próximos passos no Cursor:"
echo "  1) Settings → MCP → confirma google-ads e meta-ads"
echo "  2) Google: completa OAuth na 1ª ferramenta"
echo "  3) Meta: clica Needs login (ou usa PIPEBOARD_API_TOKEN)"
echo "  4) Testa: \"Que contas Google Ads tenho?\" / \"Lista contas Meta Ads\""
