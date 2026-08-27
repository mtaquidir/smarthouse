# Agent Hub — ponte Cursor ↔ Codex ↔ VS Code ↔ Ollama

Coordenação local para os dois agentes trabalharem sem gastar tokens cloud.

## Arranque (VS Code)

1. `Terminal → Run Task…`
2. Corre **Hub: start** e **Hub: smoke**
3. Ou:

```bash
cd agent-hub
npm start          # :8788
npm run smoke      # cria handoff para o Codex se Ollama/bridge precisarem validação
npm run mail -- list open
```

## Para o Codex (no VS Code)

Lê na raiz: [`AGENTS.md`](../AGENTS.md) e os mails abertos:

```bash
cd agent-hub && npm run mail -- list open
# claim
npm run mail -- claim <id> codex
# … faz o smoke local …
npm run mail -- done <id> codex "smoke ok; ollama llama3.2"
```

## Para o Cursor (cloud)

- Escreve tarefas no mailbox (`from: cursor`, `to: codex`)
- Não assume Ollama/WhatsApp locais
- Mantém `DRY_RUN=true` até o Codex fechar o smoke

## API

| Rota | Função |
|------|--------|
| `GET /health` | estado + Ollama |
| `GET/POST /mailbox` | handoffs |
| `POST /ollama/chat` | LLM local $0 |
| `POST /ops/reply` | agente SLA rules-first |

## Portas

| Serviço | Porta |
|---------|-------|
| agent-hub | 8788 |
| ops API | 8787 |
| ops bridge | 8790 |
| Ollama | 11434 |
