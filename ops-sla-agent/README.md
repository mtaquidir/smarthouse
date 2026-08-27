# Agente SLA Ops + Ponte WhatsApp — Smart House

Responde no **grupo de operações**. Por defeito: **regras ($0)** + **DRY_RUN** (não envia).

## Arquitectura da ponte

```
WhatsApp grupo ops
    ↓ webhook / Baileys / cola manual
ponte (src/bridge)
    ↓ rules → (opcional) Ollama local
resposta
    ↓ dry-run: só log | live: Evolution/Baileys envia
```

## 0) Hub Cursor ↔ Codex (recomendado)

No VS Code, corre a task **Hub: start** ou:

```bash
cd agent-hub && npm start && npm run smoke
```

O Cursor deixa tarefas no mailbox; o Codex (local) faz claim/done.
Ver [`../AGENTS.md`](../AGENTS.md) e [`../CODEX.md`](../CODEX.md).

## 1) Teste sem WhatsApp ($0)


```bash
cd ops-sla-agent
cp .env.example .env
npm test
node src/cli.js demo
npm run bridge:paste
# escreve: nova OS 1042 iphone 11 ecrã
```

## 2) Ponte HTTP + simulador

```bash
npm run bridge
# noutro terminal:
curl -s http://127.0.0.1:8790/health
curl -s http://127.0.0.1:8790/simulate -H 'content-type: application/json' \
  -d '{"text":"nova OS 1100 iphone 12 ecrã","chatId":"120363@g.us"}'
```

Com `DRY_RUN=true` a resposta vem com prefixo `[dry-run]` e **não** é enviada.

## 3) Evolution API (recomendado para enviar de verdade)

```bash
# sobe Evolution
docker compose up -d

# no .env:
# DRY_RUN=false
# EVOLUTION_API_KEY=change-me
# EVOLUTION_INSTANCE=smarthouse-ops
# OPS_GROUP_JIDS=120363SEU_GRUPO@g.us

npm run bridge
```

1. Abre Evolution, cria instância `smarthouse-ops`, scaneia QR  
2. Webhook URL: `http://<teu-ip>:8790/webhook` (evento messages.upsert)  
3. Confirma JID do grupo em `GET /groups`  
4. Só depois: `DRY_RUN=false`

## 4) Baileys (WhatsApp Web directo no Node)

```bash
npm install
DRY_RUN=true npm run bridge:baileys
# scaneia QR — ainda em dry-run
# quando estiver OK: DRY_RUN=false npm run bridge:baileys
```

## 5) Ollama (frases soltas, $0 cloud)

```bash
ollama pull llama3.2
# no .env: ALLOW_OLLAMA=true
```

## Variáveis importantes

| Var | Default | Função |
|-----|---------|--------|
| `DRY_RUN` | `true` | Não envia ao WhatsApp |
| `OPS_GROUP_JIDS` | vazio | Só estes grupos |
| `TRIGGER_PREFIX` | vazio | Ex: `!ops` para só responder com prefixo |
| `ALLOW_OLLAMA` | `false` | Fallback LLM local |
| `EVOLUTION_*` | — | API de envio |

## Segurança

- Começa sempre com `DRY_RUN=true`  
- Define `OPS_GROUP_JIDS` antes de ir live  
- Não commits `.env` nem `data/baileys-auth/`
