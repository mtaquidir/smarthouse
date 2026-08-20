# smarthouse

Integração Cursor ↔ anúncios:

- **Google Ads** — MCP oficial (leitura)
- **Meta Ads (Facebook / Instagram)** — MCP Pipeboard (leitura/escrita; o oficial da Meta ainda não autentica no Cursor)

## Arranque

```bash
cp .env.example .env   # preenche GOOGLE_* (e opcionalmente PIPEBOARD_API_TOKEN)
./scripts/check-ads-mcp.sh
```

Depois no Cursor: **Settings → MCP** → ativa `google-ads` e `meta-ads` → completa OAuth / Needs login.

Guia completo: [docs/ads-mcp-setup.md](docs/ads-mcp-setup.md)
