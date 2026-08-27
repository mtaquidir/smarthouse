/**
 * Cliente Ollama local — $0 tokens cloud.
 * Requer: ollama serve + modelo puxado (ex: llama3.2 ou qwen2.5:3b).
 *
 * Env:
 *   OLLAMA_HOST   default http://127.0.0.1:11434
 *   OLLAMA_MODEL  default llama3.2
 */

const DEFAULT_HOST = process.env.OLLAMA_HOST || "http://127.0.0.1:11434";
const DEFAULT_MODEL = process.env.OLLAMA_MODEL || "llama3.2";

export async function ollamaChat(prompt, options = {}) {
  const host = options.host || DEFAULT_HOST;
  const model = options.model || DEFAULT_MODEL;
  const system = prompt.system || "";
  const user = prompt.user || "";

  const res = await fetch(`${host}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      options: {
        temperature: 0.2,
        num_predict: 120, // respostas curtas = menos compute local
      },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Ollama ${res.status}: ${body.slice(0, 200)}`);
  }

  const data = await res.json();
  const text = data?.message?.content?.trim() || "";
  // Tokens locais — reportamos para métrica, custo cloud = 0
  const tokensUsed =
    (data?.prompt_eval_count || 0) + (data?.eval_count || 0) || approx(system, user, text);

  return { text, tokensUsed, provider: "ollama", model, cloudCost: 0 };
}

export async function ollamaAvailable(host = DEFAULT_HOST) {
  try {
    const res = await fetch(`${host}/api/tags`, { signal: AbortSignal.timeout(1500) });
    if (!res.ok) return { ok: false, models: [] };
    const data = await res.json();
    const models = (data.models || []).map((m) => m.name);
    return { ok: true, models, host };
  } catch {
    return { ok: false, models: [], host };
  }
}

function approx(system, user, text) {
  return Math.ceil((String(system) + String(user) + String(text)).length / 4);
}
