#!/usr/bin/env node
/**
 * Hub local: Cursor ↔ Codex ↔ Ollama ↔ ops-sla
 * Porta default 8788 (não colide com bridge 8790 / api 8787)
 */
import http from "node:http";
import { loadDotEnv } from "./load-env.js";
import { postMessage, listMessages, getMessage, claimMessage, doneMessage } from "./mailbox.js";
import { ollamaHealth, ollamaChat } from "./ollama-proxy.js";
import { opsReply } from "./ops-client.js";

loadDotEnv();

const PORT = Number(process.env.HUB_PORT || 8788);
const HOST = process.env.HUB_HOST || "127.0.0.1";

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${HOST}:${PORT}`);

    if (req.method === "GET" && url.pathname === "/health") {
      const ollama = await ollamaHealth();
      return json(res, 200, {
        ok: true,
        hub: "agent-hub",
        roles: ["cursor", "codex", "ollama", "ops-sla", "vscode"],
        ollama,
        docs: "Ver AGENTS.md na raiz do repo",
      });
    }

    if (req.method === "GET" && url.pathname === "/mailbox") {
      const items = listMessages({
        status: url.searchParams.get("status") || undefined,
        to: url.searchParams.get("to") || undefined,
        from: url.searchParams.get("from") || undefined,
      });
      return json(res, 200, { count: items.length, items });
    }

    if (req.method === "POST" && url.pathname === "/mailbox") {
      const body = await readJson(req);
      const msg = postMessage(body);
      return json(res, 201, msg);
    }

    const claimMatch = url.pathname.match(/^\/mailbox\/([^/]+)\/claim$/);
    if (req.method === "POST" && claimMatch) {
      const body = await readJson(req);
      return json(res, 200, claimMessage(claimMatch[1], body.agent || "codex"));
    }

    const doneMatch = url.pathname.match(/^\/mailbox\/([^/]+)\/done$/);
    if (req.method === "POST" && doneMatch) {
      const body = await readJson(req);
      return json(res, 200, doneMessage(doneMatch[1], body.agent || "codex", body.note || ""));
    }

    const getMatch = url.pathname.match(/^\/mailbox\/([^/]+)$/);
    if (req.method === "GET" && getMatch) {
      const msg = getMessage(getMatch[1]);
      if (!msg) return json(res, 404, { error: "not found" });
      return json(res, 200, msg);
    }

    if (req.method === "GET" && url.pathname === "/ollama/health") {
      return json(res, 200, await ollamaHealth());
    }

    if (req.method === "POST" && url.pathname === "/ollama/chat") {
      const body = await readJson(req);
      const out = await ollamaChat(
        { system: body.system || "Responde em PT, curto.", user: body.user || body.message || "" },
        { model: body.model, numPredict: body.numPredict }
      );
      return json(res, 200, out);
    }

    if (req.method === "POST" && url.pathname === "/ops/reply") {
      const body = await readJson(req);
      const out = await opsReply(body.message || body.text || "", {
        allowOllama: Boolean(body.allowOllama),
      });
      return json(res, 200, {
        reply: out.text,
        intent: out.intent,
        mode: out.mode,
        provider: out.provider,
        tokensUsed: out.tokensUsed,
      });
    }

    json(res, 404, {
      error: "rotas: /health /mailbox /ollama/health /ollama/chat /ops/reply",
    });
  } catch (e) {
    console.error("[hub]", e);
    json(res, 500, { error: String(e.message || e) });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[hub] http://${HOST}:${PORT}`);
  console.log("[hub] Cursor + Codex: leiam AGENTS.md e usem /mailbox");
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
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}
