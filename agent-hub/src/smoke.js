#!/usr/bin/env node
import { ollamaHealth } from "./ollama-proxy.js";
import { listMessages, postMessage } from "./mailbox.js";
import { opsReply } from "./ops-client.js";

const ollama = await ollamaHealth();
const open = listMessages({ status: "open" });
const ops = await opsReply("ajuda");

console.log(
  JSON.stringify(
    {
      ollama,
      mailboxOpen: open.length,
      opsSample: { intent: ops.intent, mode: ops.mode, tokensUsed: ops.tokensUsed },
      tip: ollama.ok
        ? "Ollama OK — Codex pode activar ALLOW_OLLAMA=true"
        : "Ollama offline — no VS Code: ollama serve && ollama pull llama3.2",
    },
    null,
    2
  )
);

// Seed de handoff se mailbox vazio (idempotente por título)
if (!open.some((m) => m.title.includes("Smoke local"))) {
  const msg = postMessage({
    from: "cursor",
    to: "codex",
    title: "Smoke local: Ollama + hub + bridge dry-run",
    body: [
      "Pedido do Cursor para o Codex (VS Code local):",
      "1) ollama serve && ollama pull llama3.2 (ou qwen2.5:3b)",
      "2) cd agent-hub && npm start  → GET /health deve mostrar ollama.ok=true",
      "3) cd ops-sla-agent && npm test && npm run bridge (DRY_RUN)",
      "4) curl /simulate com 'nova OS 1500 iphone ecrã'",
      "5) Marca este mail done com nota do que passou/falhou",
      "Não ponhas DRY_RUN=false sem confirmar o JID do grupo.",
    ].join("\n"),
    tags: ["smoke", "ollama", "bridge"],
  });
  console.log("handoff criado:", msg.id);
}
