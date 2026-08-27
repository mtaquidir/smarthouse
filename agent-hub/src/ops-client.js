import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OPS_AGENT = join(__dirname, "..", "..", "ops-sla-agent", "src", "agent.js");
const OPS_OLLAMA = join(__dirname, "..", "..", "ops-sla-agent", "src", "ollama.js");

/**
 * Encaminha uma mensagem ao ops-sla-agent (rules-first).
 */
export async function opsReply(message, options = {}) {
  const agentMod = await import(pathToFileURL(OPS_AGENT).href);
  const allowOllama = Boolean(options.allowOllama);
  let llmFn;
  if (allowOllama) {
    const ollamaMod = await import(pathToFileURL(OPS_OLLAMA).href);
    llmFn = (prompt) => ollamaMod.ollamaChat(prompt);
  }
  return agentMod.handleGroupMessage(message, {
    allowLlm: allowOllama,
    llmFn,
    storePath: options.storePath,
    autoSend: false,
  });
}
