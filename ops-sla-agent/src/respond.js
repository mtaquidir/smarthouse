import { PERSONA } from "./persona.js";
import { INTENTS } from "./classify.js";
import {
  boardSummary,
  enrichCase,
  findCase,
  openCases,
  upsertCase,
} from "./tracker.js";
import { formatDuration, REPAIR_TYPES } from "./sla-rules.js";

/**
 * Respostas por template — 0 tokens por defeito.
 * Só marca needsLlm=true quando a regra não chega.
 */
export function craftReply(classification, store, options = {}) {
  const { intent, osId, repairType, device, text } = classification;
  const autoSend = options.autoSend !== false;

  switch (intent) {
    case INTENTS.ajuda:
      return reply(
        [
          `${PERSONA.name} — gestão de SLAs de reparações.`,
          "Comandos no grupo:",
          "• nova OS 1042 iphone 11 ecrã",
          "• status 1042",
          "• board / resumo",
          "• OS 1042 atribuir João",
          "• OS 1042 entregue",
          "Modo teste: regras (0$). Frases soltas: --ollama (local).",
        ].join("\n"),
        { mode: "rules" }
      );

    case INTENTS.nova_os: {
      const c = upsertCase(store, {
        osId,
        device,
        repairTypeId: repairType.id,
        note: text,
      });
      const e = enrichCase(c);
      return reply(
        [
          `${e.sla.emoji} OS #${c.osId} registada.`,
          `Tipo: ${e.sla.label} · SLA ${formatDuration(e.sla.slaMinutes)}`,
          `Aparelho: ${c.device}`,
          c.owner ? `Responsável: ${c.owner}` : "Falta responsável — quem assume?",
          `Próximo: diagnóstico / peça em stock?`,
        ].join("\n"),
        { mode: "rules", case: c, autoSend }
      );
    }

    case INTENTS.status: {
      const c = findCase(store, osId);
      if (!c) {
        return reply(
          osId
            ? `Não tenho a OS #${osId} no quadro. Envia: nova OS ${osId} <tipo>`
            : "Indica o nº da OS. Ex: status 1042",
          { mode: "rules", autoSend }
        );
      }
      const e = enrichCase(c);
      return reply(
        [
          `${e.sla.emoji} OS #${c.osId} — ${e.sla.label}`,
          `Estado: ${c.status} · Decorrido ${formatDuration(e.sla.elapsedMinutes)} · Resta ${formatDuration(e.sla.remainingMinutes)}`,
          `Responsável: ${c.owner || "por atribuir"}`,
          e.sla.severity === "breach"
            ? "Acção: escalar agora (reatribuir ou contactar cliente)."
            : e.sla.severity === "risk"
              ? "Acção: acelerar — confirmar peça/técnico nos próximos minutos."
              : "A acompanhar.",
        ].join("\n"),
        { mode: "rules", case: c, autoSend }
      );
    }

    case INTENTS.board: {
      const { open, groups, total } = boardSummary(store);
      if (!total) {
        return reply("Quadro vazio — sem OS abertas.", { mode: "rules", autoSend });
      }
      const line = (arr) =>
        arr.length
          ? arr.map((c) => `#${c.osId} ${c.sla.label} (${formatDuration(c.sla.remainingMinutes)})`).join(", ")
          : "—";
      return reply(
        [
          `Board ops — ${total} aberta(s)`,
          `🔴 Estouradas: ${line(groups.breach)}`,
          `🟠 Risco: ${line(groups.risk)}`,
          `🟡 Atenção: ${line(groups.watch)}`,
          `🟢 OK: ${line(groups.ok)}`,
        ].join("\n"),
        { mode: "rules", autoSend }
      );
    }

    case INTENTS.atribuir: {
      const owner = extractOwner(text);
      const c = findCase(store, osId);
      if (!c) {
        return reply("Indica OS e nome. Ex: OS 1042 atribuir Ana", { mode: "rules", autoSend });
      }
      if (!owner) {
        return reply(`OS #${c.osId}: quem é o responsável?`, { mode: "rules", autoSend });
      }
      upsertCase(store, { osId: c.osId, owner, note: `Atribuído a ${owner}` });
      return reply(`OS #${c.osId} com ${owner}. SLA a contar — actualiza quando iniciares.`, {
        mode: "rules",
        autoSend,
      });
    }

    case INTENTS.entregue: {
      const c = findCase(store, osId);
      if (!c) {
        return reply("Qual OS ficou entregue? Ex: OS 1042 entregue", { mode: "rules", autoSend });
      }
      upsertCase(store, { osId: c.osId, status: "entregue", note: "Entregue / fechada" });
      return reply(`🟢 OS #${c.osId} fechada (entregue). Boa.`, { mode: "rules", autoSend });
    }

    case INTENTS.update: {
      const c = findCase(store, osId);
      if (c) {
        upsertCase(store, { osId: c.osId, note: text, status: "em_curso" });
        const e = enrichCase(c);
        return reply(
          `${e.sla.emoji} OS #${c.osId} actualizada (${e.sla.label}). Resta ${formatDuration(e.sla.remainingMinutes)}.`,
          { mode: "rules", autoSend }
        );
      }
      return reply(
        "Anotado. Se for OS nova, envia: nova OS <nº> <tipo>. Se já existe: status <nº>.",
        { mode: "rules", autoSend }
      );
    }

    case INTENTS.desconhecido:
    default: {
      if (options.allowLlm && options.llmReply) {
        return reply(options.llmReply, { mode: "llm", autoSend: false });
      }
      return reply(
        [
          "Não classifiquei com regras (0 tokens).",
          "Usa: nova OS | status | board | atribuir | entregue",
          options.allowLlm
            ? "Ou activa LLM só neste caso (--llm) — consome tokens."
            : "Para testar sem gastar tokens, mantém modo rules.",
        ].join("\n"),
        { mode: "rules", needsLlm: true, autoSend: false }
      );
    }
  }
}

function reply(text, meta = {}) {
  return {
    text,
    mode: meta.mode || "rules",
    needsLlm: Boolean(meta.needsLlm),
    autoSend: meta.autoSend !== false && meta.mode === "rules",
    case: meta.case || null,
    tokensUsed: 0,
  };
}

function extractOwner(text = "") {
  const m = String(text).match(
    /(?:atribu(?:ir|i)|respons[aá]vel|t[eé]cnico|passa(?:r)?\s+para|com)\s+([A-Za-zÀ-ÿ]{2,20})/i
  );
  return m ? m[1] : null;
}

/** Prompt mínimo — só se o utilizador activar LLM */
export function tinyLlmPrompt(userMessage) {
  return {
    system:
      "Ops SLA Senior Smart House. Responde em PT, máx 3 linhas, acção clara. Sem inventar OS.",
    user: String(userMessage).slice(0, 400),
  };
}

export function listRepairTypes() {
  return Object.values(REPAIR_TYPES).map((t) => `${t.id}: ${t.label} (${t.slaMinutes} min)`);
}
