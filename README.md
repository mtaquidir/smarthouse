# smarthouse

## Ponte multi-agente (Cursor + Codex + Ollama + VS Code)

```bash
# 1) Hub de coordenação
cd agent-hub && npm start          # :8788
cd agent-hub && npm run smoke      # handoff → Codex

# 2) Agente ops + WhatsApp (dry-run)
cd ops-sla-agent && npm test && npm run bridge
```

- **Cursor / Codex**: leiam [`AGENTS.md`](AGENTS.md) e [`CODEX.md`](CODEX.md)
- **VS Code**: `Terminal → Run Task` (Hub / Ollama / Ops bridge)
- **Tokens**: rules-first + Ollama local = $0 cloud

Detalhes: [agent-hub/README.md](agent-hub/README.md) · [ops-sla-agent/README.md](ops-sla-agent/README.md)
