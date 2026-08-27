/**
 * Configuração da ponte WhatsApp ↔ agente SLA.
 * DRY_RUN=true por defeito — não envia msgs reais.
 */
export function loadConfig(env = process.env) {
  const dryRun = String(env.DRY_RUN ?? "true").toLowerCase() !== "false";
  const allowOllama = String(env.ALLOW_OLLAMA ?? "false").toLowerCase() === "true";
  const groups = String(env.OPS_GROUP_JIDS || env.OPS_GROUP_IDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    dryRun,
    allowOllama,
    port: Number(env.BRIDGE_PORT || env.PORT || 8790),
    host: env.BRIDGE_HOST || "127.0.0.1",
    storePath: env.STORE_PATH || "",
    // Evolution API
    evolutionUrl: (env.EVOLUTION_API_URL || "http://127.0.0.1:8080").replace(/\/$/, ""),
    evolutionKey: env.EVOLUTION_API_KEY || "",
    evolutionInstance: env.EVOLUTION_INSTANCE || "smarthouse-ops",
    // Só responde nestes grupos (vazio = qualquer grupo, com aviso)
    opsGroupJids: groups,
    // Ignorar mensagens do próprio bot / prefixos
    botPrefixes: ["[ops-sla]", "[dry-run]"],
    mentionOnly: String(env.MENTION_ONLY ?? "false").toLowerCase() === "true",
    triggerPrefix: env.TRIGGER_PREFIX || "", // ex: "!ops" — se vazio, processa tudo do grupo filtrado
    ollamaHost: env.OLLAMA_HOST || "http://127.0.0.1:11434",
    ollamaModel: env.OLLAMA_MODEL || "llama3.2",
    maxReplyChars: Number(env.MAX_REPLY_CHARS || 900),
  };
}

export function summarizeConfig(cfg) {
  return {
    dryRun: cfg.dryRun,
    allowOllama: cfg.allowOllama,
    port: cfg.port,
    evolutionUrl: cfg.evolutionUrl,
    evolutionInstance: cfg.evolutionInstance,
    opsGroupJids: cfg.opsGroupJids.length ? cfg.opsGroupJids : "(qualquer grupo — define OPS_GROUP_JIDS)",
    mentionOnly: cfg.mentionOnly,
    triggerPrefix: cfg.triggerPrefix || "(nenhum)",
  };
}
