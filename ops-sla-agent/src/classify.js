import { normalize, resolveRepairType } from "./sla-rules.js";

/**
 * Classificação local (0 tokens) — intenções do grupo de operações.
 * Ordem importa: acções específicas antes de padrões genéricos.
 */
export const INTENTS = {
  nova_os: "nova_os",
  status: "status",
  update: "update",
  board: "board",
  sla_alerta: "sla_alerta",
  atribuir: "atribuir",
  entregue: "entregue",
  ajuda: "ajuda",
  off_topic: "off_topic",
  desconhecido: "desconhecido",
};

const PATTERNS = [
  {
    intent: INTENTS.ajuda,
    any: [/\bajuda\b/, /\bcomo\s*uso\b/, /\bcomandos?\b/, /\bo\s*que\s*fazes\b/],
  },
  {
    intent: INTENTS.board,
    any: [/\bboard\b/, /\bquadro\b/, /\bresumo\b/, /\bfila\b/, /\bem\s*risco\b/],
  },
  {
    intent: INTENTS.entregue,
    any: [/\bentregue\b/, /\bpronto\b/, /\bqa\s*ok\b/, /\bfech(ar|ado)\b/, /\bcliente\s*levou\b/],
  },
  {
    intent: INTENTS.atribuir,
    any: [/\batrib(ui|uir)\b/, /\brespons[aá]vel\b/, /\bpassa\s+para\b/],
  },
  {
    intent: INTENTS.status,
    any: [/\bstatus\b/, /\bonde\s*est[aá]\b/, /\bandamento\b/, /\batualiza/, /\bcomo\s*vai\b/],
  },
  {
    intent: INTENTS.nova_os,
    any: [
      /\bnova\s*os\b/,
      /\babrir\s*os\b/,
      /\bentrou\b/,
      /\brecep[cç][aã]o\b/,
      /\bnovo\s*(aparelho|iphone|samsung|cliente)\b/,
    ],
  },
  {
    intent: INTENTS.update,
    any: [/\bpe[cç]a\b/, /\baguard\b/, /\bem\s*curso\b/, /\binici\b/, /\bconclu\b/, /\btestando\b/],
  },
];

export function classifyMessage(raw = "") {
  const text = String(raw).trim();
  const n = normalize(text);
  const repairType = resolveRepairType(text);
  const osId = extractOsId(text);
  const device = extractDevice(text);

  if (!n) {
    return { intent: INTENTS.desconhecido, confidence: 0, osId, repairType, device, needsLlm: false };
  }

  for (const rule of PATTERNS) {
    if (rule.any.some((re) => re.test(n))) {
      return {
        intent: rule.intent,
        confidence: 0.85,
        osId,
        repairType,
        device,
        needsLlm: false,
        text,
      };
    }
  }

  return {
    intent: INTENTS.desconhecido,
    confidence: 0.3,
    osId,
    repairType,
    device,
    needsLlm: true,
    text,
  };
}

export function extractOsId(text) {
  const m =
    String(text).match(/\b(?:os|#)\s*([0-9]{2,6})\b/i) ||
    String(text).match(/\b([0-9]{3,6})\b/);
  return m ? m[1] : null;
}

function extractDevice(text) {
  const n = normalize(text);
  const brands = ["iphone", "samsung", "xiaomi", "huawei", "oppo", "redmi", "tecno", "infinix", "macbook"];
  const stop = new Set([
    "ecra",
    "tela",
    "bateria",
    "placa",
    "nova",
    "os",
    "atribuir",
    "status",
    "entregue",
  ]);
  for (const b of brands) {
    if (!n.includes(b)) continue;
    const re = new RegExp(`${b}[\\s-]*([a-z0-9]+)?`, "i");
    const model = text.match(re);
    if (!model) return b;
    const extra = model[1] && !stop.has(normalize(model[1])) ? ` ${model[1]}` : "";
    return `${b}${extra}`.trim();
  }
  return null;
}
