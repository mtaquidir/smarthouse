import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadConfig } from "../src/bridge/config.js";
import { shouldHandle, normalizeInbound, routeMessage } from "../src/bridge/router.js";
import { parseEvolutionWebhook } from "../src/bridge/evolution.js";

test("config dry-run default true", () => {
  const cfg = loadConfig({});
  assert.equal(cfg.dryRun, true);
  assert.equal(cfg.allowOllama, false);
});

test("shouldHandle filtra fromMe e não-grupo", () => {
  const cfg = loadConfig({ DRY_RUN: "true", OPS_GROUP_JIDS: "120@g.us" });
  assert.equal(shouldHandle(normalizeInbound({ text: "x", fromMe: true, chatId: "120@g.us" }), cfg).ok, false);
  assert.equal(shouldHandle(normalizeInbound({ text: "x", isGroup: false, chatId: "1@s.whatsapp.net" }), cfg).ok, false);
  assert.equal(
    shouldHandle(normalizeInbound({ text: "board", isGroup: true, chatId: "120@g.us" }), cfg).ok,
    true
  );
  assert.equal(
    shouldHandle(normalizeInbound({ text: "board", isGroup: true, chatId: "999@g.us" }), cfg).reason,
    "group_filtered"
  );
});

test("parseEvolutionWebhook extrai texto de grupo", () => {
  const inbound = parseEvolutionWebhook({
    event: "messages.upsert",
    data: {
      key: { remoteJid: "120363@g.us", fromMe: false, id: "ABC" },
      pushName: "Ana",
      message: { conversation: "nova OS 3001 iphone 13 ecrã" },
      messageTimestamp: 1700000000,
    },
  });
  assert.ok(inbound);
  assert.equal(inbound.chatId, "120363@g.us");
  assert.equal(inbound.isGroup, true);
  assert.match(inbound.text, /nova OS 3001/);
});

test("routeMessage dry-run não chama send real", async () => {
  const dir = mkdtempSync(join(tmpdir(), "bridge-"));
  const storePath = join(dir, "cases.json");
  let sendCalls = 0;
  try {
    const cfg = loadConfig({
      DRY_RUN: "true",
      OPS_GROUP_JIDS: "ops@g.us",
      ALLOW_OLLAMA: "false",
    });
    cfg.storePath = storePath;

    const result = await routeMessage(
      {
        chatId: "ops@g.us",
        isGroup: true,
        fromMe: false,
        text: "nova OS 3001 iphone 13 ecrã",
      },
      cfg,
      {
        send: async () => {
          sendCalls += 1;
          return { ok: true };
        },
      }
    );

    assert.equal(result.handled, true);
    assert.equal(result.outbound.dryRun, true);
    assert.match(result.outbound.text, /\[dry-run\]/);
    assert.match(result.outbound.text, /OS #3001/);
    assert.equal(result.agent.tokensUsed, 0);
    assert.equal(sendCalls, 0);
    assert.equal(result.sent?.dryRun, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("routeMessage com DRY_RUN=false chama send", async () => {
  const dir = mkdtempSync(join(tmpdir(), "bridge-"));
  const storePath = join(dir, "cases.json");
  let sentText = "";
  try {
    const cfg = loadConfig({
      DRY_RUN: "false",
      OPS_GROUP_JIDS: "ops@g.us",
    });
    cfg.storePath = storePath;

    const result = await routeMessage(
      {
        chatId: "ops@g.us",
        isGroup: true,
        fromMe: false,
        text: "board",
      },
      cfg,
      {
        send: async (o) => {
          sentText = o.text;
          return { ok: true, provider: "mock" };
        },
      }
    );

    assert.equal(result.handled, true);
    assert.equal(result.outbound.dryRun, false);
    assert.ok(sentText.length > 0);
    assert.equal(result.sent?.provider, "mock");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
