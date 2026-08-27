#!/usr/bin/env node
/**
 * Ponte HTTP: recebe webhooks Evolution → agente SLA → responde no grupo.
 *
 * Por defeito DRY_RUN=true (não envia).
 *
 * Arranque:
 *   cp .env.example .env
 *   node src/bridge/server.js
 *
 * Simular sem WhatsApp:
 *   node src/bridge/server.js
 *   curl -s localhost:8790/simulate -H 'content-type: application/json' \
 *     -d '{"text":"nova OS 1100 iphone 12 ecrã","chatId":"120363@g.us"}'
 */
import http from "node:http";
import { loadDotEnv } from "./load-env.js";
import { loadConfig, summarizeConfig } from "./config.js";
import { routeMessage } from "./router.js";
import { parseEvolutionWebhook, evolutionSendText, evolutionFetchGroups } from "./evolution.js";

loadDotEnv();

const cfg = loadConfig();

const send = async (outbound) => evolutionSendText(cfg, outbound);

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/health") {
      return json(res, 200, {
        ok: true,
        bridge: "ops-sla",
        config: summarizeConfig(cfg),
      });
    }

    if (req.method === "GET" && req.url === "/groups") {
      if (cfg.dryRun && !cfg.evolutionKey) {
        return json(res, 200, {
          note: "Define EVOLUTION_API_KEY e DRY_RUN=false para listar grupos reais",
          exampleJid: "120363XXXXXXXXX@g.us",
        });
      }
      const groups = await evolutionFetchGroups(cfg);
      return json(res, 200, groups);
    }

    if (req.method === "POST" && (req.url === "/webhook" || req.url === "/webhook/evolution")) {
      const body = await readJson(req);
      const inbound = parseEvolutionWebhook(body);
      if (!inbound) {
        return json(res, 200, { handled: false, reason: "ignored_event" });
      }
      const result = await routeMessage(inbound, cfg, { send });
      logResult(result);
      return json(res, 200, sanitize(result));
    }

    if (req.method === "POST" && req.url === "/simulate") {
      const body = await readJson(req);
      const inbound = {
        id: `sim-${Date.now()}`,
        chatId: body.chatId || cfg.opsGroupJids[0] || "ops-group@g.us",
        isGroup: true,
        fromMe: false,
        senderName: body.senderName || "tester",
        text: body.text || body.message || "",
        source: "simulate",
      };
      const result = await routeMessage(inbound, cfg, { send });
      logResult(result);
      return json(res, 200, sanitize(result));
    }

    json(res, 404, {
      error: "rotas: GET /health | GET /groups | POST /webhook | POST /simulate",
    });
  } catch (e) {
    console.error("[bridge]", e);
    json(res, 500, { error: String(e.message || e) });
  }
});

server.listen(cfg.port, cfg.host, () => {
  console.log(`[bridge] http://${cfg.host}:${cfg.port}`);
  console.log(`[bridge] config`, summarizeConfig(cfg));
  if (cfg.dryRun) {
    console.log("[bridge] DRY_RUN=true — respostas NÃO são enviadas ao WhatsApp");
  }
});

function logResult(result) {
  if (!result.handled) {
    console.log(`[bridge] skip: ${result.reason}`);
    return;
  }
  console.log(
    `[bridge] ${result.agent?.intent}/${result.agent?.mode} → ${result.outbound?.chatId} dryRun=${result.outbound?.dryRun}`
  );
  console.log(result.outbound?.text);
}

function sanitize(result) {
  return {
    handled: result.handled,
    reason: result.reason,
    agent: result.agent,
    outbound: result.outbound
      ? {
          chatId: result.outbound.chatId,
          text: result.outbound.text,
          dryRun: result.outbound.dryRun,
        }
      : null,
    sent: result.sent,
  };
}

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
