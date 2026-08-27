# smarthouse

## Agente + ponte WhatsApp (ops SLA)

```bash
cd ops-sla-agent
cp .env.example .env
npm test
npm run bridge          # webhook Evolution + /simulate
npm run bridge:paste    # cola msgs no terminal (VS Code)
```

`DRY_RUN=true` por defeito — zero envios reais. Ollama local opcional (`ALLOW_OLLAMA=true`).

Ver [ops-sla-agent/README.md](ops-sla-agent/README.md).
