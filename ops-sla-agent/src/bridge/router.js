import { handleGroupMessage } from "../agent.js";
import { ollamaChat } from "../ollama.js";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_STORE = join(__dirname, "..", "..", "data", "cases.json");

/**
 * Normaliza eventos de diferentes fontes (Evolution, simulador, Baileys)
 * para um formato único.
 */
export function normalizeInbound(raw = {}) {
  return {
    id: raw.id || raw.key?.id || raw.messageId || null,
    chatId: raw.chatId || raw.remoteJid || raw.from || raw.groupJid || null,
    isGroup: Boolean(
      raw.isGroup ??
        String(raw.chatId || raw.remoteJid || raw.from || "").includes("@g.us")
    ),
    fromMe: Boolean(raw.fromMe),
    senderName: raw.senderName || raw.pushName || raw.participant || "ops",
    participant: raw.participant || raw.sender || null,
    text: String(raw.text || raw.body || raw.message || "").trim(),
    timestamp: raw.timestamp || Date.now(),
    raw,
  };
}

/**
 * Decide se a ponte deve processar esta mensagem.
 */
export function shouldHandle(msg, cfg) {
  if (!msg.text) return { ok: false, reason: "empty" };
  if (msg.fromMe) return { ok: false, reason: "fromMe" };
  if (!msg.isGroup) return { ok: false, reason: "not_group" };

  for (const p of cfg.botPrefixes) {
    if (msg.text.startsWith(p)) return { ok: false, reason: "bot_echo" };
  }

  if (cfg.opsGroupJids.length) {
    const allowed = cfg.opsGroupJids.some(
      (j) => msg.chatId === j || msg.chatId?.startsWith(j) || j === msg.chatId
    );
    if (!allowed) return { ok: false, reason: "group_filtered" };
  }

  if (cfg.triggerPrefix) {
    if (!msg.text.toLowerCase().startsWith(cfg.triggerPrefix.toLowerCase())) {
      return { ok: false, reason: "no_trigger" };
    }
  }

  return { ok: true };
}

export function stripTrigger(text, cfg) {
  if (!cfg.triggerPrefix) return text;
  const re = new RegExp(`^${escapeRe(cfg.triggerPrefix)}\\s*`, "i");
  return text.replace(re, "").trim() || text;
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Ponte: mensagem inbound → agente → outbound planeado.
 */
export async function routeMessage(raw, cfg, deps = {}) {
  const msg = normalizeInbound(raw);
  const gate = shouldHandle(msg, cfg);
  if (!gate.ok) {
    return { handled: false, reason: gate.reason, msg };
  }

  const text = stripTrigger(msg.text, cfg);
  const storePath = cfg.storePath || deps.storePath || DEFAULT_STORE;

  const agentOut = await handleGroupMessage(text, {
    storePath,
    allowLlm: cfg.allowOllama,
    llmFn: cfg.allowOllama
      ? (prompt) =>
          ollamaChat(prompt, { host: cfg.ollamaHost, model: cfg.ollamaModel })
      : undefined,
    autoSend: !cfg.dryRun,
  });

  let replyText = agentOut.text || "";
  if (cfg.dryRun) {
    replyText = `[dry-run]\n${replyText}`;
  } else if (!replyText.startsWith("[ops-sla]")) {
    // marca leve para anti-loop se alguém reencaminhar
    replyText = replyText;
  }

  if (replyText.length > cfg.maxReplyChars) {
    replyText = replyText.slice(0, cfg.maxReplyChars - 1) + "…";
  }

  const outbound = {
    chatId: msg.chatId,
    text: replyText,
    dryRun: cfg.dryRun,
    quotedId: msg.id,
  };

  let sent = null;
  if (typeof deps.send === "function") {
    if (cfg.dryRun) {
      sent = { ok: true, dryRun: true, skipped: true };
    } else {
      sent = await deps.send(outbound);
    }
  }

  return {
    handled: true,
    msg,
    agent: {
      intent: agentOut.intent,
      mode: agentOut.mode,
      provider: agentOut.provider,
      tokensUsed: agentOut.tokensUsed,
      needsLlm: agentOut.needsLlm,
    },
    outbound,
    sent,
  };
}
