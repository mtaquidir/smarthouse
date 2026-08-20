# smarthouse

Integração do Cursor com plataformas de publicidade da **Smart House** (loja de reparações em Maputo):

- **Google Ads MCP** (oficial, read-only) — consultas às contas Google Ads a partir do Cursor.
- **Meta Ads MCP** (Pipeboard) — Facebook + Instagram.
- **`google-ads-setup/`** — projeto Node.js (`google-ads-api`) que cria uma campanha de Pesquisa a partir de `google-ads-setup/campaign-plan.json`.

Documentação de referência: `README.md`, `docs/ads-mcp-setup.md`, `google-ads-setup/README.md`.

## Cursor Cloud specific instructions

Contexto que não é óbvio a partir da documentação existente:

- **Toolchain**: Node.js e Python 3 vêm na imagem base. O update script acrescenta `pipx` (via `apt`, para trazer o backend `python3-venv` e ficar no PATH) e corre `npm install` em `google-ads-setup/` quando esse projeto existe na branch. Não é preciso reinstalar manualmente.
- **`.cursor/install.sh`** espelha exatamente a lógica do update script; serve como fonte de verdade quando o ambiente é gerido pelo repositório (`.cursor/environment.json`).
- **Executar o app de campanha**: `cd google-ads-setup && node create-campaign.mjs`. Requer os secrets `GOOGLE_ADS_DEVELOPER_TOKEN`, `GOOGLE_ADS_CLIENT_ID`, `GOOGLE_ADS_CLIENT_SECRET`, `GOOGLE_ADS_REFRESH_TOKEN`, `GOOGLE_ADS_CUSTOMER_ID` (opcionais: `GOOGLE_ADS_LOGIN_CUSTOMER_ID`, `DAILY_BUDGET_MICROS`, `CAMPAIGN_STATUS`). Sem credenciais, falha de forma limpa na validação (`Falta variável de ambiente: ...`) — isto é esperado.
- **Cuidado (escrita em produção)**: `create-campaign.mjs` faz `mutateResources`, ou seja **cria uma campanha real** na conta Google Ads indicada. Por omissão a campanha nasce `PAUSED` (`CAMPAIGN_STATUS`). Não correr contra uma conta real durante testes de ambiente.
- **`scripts/check-ads-mcp.sh`** é o "passo 0": lê `.env` (cópia de `.env.example`) e **gera `.cursor/mcp.json`** a partir de `.cursor/mcp.json.example`. Tanto `.env` como `.cursor/mcp.json` estão no `.gitignore` — nunca commitar.
- **MCP + Cloud Agents**: os ficheiros MCP no repo não autenticam o agente cloud. Os servidores MCP (Google Ads / Meta) têm de ser ligados na configuração MCP da conta/equipa Cursor, com OAuth/tokens válidos. O MCP oficial da Meta (`mcp.facebook.com/ads`) não autentica no Cursor — usar Pipeboard.
- **Lint/testes**: o repositório não define linters nem suíte de testes automatizados. A validação faz-se correndo os scripts acima.
