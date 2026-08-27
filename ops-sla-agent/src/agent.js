import { classifyMessage } from "./classify.js";
import { craftReply, tinyLlmPrompt } from "./respond.js";
import { loadStore, saveStore } from "./tracker.js";

/**
 * Agente principal — por defeito 0 tokens (regras).
 * LLM opcional via Ollama local (--ollama) quando needsLlm.
 */
export async function handleGroupMessage(message, options = {}) {
  const storePath = options.storePath;
  const store = loadStore(storePath);
  const classification = classifyMessage(message);

  let llmReply = null;
  let tokensUsed = 0;
  let provider = "rules";

  if (classification.needsLlm && options.allowLlm && typeof options.llmFn === "function") {
    const prompt = tinyLlmPrompt(message);
    const out = await options.llmFn(prompt);
    llmReply = out?.text || String(out || "");
    tokensUsed = out?.tokensUsed || 0;
    provider = out?.provider || "llm";
  }

  const result = craftReply(classification, store, {
    allowLlm: options.allowLlm,
    llmReply,
    autoSend: options.autoSend,
  });

  saveStore(store, storePath);

  return {
    ...result,
    tokensUsed: result.mode === "llm" ? tokensUsed : 0,
    provider: result.mode === "llm" ? provider : "rules",
    intent: classification.intent,
    confidence: classification.confidence,
    classification,
    promptPreview:
      classification.needsLlm && options.allowLlm ? tinyLlmPrompt(message) : null,
  };
}

export function estimateTokens(text = "") {
  return Math.ceil(String(text).length / 4);
}
