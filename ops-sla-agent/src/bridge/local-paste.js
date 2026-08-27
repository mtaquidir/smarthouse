#!/usr/bin/env node
/**
 * Ponte local sem Evolution: lê mensagens do stdin e imprime a resposta.
 * Útil no VS Code enquanto o WhatsApp Web está aberto (copiar/colar).
 *
 *   node src/bridge/local-paste.js
 *   > nova OS 1201 samsung a54 bateria
 */
import readline from "node:readline";
import { loadDotEnv } from "./load-env.js";
import { loadConfig, summarizeConfig } from "./config.js";
import { routeMessage } from "./router.js";

loadDotEnv();

const cfg = { ...loadConfig(), dryRun: true };

console.log("[local-paste] modo cola-resposta (dry-run). Ctrl+C para sair.");
console.log("[local-paste]", summarizeConfig(cfg));
console.log('Escreve a msg do grupo e Enter:\n');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.setPrompt("> ");
rl.prompt();

rl.on("line", async (line) => {
  const text = line.trim();
  if (!text) {
    rl.prompt();
    return;
  }
  if (text === "/quit" || text === "/exit") {
    rl.close();
    return;
  }
  try {
    const result = await routeMessage(
      {
        chatId: cfg.opsGroupJids[0] || "local-ops@g.us",
        isGroup: true,
        fromMe: false,
        text,
        senderName: "local",
      },
      cfg,
      { send: async () => ({ ok: true, dryRun: true }) }
    );
    if (!result.handled) {
      console.log(`(ignorado: ${result.reason})`);
    } else {
      console.log("\n--- resposta para colar no WhatsApp ---");
      console.log(result.outbound.text.replace(/^\[dry-run\]\n/, ""));
      console.log("---");
      console.log(
        JSON.stringify(
          { intent: result.agent.intent, mode: result.agent.mode, tokens: result.agent.tokensUsed },
          null,
          0
        )
      );
    }
  } catch (e) {
    console.error(e.message || e);
  }
  rl.prompt();
});
