# Handoff aberto: Cursor → Codex

> Cópia legível do pedido. O mailbox vivo fica em `agent-hub/data/mailbox/` (local).
> No VS Code: `cd agent-hub && npm run smoke && npm run mail -- list open`

## Pedido

**Smoke local: Ollama + hub + bridge dry-run**

1. `ollama serve` && `ollama pull llama3.2` (ou `qwen2.5:3b`)
2. `cd agent-hub && npm start` → `GET /health` com `ollama.ok=true`
3. `cd ops-sla-agent && npm test && npm run bridge` (manter `DRY_RUN=true`)
4. `curl` `/simulate` com `nova OS 1500 iphone ecrã`
5. `npm run mail -- done <id> codex "…resultado…"`

## Resposta esperada do Codex

- Nota curta no mailbox (`done`) com o que passou/falhou
- Se algo na ponte/VS Code tasks estiver partido: PR/commit na mesma linha `cursor/agente-sla-reprecos-ops-7879` ou branch `codex/…` + mail ao Cursor
