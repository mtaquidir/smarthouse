# Protocolo multi-agente — Smart House

Este ficheiro é a **fonte de verdade** para **Cursor** (cloud/IDE) e **Codex** (VS Code local).
Os dois agentes devem ler isto antes de alterar a ponte WhatsApp / Ollama.

## Papéis (para não duplicar trabalho nem gastar tokens)

| Agente | Onde corre | Faz | Não faz |
|--------|------------|-----|---------|
| **Cursor** | Cloud / Cursor IDE | Arquitectura, PRs, bridge WhatsApp, testes CI-like | Assumir que vê o teu WhatsApp/Ollama local |
| **Codex** | VS Code local | Validar Ollama, QR Evolution/Baileys, tasks VS Code, smoke local | Reescrever a arquitectura sem handoff |
| **Ollama** | Localhost `:11434` | LLM barato ($0 cloud) para frases soltas | Substituir regras SLA (rules-first) |
| **VS Code** | Desktop | Terminal, tasks, abrir hub/mailbox | — |

## Regras de custo

1. **Rules-first** no `ops-sla-agent` — 0 tokens para OS/status/board.
2. **Ollama** só se `ALLOW_OLLAMA=true` ou `--ollama`.
3. **Nunca** chamar APIs cloud de LLM para testar a ponte.
4. `DRY_RUN=true` até Codex confirmar smoke local.

## Handoff Cursor ↔ Codex

Usar o **mailbox** do hub (ficheiros + HTTP):

```bash
cd agent-hub
npm start                    # http://127.0.0.1:8788
npm run mail -- list
npm run mail -- post cursor codex "título" "corpo"
npm run mail -- claim <id> codex
npm run mail -- done <id> codex "nota"
```

Ou HTTP:

- `GET  /health`
- `GET  /mailbox?status=open`
- `POST /mailbox` `{ "from":"cursor", "to":"codex", "title":"...", "body":"..." }`
- `POST /mailbox/:id/claim` `{ "agent":"codex" }`
- `POST /mailbox/:id/done` `{ "agent":"codex", "note":"..." }`
- `POST /ollama/chat` `{ "system":"...", "user":"..." }` — proxy local
- `POST /ops/reply` `{ "message":"board" }` — encaminha ao agente SLA

## Convenções

- Mensagens do mailbox em **português**.
- IDs de agentes: `cursor` | `codex` | `human` | `ops-sla`.
- Alterações de código: branch `cursor/...-7879` (Cursor) ou `codex/...` (Codex); abrir/actualizar o mesmo PR quando possível.
- Não autenticar MCPs nem pedir OAuth sem pedido explícito do humano.

## Estado actual da ponte

- `ops-sla-agent/` — agente SLA + bridge Evolution/Baileys/paste
- `agent-hub/` — coordenação Cursor↔Codex↔Ollama↔VS Code
- PR activo: ver GitHub `smarthouse` branch `cursor/agente-sla-reprecos-ops-7879`
