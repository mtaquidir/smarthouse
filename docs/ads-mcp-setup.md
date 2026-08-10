# Setup MCP: Google Ads + Meta (Facebook / Instagram)

## Arranque rápido (ordem recomendada)

### Passo 0 — Local
```bash
cp .env.example .env
# edita .env com as credenciais
chmod +x scripts/check-ads-mcp.sh
./scripts/check-ads-mcp.sh
```

O script gera `.cursor/mcp.json` (ignorado pelo git) a partir do `.env`.

No Cursor Desktop, se o MCP do projeto não carregar, copia para `~/.cursor/mcp.json`.

---

## Passo 1 — Google Ads (oficial, read-only)

### 1.1 Obter credenciais
1. Cria/abre um projeto no [Google Cloud Console](https://console.cloud.google.com/)
2. Ativa a API **Google Ads API**
3. Copia o **Project ID** → `GOOGLE_PROJECT_ID`
4. Em [Google Ads → API Center](https://ads.google.com/aw/apicenter), copia o **Developer token** → `GOOGLE_ADS_DEVELOPER_TOKEN`
5. Instala `pipx` (necessário para o MCP oficial):
   ```bash
   python3 -m pip install --user pipx
   python3 -m pipx ensurepath
   ```

### 1.2 Ligar no Cursor
1. Corre `./scripts/check-ads-mcp.sh`
2. Settings → MCP → ativa `google-ads`
3. Na 1ª pergunta, completa o **OAuth Google** (conta com acesso às contas Ads)

### 1.3 Testes
- "Que contas Google Ads tenho acesso?"
- "Campanhas ativas esta semana"
- "Top campanhas por gasto nos últimos 7 dias"

Ferramentas típicas: `list_accessible_customers`, `search` (GAQL), `get_resource_metadata`.

---

## Passo 2 — Meta Ads / Facebook + Instagram (Pipeboard)

> O MCP oficial `https://mcp.facebook.com/ads` **ainda não autentica no Cursor** (OAuth não allowlista o redirect do Cursor). Usa Pipeboard.

### 2.1 Opção A — Login interativo (mais simples)
No `mcp.json` (já gerado pelo script se `PIPEBOARD_API_TOKEN` estiver vazio):

```json
"meta-ads": { "url": "https://meta-ads.mcp.pipeboard.co/" }
```

1. Settings → MCP → `meta-ads` → **Needs login**
2. Autoriza a conta Meta Business com acesso às Ad Accounts

### 2.2 Opção B — Token Pipeboard
1. Cria token em [pipeboard.co/api-tokens](https://pipeboard.co/api-tokens)
2. Coloca em `.env` → `PIPEBOARD_API_TOKEN=...`
3. Volta a correr `./scripts/check-ads-mcp.sh`

### 2.3 Testes
- "Lista as minhas contas Meta Ads"
- "Campanhas ativas no Facebook e Instagram"
- "Performance dos anúncios dos últimos 7 dias"

---

## O que funciona no Cursor

| Plataforma | Servidor | Modo | Auth |
|---|---|---|---|
| Google Ads | Oficial `googleads/google-ads-mcp` | Leitura | OAuth + developer token |
| Meta (FB+IG) | Pipeboard remoto | Leitura/escrita | Needs login ou token |
| Meta oficial | `mcp.facebook.com/ads` | — | **Bloqueado no Cursor** |

## Cloud Agents
Ficheiros no repo **não** autenticam o agente cloud. Os MCP têm de estar ligados na configuração MCP da conta/equipa Cursor, com OAuth/tokens válidos.

## Segurança
- `.env` e `.cursor/mcp.json` estão no `.gitignore`
- Nunca commits tokens
- Em Meta, começa com leitura se possível
- Google Ads MCP oficial é read-only
