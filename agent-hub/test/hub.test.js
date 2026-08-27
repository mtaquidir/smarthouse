import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  postMessage,
  listMessages,
  claimMessage,
  doneMessage,
  ensureMailDir,
} from "../src/mailbox.js";

test("mailbox post/claim/done", () => {
  ensureMailDir();
  const before = listMessages({ status: "open" }).length;
  const msg = postMessage({
    from: "cursor",
    to: "codex",
    title: "test mail",
    body: "hello codex",
  });
  assert.equal(msg.status, "open");
  assert.ok(listMessages({ status: "open" }).length >= before + 1);

  const claimed = claimMessage(msg.id, "codex");
  assert.equal(claimed.status, "claimed");
  assert.equal(claimed.claimedBy, "codex");

  const done = doneMessage(msg.id, "codex", "ok");
  assert.equal(done.status, "done");
  assert.equal(done.note, "ok");
});

test("ops-client rules reply", async () => {
  const { opsReply } = await import("../src/ops-client.js");
  const dir = mkdtempSync(join(tmpdir(), "hub-ops-"));
  try {
    const out = await opsReply("ajuda", { storePath: join(dir, "cases.json") });
    assert.equal(out.tokensUsed, 0);
    assert.equal(out.mode, "rules");
    assert.match(out.text, /Ops SLA/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
