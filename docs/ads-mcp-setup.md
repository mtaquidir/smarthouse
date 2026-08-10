# Setup MCP: Google Ads + Meta (Facebook / Instagram)

Este projeto usa servidores MCP oficiais/comunitários para o Cursor falar com as contas de anúncios.

## O que funciona no Cursor hoje

| Plataforma | Servidor | Capacidade | Auth no Cursor |
|---|---|---|---|
| Google Ads | Oficial (`googleads/google-ads-mcp`) | Leitura (campanhas, métricas, GAQL) | OAuth / ADC + developer token |
| Meta Ads (FB + IG) | Pipeboard (`meta-ads.mcp.pipeboard.co`) | Leitura e escrita | Login OAuth no Cursor (recomendado) |
| Meta Ads oficial | `mcp.facebook.com/ads` | Leitura e escrita | **Não funciona no Cursor** (OAuth ainda não allowlista o Cursor) |

## 1) Google Ads

### Credenciais necessárias
1. Projeto no [Google Cloud](https://console.cloud.google.com/) com a **Google Ads API** ativa
2. **Developer token** da [Google Ads API Center](https://ads.google.com/aw/apicenter)
3. Login Google com acesso às contas Ads (OAuth na primeira utilização)

### Configuração Cursor
1. Copia `.cursor/mcp.json.example` para a config MCP do Cursor:
   - Desktop: `~/.cursor/mcp.json` (ou Settings → MCP)
2. Substitui:
   - `YOUR_GCP_PROJECT_ID`
   - `YOUR_DEVELOPER_TOKEN`
3. Garante que tens `pipx` instalado (`python3 -m pip install --user pipx`)
4. Reinicia / reativa o servidor MCP `google-ads`
5. Na primeira chamada, completa o OAuth Google

### Testes rápidos
- "Que contas Google Ads tenho acesso?"
- "Como estão as campanhas ativas esta semana?"
- "Top campanhas por gasto nos últimos 7 dias"

## 2) Meta Ads (Facebook + Instagram)

Usa o MCP remoto da Pipeboard (funciona no Cursor; o oficial da Meta ainda falha no OAuth).

### Opção A — Login interativo (recomendado)
No `mcp.json`:

```json
{
  "mcpServers": {
    "meta-ads": {
      "url": "https://meta-ads.mcp.pipeboard.co/"
    }
  }
}
```

Depois: Settings → MCP → `meta-ads` → **Needs login** → autoriza a conta Meta Business.

### Opção B — Token Pipeboard
1. Cria token em [pipeboard.co/api-tokens](https://pipeboard.co/api-tokens)
2. Usa:

```json
{
  "mcpServers": {
    "meta-ads": {
      "url": "https://meta-ads.mcp.pipeboard.co/?token=YOUR_PIPEBOARD_TOKEN"
    }
  }
}
```

**Nunca commits tokens** neste repositório.

### Testes rápidos
- "Lista as minhas contas Meta Ads"
- "Campanhas ativas no Facebook e Instagram"
- "Performance dos anúncios dos últimos 7 dias"

## 3) Cloud Agents

Os MCPs deste agente cloud só ficam disponíveis se estiverem ligados na configuração MCP da tua conta/equipa Cursor. Ficheiros no repo **não** autenticam sozinhos o agente cloud — precisas de:

1. Adicionar os servidores no Cursor (MCP settings)
2. Completar OAuth / tokens
3. Garantir que o ambiente cloud tem acesso a esses MCP servers

## Segurança
- Não commits `mcp.json` com tokens reais
- Usa `.example` + secrets locais / variáveis de ambiente
- Em Meta, começa com permissões de leitura se possível
- Google Ads MCP oficial é read-only por desenho
