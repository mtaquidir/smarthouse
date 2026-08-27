#!/usr/bin/env node
import { postMessage, listMessages, claimMessage, doneMessage, getMessage } from "./mailbox.js";

const [cmd, ...rest] = process.argv.slice(2);

function help() {
  console.log(`agent-hub mail — Cursor ↔ Codex

  node src/mail-cli.js list [open|claimed|done]
  node src/mail-cli.js post <from> <to> <title> <body...>
  node src/mail-cli.js show <id>
  node src/mail-cli.js claim <id> <agent>
  node src/mail-cli.js done <id> <agent> [note...]
`);
}

try {
  if (!cmd || cmd === "help") {
    help();
    process.exit(0);
  }
  if (cmd === "list") {
    const status = rest[0];
    console.log(JSON.stringify(listMessages(status ? { status } : {}), null, 2));
  } else if (cmd === "post") {
    const [from, to, title, ...bodyParts] = rest;
    const msg = postMessage({ from, to, title, body: bodyParts.join(" ") });
    console.log(JSON.stringify(msg, null, 2));
  } else if (cmd === "show") {
    const msg = getMessage(rest[0]);
    if (!msg) {
      console.error("not found");
      process.exit(1);
    }
    console.log(JSON.stringify(msg, null, 2));
  } else if (cmd === "claim") {
    console.log(JSON.stringify(claimMessage(rest[0], rest[1] || "codex"), null, 2));
  } else if (cmd === "done") {
    const [id, agent, ...note] = rest;
    console.log(JSON.stringify(doneMessage(id, agent || "codex", note.join(" ")), null, 2));
  } else {
    help();
    process.exit(1);
  }
} catch (e) {
  console.error(e.message || e);
  process.exit(1);
}
