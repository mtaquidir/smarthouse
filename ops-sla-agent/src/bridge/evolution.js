/**
 * Cliente Evolution API v2 — envio + parse de webhooks.
 * Docs típicas: POST /message/sendText/{instance}
 */

export function parseEvolutionWebhook(body = {}) {
  const event = body.event || body.type || "";
  const data = body.data || body;

  // Formatos comuns Evolution v1/v2
  const key = data.key || body.key || {};
  const remoteJid = key.remoteJid || data.remoteJid || data.chatId || null;
  const fromMe = Boolean(key.fromMe ?? data.fromMe);
  const messageId = key.id || data.id || null;
  const participant = key.participant || data.participant || null;
  const pushName = data.pushName || body.pushName || "";

  const text =
    data.message?.conversation ||
    data.message?.extendedTextMessage?.text ||
    data.text ||
    data.body ||
    messageTextFromContent(data.message) ||
    "";

  const isGroup = String(remoteJid || "").endsWith("@g.us");

  // Ignorar eventos que não são mensagens
  const isMessageEvent =
    !event ||
    /messages\.(upsert|set)|message/i.test(String(event)) ||
    Boolean(text);

  if (!isMessageEvent || !remoteJid) {
    return null;
  }

  return {
    id: messageId,
    chatId: remoteJid,
    isGroup,
    fromMe,
    senderName: pushName,
    participant,
    text: String(text).trim(),
    timestamp: data.messageTimestamp ? Number(data.messageTimestamp) * 1000 : Date.now(),
    source: "evolution",
    event,
  };
}

function messageTextFromContent(message) {
  if (!message || typeof message !== "object") return "";
  if (message.conversation) return message.conversation;
  if (message.extendedTextMessage?.text) return message.extendedTextMessage.text;
  if (message.imageMessage?.caption) return message.imageMessage.caption;
  return "";
}

export async function evolutionSendText(cfg, { chatId, text }) {
  if (!cfg.evolutionKey) {
    throw new Error("EVOLUTION_API_KEY em falta");
  }
  const url = `${cfg.evolutionUrl}/message/sendText/${encodeURIComponent(cfg.evolutionInstance)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      apikey: cfg.evolutionKey,
    },
    body: JSON.stringify({
      number: chatId,
      text,
    }),
  });
  const body = await res.text();
  if (!res.ok) {
    throw new Error(`Evolution send ${res.status}: ${body.slice(0, 300)}`);
  }
  let json = null;
  try {
    json = JSON.parse(body);
  } catch {
    json = { raw: body };
  }
  return { ok: true, provider: "evolution", result: json };
}

export async function evolutionFetchGroups(cfg) {
  const url = `${cfg.evolutionUrl}/group/fetchAllGroups/${encodeURIComponent(cfg.evolutionInstance)}?getParticipants=false`;
  const res = await fetch(url, {
    headers: { apikey: cfg.evolutionKey },
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Evolution groups ${res.status}: ${t.slice(0, 200)}`);
  }
  return res.json();
}
