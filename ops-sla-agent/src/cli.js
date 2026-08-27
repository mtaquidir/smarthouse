#!/usr/bin/env node
import { handleGroupMessage } from "./agent.js";
import { ollamaAvailable, ollamaChat } from "./ollama.js";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const storePath = join(__dirname, "..", "data", "cases.json");

const args = process.argv.slice(2);
const useOllama = args.includes("--ollama") || args.includes("--llm");
const checkOnly = args.includes("--check-ollama");
const demo = args.includes("demo");
const message = args
  .filter((a) => !["--llm", "--ollama", "--check-ollama", "demo"].includes(a))
  .join(" ")
  .trim();

if (checkOnly) {
  const info = await ollamaAvailable();
  console.log(JSON.stringify(info, null, 2));
  process.exit(info.ok ? 0 : 1);
}

if (demo) {
  await runDemo();
} else if (!message) {
  printHelp();
  process.exit(1);
} else {
  const out = await handleGroupMessage(message, {
    storePath,
    allowLlm: useOllama,
    llmFn: useOllama ? (prompt) => ollamaChat(prompt) : undefined,
    autoSend: true,
  });
  printResult(out);
}

function printResult(out) {
  console.log("---");
  console.log(out.text);
  console.log("---");
  console.log(
    JSON.stringify(
      {
        intent: out.intent,
        mode: out.mode,
        tokensUsed: out.tokensUsed,
        provider: out.provider,
        autoSend: out.autoSend,
        needsLlm: out.needsLlm,
      },
      null,
      2
    )
  );
}

function printHelp() {
  console.log(`Ops SLA Senior — rules (0$) + Ollama local opcional

Uso (VS Code terminal):
  node src/cli.js "nova OS 1042 iphone 11 ecrã"
  node src/cli.js "status 1042"
  node src/cli.js "board"
  node src/cli.js demo
  node src/cli.js --check-ollama

Ollama na tua máquina (sem tokens cloud):
  ollama pull llama3.2          # ou qwen2.5:3b (mais leve)
  node src/cli.js --ollama "o cliente perguntou se o ecrã fica hoje"
`);
}

async function runDemo() {
  const samples = [
    "nova OS 1042 iphone 11 ecrã",
    "OS 1042 atribuir Ana",
    "status 1042",
    "board",
    "nova OS 1043 samsung a14 bateria",
    "resumo",
    "ajuda",
  ];
  let totalTokens = 0;
  for (const msg of samples) {
    console.log(`\n> ${msg}`);
    const out = await handleGroupMessage(msg, { storePath, allowLlm: false });
    console.log(out.text);
    totalTokens += out.tokensUsed;
  }
  console.log(`\nTokens cloud neste demo: ${totalTokens}`);
  console.log("Frases soltas → --ollama (local, $0).");
}
