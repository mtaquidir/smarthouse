# Agente SLA Ops — Smart House (0$ para testar)

Responde **por ti** no grupo de operações. Por defeito usa **regras locais (0 tokens)**.  
Se tiveres **Ollama + VS Code** na máquina, frases soltas podem ir ao modelo local (**$0 cloud**).

## Como poupar

| Modo | Custo | Uso |
|------|-------|-----|
| `rules` (padrão) | **$0** | nova OS, status, board, atribuir, entregue |
| `--ollama` | **$0 cloud** (CPU/GPU local) | só quando as regras não entendem |
| APIs cloud (OpenAI etc.) | tokens pagos | **não uses** para testar |

## No VS Code (local)

```bash
cd ops-sla-agent
node src/cli.js demo
node src/cli.js "nova OS 1042 iphone 11 ecrã"
node src/cli.js "OS 1042 atribuir Ana"
node src/cli.js "board"
```

Copia a resposta → cola no WhatsApp.

### Com Ollama

```bash
ollama pull llama3.2
# ou mais leve: ollama pull qwen2.5:3b
# OLLAMA_MODEL=qwen2.5:3b

node src/cli.js --check-ollama
node src/cli.js --ollama "cliente quer saber se o iPhone fica pronto hoje"
```

## Fluxo de teste (recomendado)

1. Regras para 90% das msgs do grupo  
2. Ollama só no resto  
3. Tu colas a resposta (ainda controlas o envio)  
4. Quando estiver bom, ligamos auto-envio ao WhatsApp

## API

```bash
node src/server.js
curl -s http://127.0.0.1:8787/reply -H 'content-type: application/json' \
  -d '{"message":"board","allowLlm":false}'
```
