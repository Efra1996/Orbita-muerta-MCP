import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import {
  connectEvidence,
  createSession,
  inspectHotspot,
  interrogationBrief,
  presentScene,
  publicState,
  recordInterrogation,
  requestHint,
  saveNote,
  submitAccusation,
  submitPuzzle,
  type PublicState,
} from "./src/game/engine.js";
import { AccusationSchema, CaseSpecSchema, Id, SceneSchema } from "./src/game/schemas.js";
import { store } from "./src/game/store.js";

const here = path.dirname(fileURLToPath(import.meta.url));
// Works both from source (tsx, project root) and compiled output (dist-server/).
const UI_CANDIDATES = [
  path.join(here, "dist", "mcp-app.html"),
  path.join(here, "..", "dist", "mcp-app.html"),
];
export const UI_RESOURCE_URI = "ui://investigation-game/mcp-app.html";

async function readUiHtml(): Promise<string> {
  for (const candidate of UI_CANDIDATES) {
    try {
      return await fs.readFile(candidate, "utf8");
    } catch {
      // try next candidate
    }
  }
  return `<!doctype html><html lang="es"><body><h1>MCP App no compilada</h1><p>Ejecuta <code>npm run build</code> y reinicia el servidor.</p></body></html>`;
}

function textResult(message: string, state?: PublicState, extra: Record<string, unknown> = {}) {
  return {
    content: [{ type: "text" as const, text: message }],
    structuredContent: { message, ...(state ? { state } : {}), ...extra },
  };
}

function stateText(state: PublicState): string {
  return [
    `${state.title} — ${state.status}`,
    state.objective,
    `Pistas: ${state.progress.cluesFound}/${state.progress.cluesTotal}. Puzles: ${state.progress.puzzlesSolved}/${state.progress.puzzlesTotal}. Puntuación: ${state.score}.`,
    `Sesión: ${state.sessionId}`,
  ].join("\n");
}

const sessionArg = { sessionId: z.string().uuid() };
const actionArg = { actionId: z.string().min(1).max(120).optional() };

export function createServer(): McpServer {
  const server = new McpServer({
    name: "investigation-game",
    version: "0.1.0",
  });

  const appMeta = { ui: { resourceUri: UI_RESOURCE_URI } };
  const appOnlyMeta = { ui: { resourceUri: UI_RESOURCE_URI, visibility: ["app" as const] } };

  // ---------- Model-visible tools ----------
  registerAppTool(
    server,
    "start_investigation",
    {
      title: "Start investigation",
      description:
        "Starts a new investigation game. The agent may supply a full CaseSpec (world, suspects, motives, methods, locations, clues, puzzles); the server secretly chooses and locks the solution in hybrid mode and never returns it. Omit caseSpec to play the default themed case: Órbita muerta — Protocolo Helios-9 (space station, station AI MIRA as a suspect).",
      inputSchema: z.object({
        caseSpec: CaseSpecSchema.optional(),
        seed: z.string().max(200).optional(),
        playerName: z.string().max(120).optional(),
      }),
      _meta: appMeta,
    },
    async ({ caseSpec, seed, playerName }) => {
      const session = store.create(createSession({ caseSpec, seed, playerName }));
      const state = publicState(session);
      return textResult(
        `Investigación creada.\n${stateText(state)}\nNarra la apertura usando solo el estado público; no conoces la solución secreta.`,
        state,
      );
    },
  );

  registerAppTool(
    server,
    "get_public_state",
    {
      title: "Get public game state",
      description: "Returns the public state of a session (never the secret solution) and renders the game UI.",
      inputSchema: z.object(sessionArg),
      _meta: appMeta,
    },
    async ({ sessionId }) => {
      const state = publicState(store.get(sessionId));
      return textResult(stateText(state), state);
    },
  );

  registerAppTool(
    server,
    "present_scene",
    {
      title: "Present scene",
      description:
        "Publishes a declarative scene composed from the closed component registry (StationMap, SceneView, TerminalLog, Timeline, SuspectGrid, EvidenceBoard, Inventory, CodeLock, AirlockSequence, AccusationForm, Notebook, ProgressHud). No arbitrary HTML/JS.",
      inputSchema: z.object({ ...sessionArg, scene: SceneSchema }),
      _meta: appMeta,
    },
    async ({ sessionId, scene }) => {
      const session = store.get(sessionId);
      const state = presentScene(session, scene);
      store.save(session);
      return textResult(`Escena «${scene.title}» presentada.`, state);
    },
  );

  registerAppTool(
    server,
    "interrogate_suspect",
    {
      title: "Interrogate suspect",
      description:
        "Returns a constrained brief so the agent can role-play a suspect using only public facts and discovered clues. It never reveals whether the suspect is responsible.",
      inputSchema: z.object({ ...sessionArg, suspectId: Id, topic: z.string().max(500).optional() }),
      _meta: appMeta,
    },
    async ({ sessionId, suspectId, topic }) => {
      const session = store.get(sessionId);
      const brief = interrogationBrief(session, suspectId, topic);
      return textResult(
        `Interroga a ${brief.suspect.name} siguiendo estas instrucciones:\n- ${brief.instructions.join("\n- ")}`,
        publicState(session),
        { brief },
      );
    },
  );

  registerAppTool(
    server,
    "record_interrogation",
    {
      title: "Record interrogation",
      description:
        "REQUIRED after answering in character via interrogate_suspect: record the exchange so the suspect card shows the thread and future briefs remember the claims (enabling contradictions). Pass the player's exact question, your exact in-character answer, up to 5 key claims the suspect made, and any discovered clue ids you showed them. Without this call there is no interrogation memory.",
      inputSchema: z.object({
        ...sessionArg,
        suspectId: Id,
        topic: z.string().max(500).optional(),
        question: z.string().min(1).max(1000).optional(),
        answer: z.string().min(1).max(4000).optional(),
        claims: z.array(z.string().min(1).max(200)).max(5).optional(),
        shownClueIds: z.array(Id).max(20).optional(),
        ...actionArg,
      }),
      _meta: appMeta,
    },
    async ({ sessionId, suspectId, topic, question, answer, claims, shownClueIds, actionId }) => {
      const session = store.get(sessionId);
      const result = recordInterrogation(session, {
        suspectId, topic, question, answer, claims, shownClueIds, actionId,
      });
      store.save(session);
      return textResult(result.message, result.state, { recorded: result.recorded });
    },
  );

  registerAppTool(
    server,
    "request_hint",
    {
      title: "Request hint",
      description: "Returns a progress-based hint that does not reveal the solution. Costs score.",
      inputSchema: z.object(sessionArg),
      _meta: appMeta,
    },
    async ({ sessionId }) => {
      const session = store.get(sessionId);
      const { hint, state } = requestHint(session);
      store.save(session);
      return textResult(hint, state, { hint });
    },
  );

  // ---------- App-only tools (hidden from the model) ----------
  registerAppTool(
    server,
    "get_session_snapshot",
    {
      title: "Get session snapshot",
      description: "App-only: refresh the public state from the UI.",
      inputSchema: z.object(sessionArg),
      _meta: appOnlyMeta,
    },
    async ({ sessionId }) => {
      const state = publicState(store.get(sessionId));
      return textResult(stateText(state), state);
    },
  );

  registerAppTool(
    server,
    "inspect_hotspot",
    {
      title: "Inspect hotspot",
      description: "App-only: inspect a location hotspot; may discover a clue or item.",
      inputSchema: z.object({ ...sessionArg, locationId: Id, hotspotId: Id, ...actionArg }),
      _meta: appOnlyMeta,
    },
    async ({ sessionId, locationId, hotspotId, actionId }) => {
      const session = store.get(sessionId);
      const result = inspectHotspot(session, { locationId, hotspotId, actionId });
      store.save(session);
      return textResult(result.message, result.state);
    },
  );

  registerAppTool(
    server,
    "submit_puzzle_attempt",
    {
      title: "Submit puzzle attempt",
      description: "App-only: submit a puzzle attempt (code for code_lock, sequence for airlock_sequence); the server checks it and grants rewards.",
      inputSchema: z.object({
        ...sessionArg,
        puzzleId: Id,
        code: z.string().min(1).max(32).optional(),
        sequence: z.array(z.string().min(1).max(120)).max(10).optional(),
        ...actionArg,
      }),
      _meta: appOnlyMeta,
    },
    async ({ sessionId, puzzleId, code, sequence, actionId }) => {
      const session = store.get(sessionId);
      const result = submitPuzzle(session, { puzzleId, code, sequence, actionId });
      store.save(session);
      return textResult(result.message, result.state, { correct: result.correct });
    },
  );

  registerAppTool(
    server,
    "connect_evidence",
    {
      title: "Connect evidence",
      description: "App-only: connect two discovered clues on the evidence board.",
      inputSchema: z.object({
        ...sessionArg,
        fromClueId: Id,
        toClueId: Id,
        note: z.string().max(500).optional(),
        ...actionArg,
      }),
      _meta: appOnlyMeta,
    },
    async ({ sessionId, fromClueId, toClueId, note, actionId }) => {
      const session = store.get(sessionId);
      const state = connectEvidence(session, { fromClueId, toClueId, note, actionId });
      store.save(session);
      return textResult("Evidencias conectadas.", state);
    },
  );

  registerAppTool(
    server,
    "save_note",
    {
      title: "Save note",
      description: "App-only: save a player note in the notebook.",
      inputSchema: z.object({ ...sessionArg, note: z.string().min(1).max(2000), ...actionArg }),
      _meta: appOnlyMeta,
    },
    async ({ sessionId, note, actionId }) => {
      const session = store.get(sessionId);
      const state = saveNote(session, { note, actionId });
      store.save(session);
      return textResult("Nota guardada.", state);
    },
  );

  registerAppTool(
    server,
    "submit_accusation",
    {
      title: "Submit accusation",
      description:
        "App-only: submit suspect + motive + method + supporting clues. The server evaluates it without revealing which field failed.",
      inputSchema: z.object({ ...sessionArg, accusation: AccusationSchema }),
      _meta: appOnlyMeta,
    },
    async ({ sessionId, accusation }) => {
      const session = store.get(sessionId);
      const result = submitAccusation(session, accusation);
      store.save(session);
      return textResult(result.message, result.state, { correct: result.correct });
    },
  );

  // ---------- UI resource ----------
  registerAppResource(
    server,
    "Investigation Game UI",
    UI_RESOURCE_URI,
    { mimeType: RESOURCE_MIME_TYPE },
    async () => ({
      contents: [{ uri: UI_RESOURCE_URI, mimeType: RESOURCE_MIME_TYPE, text: await readUiHtml() }],
    }),
  );

  // ---------- Rules / schema resources ----------
  server.registerResource(
    "game-rules",
    "game://rules",
    { title: "Game rules", mimeType: "text/markdown" },
    async () => ({
      contents: [
        {
          uri: "game://rules",
          mimeType: "text/markdown",
          text: [
            "# Reglas del juego",
            "- El agente narra; el servidor guarda el secreto y aplica las reglas.",
            "- El agente no conoce la solución en modo híbrido y no debe inventarla.",
            "- Toda escena se compone con componentes del registro cerrado, sin HTML libre.",
            "- La acusación exige sospechoso, móvil, método y al menos dos pistas de apoyo descubiertas.",
            "- Hay un máximo de tres acusaciones.",
            "- Tras cada interrogatorio, el agente registra pregunta, respuesta y afirmaciones con record_interrogation; el hilo vive en la tarjeta del sospechoso.",
            "- Las señales del director (director.signals) se calculan solo con estado público y se integran en la narración sin anunciarse.",
          ].join("\n"),
        },
      ],
    }),
  );

  server.registerResource(
    "case-schema",
    "game://schemas/case",
    { title: "CaseSpec schema summary", mimeType: "application/json" },
    async () => ({
      contents: [
        {
          uri: "game://schemas/case",
          mimeType: "application/json",
          text: JSON.stringify(
            {
              required: ["title", "premise", "suspects>=3", "methods>=2", "locations>=1", "clues>=3"],
              clueTagging:
                "Tag each clue with suspectIds and methodIds. At least one suspect+method pair needs >=2 supporting clues so the server can lock a fair secret.",
              components: [
                "StationMap",
                "SceneView",
                "TerminalLog",
                "Timeline",
                "AirlockSequence",
                "SuspectGrid",
                "EvidenceBoard",
                "Inventory",
                "CodeLock",
                "AccusationForm",
                "Notebook",
                "ProgressHud",
              ],
            },
            null,
            2,
          ),
        },
      ],
    }),
  );

  // ---------- Game-master prompt ----------
  server.registerPrompt(
    "game_master",
    {
      title: "Game master",
      description: "Instructions for the connected agent to create and narrate a fair investigation game.",
      argsSchema: {
        theme: z.string().optional().describe("Optional theme; default: Órbita muerta — Protocolo Helios-9, space station with AI MIRA"),
        difficulty: z.string().optional().describe("easy | normal | hard"),
      },
    },
    ({ theme, difficulty }) => ({
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text: [
              "Actúa como director de juego de una investigación interactiva.",
              theme ? `Temática: ${theme}.` : "Temática por defecto: Órbita muerta — Protocolo Helios-9. Estación espacial, tormenta de radiación, IA MIRA con 17 minutos de memoria perdidos, jugador oficial de seguridad recién despertado de hibernación. Tono: suspense sci-fi serio con humor seco ocasional de MIRA. Duración objetivo: 30-45 minutos.",
              difficulty ? `Dificultad: ${difficulty}.` : "",
              "1. Crea un CaseSpec completo y llama a start_investigation. Etiqueta cada pista con suspectIds y methodIds; al menos una combinación sospechoso+método debe tener dos o más pistas de apoyo.",
              "2. No elijas tú al culpable: el servidor bloquea la solución secreta en modo híbrido. No la adivines ni la afirmes.",
              "3. Narra solo desde el estado público. Usa present_scene para componer escenas con componentes permitidos.",
              "4. Para interrogatorios usa interrogate_suspect y respeta sus límites de conocimiento. El interrogatorio vive en la tarjeta del sospechoso: tras responder en personaje, llama SIEMPRE a record_interrogation con la pregunta exacta del jugador, tu respuesta exacta, hasta 5 afirmaciones clave (claims) y las pistas mostradas (shownClueIds). En el chat principal deja solo una línea breve confirmando que la respuesta quedó en la tarjeta; no repitas la respuesta completa.",
              "4b. Director de tensión: el estado público incluye director.signals y director.suggestedBeat, calculados solo con estado público. Tras cada acción del jugador, si hay una señal activa, intégrala en tu narración de forma natural, sin anunciar que es una señal ni mencionar el sistema. Si no hay señal, no fuerces micro-eventos.",
              "5. No inventes hechos canónicos que contradigan pistas, coartadas o eventos ya registrados.",
              "6. MIRA es un personaje y posible sospechosa: puede omitir o clasificar datos como corruptos, pero cada evasión debe dejar una pista comprobable. Nunca uses a MIRA para revelar la solución.",
              "7. Deja que el jugador inspeccione módulos, conecte evidencias, resuelva puzles y acuse desde la interfaz.",
            ]
              .filter(Boolean)
              .join("\n"),
          },
        },
      ],
    }),
  );

  return server;
}
