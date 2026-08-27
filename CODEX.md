# Instruções para o Codex (VS Code)

És o agente **local**. O Cursor cloud já montou a ponte; o teu trabalho é validar na máquina do utilizador.

## Antes de editar código

1. Lê `AGENTS.md`
2. Corre:

```bash
cd agent-hub && npm run smoke && npm run mail -- list open
```

3. Faz `claim` dos mails `to: codex` com status `open`

## Checklist smoke

- [ ] `ollama serve` + modelo (`llama3.2` ou `qwen2.5:3b`)
- [ ] `GET http://127.0.0.1:8788/health` → `ollama.ok: true`
- [ ] `cd ops-sla-agent && npm test`
- [ ] `npm run bridge` + `/simulate` com dry-run
- [ ] Só depois propõe `DRY_RUN=false` (e pede JID do grupo ao humano)

## O que melhorar (se necessário)

- Tasks VS Code em `.vscode/tasks.json`
- Model default Ollama no `.env`
- Documentação se o smoke falhar no Windows/Mac

## O que NÃO fazer

- Não gastar tokens cloud se Ollama chega
- Não autenticar MCP / OAuth sem pedido do humano
- Não reescrever a arquitectura da ponte sem mail de handoff do Cursor
