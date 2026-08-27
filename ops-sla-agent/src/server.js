#!/usr/bin/env node
/**
 * API mínima para testar o agente sem gastar tokens.
 * POST /reply { "message": "status 1042", "allowLlm": false }
 */
import http from "node:http";
import { handleGroupMessage } from "./agent.js";
import { ollamaChat } from "./ollama.js";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const storePath = join(__dirname, "..", "data", "cases.json");
const PORT = Number(process.env.PORT || 8787);

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    return json(res, 200, { ok: true, mode: "rules-first", ollama: "optional", cloudTokensDefault: 0 });
  }

  if (req.method === "POST" && req.url === "/reply") {
    try {
      const body = await readJson(req);
      const message = body.message || body.text || "";
      if (!message) return json(res, 400, { error: "message obrigatório" });
      const allowLlm = Boolean(body.allowLlm || body.ollama);
      const out = await handleGroupMessage(message, {
        storePath,
        allowLlm,
        llmFn: allowLlm ? (prompt) => ollamaChat(prompt) : undefined,
        autoSend: body.autoSend !== false,
      });
      return json(res, 200, {
        reply: out.text,
        intent: out.intent,
        mode: out.mode,
        provider: out.provider,
        tokensUsed: out.tokensUsed,
        autoSend: out.autoSend,
      });
    } catch (e) {
      return json(res, 500, { error: String(e.message || e) });
    }
  }

  json(res, 404, { error: "use GET /health ou POST /reply" });
});

server.listen(PORT, () => {
  console.log(`ops-sla-agent em http://127.0.0.1:${PORT} (rules-first, 0 tokens)`);
});

function json(res, status, data) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data, null, 2));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}
