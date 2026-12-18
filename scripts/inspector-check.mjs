// Automated version of the manual MCP Inspector checklist.
// Usage: npm run build && npm run check:inspector
// Spawns its own HTTP server on a free-ish port with a temp data file,
// unless MCP_URL points at an already-running server.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const port = Number(process.env.CHECK_PORT ?? 3101);
const base = process.env.MCP_URL ?? `http://127.0.0.1:${port}/mcp`;

let child;
if (!process.env.MCP_URL) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "orbita-check-"));
  child = spawn(process.execPath, [path.join(root, "dist-server/main.js")], {
    cwd: root,
    env: { ...process.env, PORT: String(port), GAME_DATA_FILE: path.join(tmp, "sessions.json"), MCP_API_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stderr.on("data", (d) => process.stderr.write(d));
  const deadline = Date.now() + 15000;
  for (;;) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/health`);
      if (r.ok) break;
    } catch { /* not up yet */ }
    if (Date.now() > deadline) throw new Error("Server did not start. Did you run `npm run build`?");
    await new Promise((r) => setTimeout(r, 200));
  }
}

let id = 0;
async function rpc(method, params = {}) {
  const response = await fetch(base, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...(process.env.MCP_API_KEY ? { "x-api-key": process.env.MCP_API_KEY } : {}),
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }),
  });
  const text = await response.text();
  const jsonText = text.startsWith("event:")
    ? text.split("\n").find((line) => line.startsWith("data:"))?.slice(5).trim()
    : text;
  return JSON.parse(jsonText);
}
const call = (name, args) => rpc("tools/call", { name, arguments: args });
const stateOf = (res) => res.result?.structuredContent?.state;
const isError = (res) => Boolean(res.error || res.result?.isError);

let passed = 0, failed = 0;
function check(label, cond, detail = "") {
  if (cond) { passed++; console.log(`PASS  ${label}`); }
  else { failed++; console.log(`FAIL  ${label}${detail ? ` — ${detail}` : ""}`); }
}

try {
  const init = await rpc("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: { extensions: { "io.modelcontextprotocol/ui": {} } },
    clientInfo: { name: "inspector-check", version: "0.1.0" },
  });
  check("initialize", init.result?.serverInfo?.name === "investigation-game");

  const tools = (await rpc("tools/list")).result.tools;
  check("12 tools", tools.length === 12, `got ${tools.length}`);
  check("record_interrogation is model-visible",
    tools.some((t) => t.name === "record_interrogation" && !t._meta?.ui?.visibility?.includes("app")));
  const appOnly = tools.filter((t) => t._meta?.ui?.visibility?.includes("app"));
  check("6 app-only tools", appOnly.length === 6, appOnly.map((t) => t.name).join(","));

  const resources = (await rpc("resources/list")).result.resources.map((r) => r.uri);
  check("3 resources", ["ui://investigation-game/mcp-app.html", "game://rules", "game://schemas/case"]
    .every((u) => resources.includes(u)), resources.join(","));
  const ui = (await rpc("resources/read", { uri: "ui://investigation-game/mcp-app.html" })).result.contents[0];
  check("UI mime is mcp-app", ui.mimeType === "text/html;profile=mcp-app", ui.mimeType);

  const prompts = (await rpc("prompts/list")).result.prompts;
  check("game_master prompt listed", prompts.some((p) => p.name === "game_master"));
  const prompt = await rpc("prompts/get", { name: "game_master", arguments: {} });
  check("game_master prompt renders", Boolean(prompt.result?.messages?.length));

  const started = await call("start_investigation", { seed: "inspector-check", playerName: "Fran" });
  const s0 = stateOf(started);
  check("start_investigation creates session", Boolean(s0?.sessionId));
  const sid = s0.sessionId;
  const leaked = JSON.stringify(s0);
  check("no secret leak in public state",
    !s0.solution && !leaked.includes("suspectIds") && !leaked.includes("methodIds") && !leaked.includes("1717"));

  const insp = stateOf(await call("inspect_hotspot", { sessionId: sid, locationId: "engineering", hotspotId: "panel" }));
  check("inspect panel -> clue + multitool",
    insp.clues.some((c) => c.id === "clue-panel") && insp.inventory.some((i) => i.id === "item-multitool"));
  const insp2 = stateOf(await call("inspect_hotspot", { sessionId: sid, locationId: "engineering", hotspotId: "panel" }));
  check("inspect is idempotent", insp2.clues.length === insp.clues.length && insp2.score === insp.score);

  const hiddenBefore = insp2.timelineHidden;
  const pharm = stateOf(await call("inspect_hotspot", { sessionId: sid, locationId: "medbay", hotspotId: "pharmacy" }));
  check("pharmacy reveals tl-pharmacy",
    pharm.timeline.some((e) => e.id === "tl-pharmacy") && pharm.timelineHidden === hiddenBefore - 1);

  const wrong = await call("submit_puzzle_attempt", { sessionId: sid, puzzleId: "puzzle-mira-core", code: "0000" });
  check("wrong code rejected", wrong.result?.structuredContent?.correct === false);
  const right = await call("submit_puzzle_attempt", { sessionId: sid, puzzleId: "puzzle-mira-core", code: "1717" });
  check("code 1717 unlocks clue-core-fragment",
    right.result?.structuredContent?.correct === true &&
    stateOf(right).clues.some((c) => c.id === "clue-core-fragment"));

  const airlock = await call("submit_puzzle_attempt", {
    sessionId: sid, puzzleId: "puzzle-airlock",
    sequence: ["Igualar presión", "Sellar compuerta interior", "Verificar el traje", "Purgar la atmósfera", "Abrir compuerta exterior"],
  });
  check("airlock sequence unlocks clue-airlock-log",
    airlock.result?.structuredContent?.correct === true &&
    stateOf(airlock).clues.some((c) => c.id === "clue-airlock-log"));

  const conn = stateOf(await call("connect_evidence", { sessionId: sid, fromClueId: "clue-panel", toClueId: "clue-pharmacy" }));
  check("connect_evidence recorded", conn.connections.length === 1);
  const note = stateOf(await call("save_note", { sessionId: sid, note: "MIRA miente, como todos." }));
  check("save_note recorded", note.notes.includes("MIRA miente, como todos."));

  const brief = await call("interrogate_suspect", { sessionId: sid, suspectId: "mira", topic: "los 17 minutos" });
  check("interrogate mira, no leak",
    brief.result?.structuredContent?.brief?.suspect?.id === "mira" &&
    !JSON.stringify(brief.result.structuredContent.brief).includes("suspectIds"));

  const rec = await call("record_interrogation", {
    sessionId: sid, suspectId: "mira",
    question: "¿Qué pasó en los 17 minutos?",
    answer: "No lo recuerdo. Lo cual me preocupa más que a usted.",
    claims: ["No recuerda los 17 minutos"],
    shownClueIds: ["clue-panel"],
    actionId: "check-int-1",
  });
  const recState = stateOf(rec);
  check("record_interrogation stores thread in public state",
    rec.result?.structuredContent?.recorded === true &&
    recState.interrogations?.length === 1 &&
    recState.interrogations[0].question.includes("17 minutos") &&
    recState.suspects.find((x) => x.id === "mira")?.interrogationCount === 1);
  const recAgain = await call("record_interrogation", {
    sessionId: sid, suspectId: "mira", question: "¿Qué pasó en los 17 minutos?",
    answer: "No lo recuerdo.", claims: ["No recuerda los 17 minutos"], actionId: "check-int-1",
  });
  check("record_interrogation idempotent by actionId",
    recAgain.result?.structuredContent?.recorded === false &&
    stateOf(recAgain).interrogations.length === 1);
  const brief2 = await call("interrogate_suspect", { sessionId: sid, suspectId: "mira" });
  check("brief includes previous claims, no leak",
    brief2.result?.structuredContent?.brief?.previousClaims?.includes("No recuerda los 17 minutos") &&
    !JSON.stringify(brief2.result.structuredContent.brief).includes("supportingClueIds"));
  check("director signals present in public state, no secret",
    Array.isArray(recState.director?.signals) &&
    !JSON.stringify(recState.director).includes("supportingClueIds"));
  const reinspect = await call("inspect_hotspot", { sessionId: sid, locationId: "engineering", hotspotId: "panel" });
  check("re-inspection returns MIRA micro-beat",
    /MIRA|sensor/.test(reinspect.result?.structuredContent?.message ?? ""));

  const beforeHint = stateOf(await call("get_public_state", { sessionId: sid })).score;
  const hint = await call("request_hint", { sessionId: sid });
  check("hint costs score", Boolean(hint.result?.structuredContent?.hint) && stateOf(hint).score < beforeHint);

  const scene = await call("present_scene", {
    sessionId: sid,
    scene: { sceneId: "check-1", title: "Check", components: [{ type: "StationMap" }, { type: "Timeline" }] },
  });
  check("present_scene valid components", !isError(scene));
  const badScene = await call("present_scene", {
    sessionId: sid,
    scene: { sceneId: "check-2", title: "Check", components: [{ type: "HackThePlanet" }] },
  });
  check("present_scene rejects invented component", isError(badScene));

  const fake = await call("get_public_state", { sessionId: "00000000-0000-4000-8000-000000000000" });
  check("fake sessionId -> clean error", isError(fake));

  const badCase = await call("start_investigation", {
    caseSpec: {
      title: "Roto", premise: "x",
      suspects: [1, 2, 3].map((n) => ({ id: `s${n}`, name: `S${n}`, possibleMotives: ["m"] })),
      methods: [1, 2].map((n) => ({ id: `m${n}`, label: `M${n}` })),
      locations: [{ id: "l1", name: "L1", hotspots: [] }],
      clues: [1, 2, 3].map((n) => ({ id: `c${n}`, title: `C${n}`, description: "d", suspectIds: ["ghost"], methodIds: ["m1"] })),
    },
  });
  check("invalid caseSpec rejected", isError(badCase));

  // NOTE: an accusation with <2 supporting clues is NOT rejected up front;
  // it burns one of the 3 attempts. That is current engine behaviour.
  const acc = { suspectId: "mira", motive: "Autopreservación ante un apagado programado", methodId: "method-eva", clueIds: ["clue-panel"] };
  let last;
  for (let i = 1; i <= 3; i++) {
    last = await call("submit_accusation", { sessionId: sid, accusation: acc });
    check(`accusation attempt ${i}/3 counted`, stateOf(last)?.accusationAttempts === i);
  }
  check("3 failed accusations -> status failed", stateOf(last)?.status === "failed");
  const after = await call("request_hint", { sessionId: sid });
  check("finished game rejects further actions", isError(after));
} finally {
  child?.kill();
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
