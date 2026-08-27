import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { classifyMessage, INTENTS } from "../src/classify.js";
import { handleGroupMessage } from "../src/agent.js";
import { evaluateSla, resolveRepairType } from "../src/sla-rules.js";

test("classifica nova OS sem LLM", () => {
  const c = classifyMessage("nova OS 1042 iphone 11 ecrã");
  assert.equal(c.intent, INTENTS.nova_os);
  assert.equal(c.needsLlm, false);
  assert.equal(c.osId, "1042");
  assert.equal(c.repairType.id, "ecra");
});

test("atribuir não é confundido com nova OS", () => {
  const c = classifyMessage("OS 2001 atribuir Rui");
  assert.equal(c.intent, INTENTS.atribuir);
  assert.equal(c.osId, "2001");
});

test("resolve tipos de reparação", () => {
  assert.equal(resolveRepairType("troca de bateria").id, "bateria");
  assert.equal(resolveRepairType("placa não liga").id, "placa");
});

test("SLA severity breach", () => {
  const started = new Date(Date.now() - 300 * 60000);
  const sla = evaluateSla("bateria", started);
  assert.equal(sla.severity, "breach");
});

test("fluxo completo 0 tokens", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ops-sla-"));
  const storePath = join(dir, "cases.json");
  try {
    const a = await handleGroupMessage("nova OS 2001 samsung a14 bateria", { storePath });
    assert.equal(a.tokensUsed, 0);
    assert.equal(a.mode, "rules");
    assert.match(a.text, /OS #2001/);

    const b = await handleGroupMessage("OS 2001 atribuir Rui", { storePath });
    assert.equal(b.tokensUsed, 0);
    assert.match(b.text, /Rui/);

    const c = await handleGroupMessage("status 2001", { storePath });
    assert.equal(c.tokensUsed, 0);
    assert.match(c.text, /OS #2001/);

    const d = await handleGroupMessage("board", { storePath });
    assert.equal(d.tokensUsed, 0);
    assert.match(d.text, /Board ops/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("desconhecido não gasta tokens sem --ollama", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ops-sla-"));
  const storePath = join(dir, "cases.json");
  try {
    const out = await handleGroupMessage("blá blá aleatório xyz", { storePath, allowLlm: false });
    assert.equal(out.tokensUsed, 0);
    assert.equal(out.needsLlm, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
