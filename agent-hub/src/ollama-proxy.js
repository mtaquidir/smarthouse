/**
 * Proxy Ollama partilhado por Cursor, Codex e VS Code tasks.
 */
const DEFAULT_HOST = process.env.OLLAMA_HOST || "http://127.0.0.1:11434";
const DEFAULT_MODEL = process.env.OLLAMA_MODEL || "llama3.2";

export async function ollamaHealth(host = DEFAULT_HOST) {
  try {
    const res = await fetch(`${host}/api/tags`, { signal: AbortSignal.timeout(2000) });
    if (!res.ok) return { ok: false, host, error: `HTTP ${res.status}` };
    const data = await res.json();
    return {
      ok: true,
      host,
      models: (data.models || []).map((m) => m.name),
      defaultModel: DEFAULT_MODEL,
    };
  } catch (e) {
    return { ok: false, host, error: String(e.message || e) };
  }
}

export async function ollamaChat({ system = "", user = "" }, options = {}) {
  const host = options.host || DEFAULT_HOST;
  const model = options.model || DEFAULT_MODEL;
  const res = await fetch(`${host}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      options: { temperature: 0.2, num_predict: options.numPredict ?? 160 },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Ollama ${res.status}: ${t.slice(0, 200)}`);
  }
  const data = await res.json();
  return {
    text: data?.message?.content?.trim() || "",
    model,
    tokensUsed: (data?.prompt_eval_count || 0) + (data?.eval_count || 0),
    cloudCost: 0,
    provider: "ollama",
  };
}
