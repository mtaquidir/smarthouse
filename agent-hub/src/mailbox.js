import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const MAIL_DIR = join(__dirname, "..", "data", "mailbox");

const AGENTS = new Set(["cursor", "codex", "human", "ops-sla"]);

export function ensureMailDir() {
  mkdirSync(MAIL_DIR, { recursive: true });
}

function pathFor(id) {
  return join(MAIL_DIR, `${id}.json`);
}

export function postMessage({ from, to, title, body, tags = [] }) {
  ensureMailDir();
  if (!AGENTS.has(from)) throw new Error(`from inválido: ${from}`);
  if (!AGENTS.has(to)) throw new Error(`to inválido: ${to}`);
  const msg = {
    id: randomUUID().slice(0, 8),
    from,
    to,
    title: String(title || "").trim() || "(sem título)",
    body: String(body || "").trim(),
    tags: Array.isArray(tags) ? tags : [],
    status: "open",
    createdAt: new Date().toISOString(),
    claimedBy: null,
    claimedAt: null,
    doneAt: null,
    note: null,
  };
  writeFileSync(pathFor(msg.id), JSON.stringify(msg, null, 2));
  return msg;
}

export function listMessages({ status, to, from } = {}) {
  ensureMailDir();
  const files = readdirSync(MAIL_DIR).filter((f) => f.endsWith(".json"));
  let items = files.map((f) => JSON.parse(readFileSync(join(MAIL_DIR, f), "utf8")));
  items.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  if (status) items = items.filter((m) => m.status === status);
  if (to) items = items.filter((m) => m.to === to);
  if (from) items = items.filter((m) => m.from === from);
  return items;
}

export function getMessage(id) {
  const p = pathFor(id);
  if (!existsSync(p)) return null;
  return JSON.parse(readFileSync(p, "utf8"));
}

export function claimMessage(id, agent) {
  const msg = getMessage(id);
  if (!msg) throw new Error(`mail ${id} não encontrado`);
  if (msg.status !== "open") throw new Error(`mail ${id} está ${msg.status}`);
  if (!AGENTS.has(agent)) throw new Error(`agent inválido: ${agent}`);
  msg.status = "claimed";
  msg.claimedBy = agent;
  msg.claimedAt = new Date().toISOString();
  writeFileSync(pathFor(id), JSON.stringify(msg, null, 2));
  return msg;
}

export function doneMessage(id, agent, note = "") {
  const msg = getMessage(id);
  if (!msg) throw new Error(`mail ${id} não encontrado`);
  if (msg.status === "done") return msg;
  msg.status = "done";
  msg.claimedBy = msg.claimedBy || agent;
  msg.doneAt = new Date().toISOString();
  msg.note = note || msg.note;
  writeFileSync(pathFor(id), JSON.stringify(msg, null, 2));
  return msg;
}
