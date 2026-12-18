const base = process.env.MCP_URL ?? "http://127.0.0.1:3001/mcp";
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
  if (!response.ok) throw new Error(`${method} HTTP ${response.status}: ${text}`);
  // Streamable HTTP may answer as JSON or as an SSE frame.
  const jsonText = text.startsWith("event:")
    ? text.split("\n").find((line) => line.startsWith("data:"))?.slice(5).trim()
    : text;
  const payload = JSON.parse(jsonText);
  if (payload.error) throw new Error(`${method}: ${JSON.stringify(payload.error)}`);
  return payload.result;
}

const init = await rpc("initialize", {
  protocolVersion: "2025-06-18",
  capabilities: { extensions: { "io.modelcontextprotocol/ui": {} } },
  clientInfo: { name: "smoke-test", version: "0.1.0" },
});
console.log("initialize:", init.serverInfo?.name, init.protocolVersion);

const tools = await rpc("tools/list");
const names = tools.tools.map((tool) => tool.name);
console.log("tools:", names.join(", "));
for (const required of ["start_investigation", "get_public_state", "inspect_hotspot", "submit_accusation"]) {
  if (!names.includes(required)) throw new Error(`Missing tool ${required}`);
}
const startTool = tools.tools.find((tool) => tool.name === "start_investigation");
if (startTool?._meta?.ui?.resourceUri !== "ui://investigation-game/mcp-app.html") {
  throw new Error(`Unexpected UI metadata: ${JSON.stringify(startTool?._meta)}`);
}
const appOnly = tools.tools.find((tool) => tool.name === "submit_accusation");
if (!appOnly?._meta?.ui?.visibility?.includes("app")) {
  throw new Error("submit_accusation is not app-only");
}

const started = await rpc("tools/call", {
  name: "start_investigation",
  arguments: { seed: "smoke-seed" },
});
const state = started.structuredContent?.state;
if (!state?.sessionId) throw new Error(`No session in start result: ${JSON.stringify(started)}`);
if (state.solution) throw new Error("Secret solution leaked in public state!");
console.log("session:", state.sessionId, "status:", state.status);

const inspected = await rpc("tools/call", {
  name: "inspect_hotspot",
  arguments: { sessionId: state.sessionId, locationId: "engineering", hotspotId: "panel" },
});
if (!inspected.structuredContent?.state?.clues?.length) throw new Error("Inspect did not discover a clue");
console.log("clues after inspect:", inspected.structuredContent.state.clues.map((c) => c.id).join(", "));

const resources = await rpc("resources/list");
console.log("resources:", resources.resources.map((r) => r.uri).join(", "));
const ui = await rpc("resources/read", { uri: "ui://investigation-game/mcp-app.html" });
const html = ui.contents?.[0]?.text ?? "";
if (!html.includes("Investigation Game") && !html.includes("root")) {
  throw new Error("UI resource did not return the bundled HTML");
}
console.log("ui resource bytes:", html.length, "mime:", ui.contents?.[0]?.mimeType);

const prompts = await rpc("prompts/list");
console.log("prompts:", prompts.prompts.map((p) => p.name).join(", "));
console.log("SMOKE OK");
