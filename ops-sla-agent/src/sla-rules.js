/**
 * Regras de SLA de reparações — Smart House (Maputo).
 * Tempos em minutos a partir da aceitação / início efectivo.
 */

export const BUSINESS = {
  name: "Smart House",
  location: "Maputo Shopping, Loja 308",
  whatsapp: "+258 84 987 7899",
  timezone: "Africa/Maputo",
};

/** Níveis de criticidade e acção no grupo de operações */
export const SEVERITY = {
  ok: { label: "OK", emoji: "🟢", action: "monitorizar" },
  watch: { label: "ATENÇÃO", emoji: "🟡", action: "avisar responsável" },
  risk: { label: "RISCO SLA", emoji: "🟠", action: "acelerar / reatribuir" },
  breach: { label: "SLA ESTOURADO", emoji: "🔴", action: "escalar sénior + cliente" },
};

/**
 * Catálogo de tipos de reparação → SLA alvo.
 * `warnAtRatio`: fraction of SLA elapsed when we enter WATCH (default 0.7).
 * `riskAtRatio`: fraction when we enter RISK (default 0.9).
 */
export const REPAIR_TYPES = {
  diagnostico: {
    id: "diagnostico",
    label: "Diagnóstico",
    slaMinutes: 60,
    aliases: ["diagnostico", "diagnóstico", "diag", "orçamento", "orcamento"],
  },
  bateria: {
    id: "bateria",
    label: "Troca de bateria",
    slaMinutes: 120,
    aliases: ["bateria", "battery", "troca bateria"],
  },
  ecra: {
    id: "ecra",
    label: "Troca de ecrã",
    slaMinutes: 240,
    aliases: ["ecra", "ecrã", "tela", "display", "screen", "vidro"],
  },
  carga: {
    id: "carga",
    label: "Conector de carga / áudio",
    slaMinutes: 180,
    aliases: ["carga", "conector", "charging", "jack", "audio", "áudio"],
  },
  software: {
    id: "software",
    label: "Software / formatação",
    slaMinutes: 180,
    aliases: ["software", "formato", "formatação", "formatacao", "icloud", "frp", "reset"],
  },
  placa: {
    id: "placa",
    label: "Reparo de placa",
    slaMinutes: 2880, // 48h
    aliases: ["placa", "microsoldagem", "board", "não liga", "nao liga", "short"],
  },
  encomenda: {
    id: "encomenda",
    label: "Peça sob encomenda",
    slaMinutes: 7200, // 5 dias úteis approx
    aliases: ["encomenda", "pedido peça", "pedido peca", "aguardar peça", "aguardar peca"],
  },
  outro: {
    id: "outro",
    label: "Outra reparação",
    slaMinutes: 480,
    aliases: ["reparacao", "reparação", "conserto", "os", "ordem"],
  },
};

export const WARN_RATIO = 0.7;
export const RISK_RATIO = 0.9;

export function resolveRepairType(text = "") {
  const t = normalize(text);
  for (const type of Object.values(REPAIR_TYPES)) {
    if (type.aliases.some((a) => t.includes(normalize(a)))) {
      return type;
    }
  }
  return REPAIR_TYPES.outro;
}

export function normalize(s) {
  return String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim();
}

/**
 * Avalia estado do SLA com base em minutos decorridos desde startedAt.
 */
export function evaluateSla(repairTypeId, startedAt, now = new Date()) {
  const type = REPAIR_TYPES[repairTypeId] || REPAIR_TYPES.outro;
  const start = startedAt instanceof Date ? startedAt : new Date(startedAt);
  const elapsedMs = Math.max(0, now.getTime() - start.getTime());
  const elapsedMinutes = elapsedMs / 60000;
  const sla = type.slaMinutes;
  const remaining = sla - elapsedMinutes;
  const ratio = elapsedMinutes / sla;

  let severity = "ok";
  if (ratio >= 1) severity = "breach";
  else if (ratio >= RISK_RATIO) severity = "risk";
  else if (ratio >= WARN_RATIO) severity = "watch";

  const sev = SEVERITY[severity];
  return {
    repairTypeId: type.id,
    label: type.label,
    slaMinutes: sla,
    elapsedMinutes: round1(elapsedMinutes),
    remainingMinutes: round1(remaining),
    ratio: round2(ratio),
    severity,
    severityLabel: sev.label,
    emoji: sev.emoji,
    action: sev.action,
  };
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

export function formatDuration(minutes) {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h < 24) return rem ? `${h}h ${rem}min` : `${h}h`;
  const d = Math.floor(h / 24);
  const rh = h % 24;
  return rh ? `${d}d ${rh}h` : `${d}d`;
}
