import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { evaluateSla, formatDuration, REPAIR_TYPES } from "./sla-rules.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_PATH = join(__dirname, "..", "data", "cases.json");

export function loadStore(path = DEFAULT_PATH) {
  if (!existsSync(path)) return { cases: [], updatedAt: null };
  const raw = JSON.parse(readFileSync(path, "utf8"));
  return { cases: Array.isArray(raw.cases) ? raw.cases : [], updatedAt: raw.updatedAt || null };
}

export function saveStore(store, path = DEFAULT_PATH) {
  mkdirSync(dirname(path), { recursive: true });
  store.updatedAt = new Date().toISOString();
  writeFileSync(path, JSON.stringify(store, null, 2));
  return store;
}

export function upsertCase(store, input) {
  const now = new Date();
  const id = input.osId || nextOsId(store);
  let c = store.cases.find((x) => x.osId === id);
  if (!c) {
    c = {
      osId: id,
      device: input.device || "n/d",
      repairTypeId: input.repairTypeId || "outro",
      owner: input.owner || null,
      status: "aberta",
      startedAt: now.toISOString(),
      notes: [],
    };
    store.cases.push(c);
  } else {
    if (input.device) c.device = input.device;
    if (input.repairTypeId) c.repairTypeId = input.repairTypeId;
    if (input.owner) c.owner = input.owner;
    if (input.status) c.status = input.status;
  }
  if (input.note) c.notes.push({ at: now.toISOString(), text: input.note });
  return c;
}

function nextOsId(store) {
  const nums = store.cases.map((c) => parseInt(c.osId, 10)).filter((n) => !Number.isNaN(n));
  const next = (nums.length ? Math.max(...nums) : 1000) + 1;
  return String(next);
}

export function findCase(store, osId) {
  if (!osId) return null;
  return store.cases.find((c) => c.osId === String(osId)) || null;
}

export function openCases(store) {
  return store.cases.filter((c) => c.status !== "entregue" && c.status !== "fechada");
}

export function enrichCase(c, now = new Date()) {
  const sla = evaluateSla(c.repairTypeId, c.startedAt, now);
  return { ...c, sla };
}

export function boardSummary(store, now = new Date()) {
  const open = openCases(store).map((c) => enrichCase(c, now));
  const groups = { ok: [], watch: [], risk: [], breach: [] };
  for (const c of open) groups[c.sla.severity].push(c);
  return { open, groups, total: open.length };
}
