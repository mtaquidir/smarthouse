#!/usr/bin/env node
/**
 * Ponte Baileys (WhatsApp Web local) — opcional.
 * Requer: npm install (dependency @whiskeysockets/baileys)
 *
 * DRY_RUN=true por defeito.
 * Na 1ª corrida imprime QR no terminal — scaneia com o telemóvel.
 *
 *   DRY_RUN=true node src/bridge/baileys.js
 */
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadDotEnv } from "./load-env.js";
import { loadConfig, summarizeConfig } from "./config.js";
import { routeMessage } from "./router.js";

loadDotEnv();

const __dirname = dirname(fileURLToPath(import.meta.url));
const authDir = join(__dirname, "..", "..", "data", "baileys-auth");

async function main() {
  let makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion;
  try {
    const baileys = await import("@whiskeysockets/baileys");
    makeWASocket = baileys.default || baileys.makeWASocket;
    useMultiFileAuthState = baileys.useMultiFileAuthState;
    DisconnectReason = baileys.DisconnectReason;
    fetchLatestBaileysVersion = baileys.fetchLatestBaileysVersion;
  } catch {
    console.error(
      "Baileys não instalado. Corre: npm install @whiskeysockets/baileys pino\n" +
        "Ou usa a ponte Evolution: node src/bridge/server.js"
    );
    process.exit(1);
  }

  const pino = (await import("pino")).default;
  const cfg = loadConfig();
  mkdirSync(authDir, { recursive: true });
  console.log("[baileys]", summarizeConfig(cfg));

  const { state, saveCreds } = await useMultiFileAuthState(authDir);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: "silent" }),
    printQRInTerminal: true,
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", (u) => {
    const { connection, lastDisconnect, qr } = u;
    if (qr) console.log("[baileys] Escaneia o QR no terminal com o WhatsApp.");
    if (connection === "open") console.log("[baileys] ligado");
    if (connection === "close") {
      const code = lastDisconnect?.error?.output?.statusCode;
      console.log("[baileys] desligado", code, code === DisconnectReason.loggedOut ? "(logout)" : "");
    }
  });

  const send = async ({ chatId, text }) => {
    await sock.sendMessage(chatId, { text });
    return { ok: true, provider: "baileys" };
  };

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify") return;
    for (const m of messages) {
      const remoteJid = m.key?.remoteJid;
      const text =
        m.message?.conversation ||
        m.message?.extendedTextMessage?.text ||
        m.message?.imageMessage?.caption ||
        "";
      if (!text) continue;
      const inbound = {
        id: m.key?.id,
        chatId: remoteJid,
        isGroup: String(remoteJid || "").endsWith("@g.us"),
        fromMe: Boolean(m.key?.fromMe),
        senderName: m.pushName || "",
        participant: m.key?.participant,
        text,
        source: "baileys",
      };
      try {
        const result = await routeMessage(inbound, cfg, { send });
        if (result.handled) {
          console.log("[baileys] reply", result.agent?.intent, cfg.dryRun ? "(dry-run)" : "(sent)");
          if (cfg.dryRun) console.log(result.outbound.text);
        }
      } catch (e) {
        console.error("[baileys] erro", e.message || e);
      }
    }
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
