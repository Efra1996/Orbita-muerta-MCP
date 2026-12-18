import { App } from "@modelcontextprotocol/ext-apps";
import { StrictMode, useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AccusationForm,
  AirlockSequence,
  CodeLock,
  EvidenceBoard,
  Inventory,
  Notebook,
  ProgressHud,
  SceneView,
  StationMap,
  SuspectGrid,
  TerminalLog,
  Timeline,
} from "./components.js";
import type { PublicState } from "./types.js";
import "./styles.css";

const preview = new URLSearchParams(location.search).has("preview");

const previewState: PublicState = {
  sessionId: "00000000-0000-4000-8000-000000000001",
  version: 1,
  status: "active",
  title: "Órbita muerta: Protocolo Helios-9",
  premise: "Despiertas de hibernación en Helios-9. Mara Quintana ha muerto y MIRA ha perdido 17 minutos de registros.",
  objective: "Identifica a la persona responsable, su móvil y el método usado.",
  currentLocationId: "room-1",
  locations: [
    {
      id: "room-1",
      name: "Sala principal",
      description: "Espacio neutro de pruebas.",
      hotspots: [
        { id: "desk", label: "Mesa de trabajo", description: "Registro incompleto.", inspected: false, hasPuzzle: false },
        { id: "cabinet", label: "Armario codificado", description: "Cierre numérico.", inspected: false, hasPuzzle: true, puzzleId: "puzzle-code" },
      ],
    },
  ],
  suspects: [
    { id: "suspect-a", name: "Persona A", role: "Administración", description: "Conoce los accesos.", alibi: "Revisaba registros.", possibleMotives: ["Ocultar un error", "Beneficio económico"] },
    { id: "suspect-b", name: "Persona B", role: "Mantenimiento", description: "Conoce las cerraduras.", alibi: "Estaba en otra planta.", possibleMotives: ["Venganza", "Vender el objeto"] },
    { id: "suspect-c", name: "Persona C", role: "Visita", description: "Autorización temporal.", alibi: "Salió antes.", possibleMotives: ["Encargo externo", "Proteger su reputación"] },
  ],
  methods: [
    { id: "method-key", label: "Llave duplicada", description: "" },
    { id: "method-insider", label: "Ayuda interna", description: "" },
  ],
  clues: [],
  inventory: [],
  puzzles: [
    { id: "puzzle-code", type: "code_lock", title: "Cierre del núcleo de MIRA", prompt: "Faltan 17 minutos.", solved: false },
    {
      id: "puzzle-airlock", type: "airlock_sequence", title: "Secuencia segura de esclusa",
      prompt: "Iguala, sella, verifica, purga y solo entonces abre.",
      steps: ["Abrir compuerta exterior", "Purgar la atmósfera", "Igualar presión", "Verificar el traje", "Sellar compuerta interior"],
      sequenceLength: 5, solved: false,
    },
  ],
  timeline: [
    { id: "tl-1", time: "03:02", label: "Mara vista por última vez", description: "Entra en ingeniería.", kind: "access", reliability: "high", locationName: "Ingeniería" },
    { id: "tl-2", time: "03:11", label: "Empieza el hueco de 17 minutos", description: "Cámaras y memoria de MIRA dejan de registrar.", kind: "mira", reliability: "medium" },
    { id: "tl-3", time: "03:47", label: "Cuerpo encontrado", description: "Se despierta al oficial de seguridad: tú.", kind: "telemetry", reliability: "high" },
  ],
  timelineHidden: 4,
  connections: [],
  notes: [],
  hintsUsed: 0,
  accusationAttempts: 0,
  score: 1000,
  progress: { cluesFound: 0, cluesTotal: 5, puzzlesSolved: 0, puzzlesTotal: 1 },
  scene: {
    sceneId: "opening",
    locationId: "room-1",
    title: "Apertura",
    narration: "El agente narrará aquí la escena inicial.",
    components: [
      { type: "ProgressHud", props: {} },
      { type: "StationMap", props: {} },
      { type: "SceneView", props: {} },
      { type: "TerminalLog", props: {} },
      { type: "Timeline", props: {} },
      { type: "SuspectGrid", props: {} },
      { type: "EvidenceBoard", props: {} },
      { type: "Inventory", props: {} },
      { type: "CodeLock", props: {} },
      { type: "AirlockSequence", props: {} },
      { type: "Notebook", props: {} },
      { type: "AccusationForm", props: {} },
    ],
  },
  events: [],
  interrogations: [
    {
      suspectId: "suspect-a",
      question: "¿Dónde estabas a las 03:11?",
      answer: "Revisando registros. Como siempre. Pregunta a MIRA, si es que recuerda algo.",
      claims: ["Estaba revisando registros a las 03:11"],
      shownClueIds: [],
      at: "2026-12-18T15:00:00.000Z",
    },
  ],
  director: { signals: [], suggestedBeat: undefined },
};

function extract(result: unknown): { message?: string; state?: PublicState; correct?: boolean } {
  const r = result as {
    structuredContent?: { message?: string; state?: PublicState; correct?: boolean };
    content?: Array<{ type: string; text?: string }>;
  };
  return {
    message: r.structuredContent?.message ?? r.content?.find((c) => c.type === "text")?.text,
    state: r.structuredContent?.state,
    correct: r.structuredContent?.correct,
  };
}

function GameApp() {
  const appRef = useRef<App | null>(null);
  const [state, setState] = useState<PublicState | null>(preview ? previewState : null);
  const [message, setMessage] = useState(preview ? "Modo vista previa: las acciones no llaman al servidor." : "Conectando con el host MCP…");
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(preview);
  const [tab, setTab] = useState("resumen");

  useEffect(() => {
    if (preview) return;
    const app = new App({ name: "Investigation Game", version: "0.1.0" });
    appRef.current = app;
    app.ontoolresult = (result) => {
      const parsed = extract(result);
      if (parsed.state) setState(parsed.state);
      if (parsed.message) setMessage(parsed.message);
    };
    app
      .connect()
      .then(() => {
        setConnected(true);
        setMessage((prev) => (prev.startsWith("Conectando") ? "Listo. Pide al agente que inicie una investigación o empieza la demo." : prev));
      })
      .catch((error) => setMessage(`No se pudo conectar con el host: ${String(error)}`));
  }, []);

  const call = useCallback(async (name: string, args: Record<string, unknown>) => {
    if (preview) {
      setMessage(`Vista previa: se llamaría a ${name}.`);
      return { message: "preview" };
    }
    if (!appRef.current) throw new Error("App MCP no inicializada");
    setBusy(true);
    try {
      const result = await appRef.current.callServerTool({ name, arguments: args });
      const parsed = extract(result);
      if (parsed.state) setState(parsed.state);
      if (parsed.message) setMessage(parsed.message);
      return parsed;
    } catch (error) {
      setMessage(`Error llamando a ${name}: ${String(error)}`);
      return { message: String(error) };
    } finally {
      setBusy(false);
    }
  }, []);

  const interrogate = useCallback(
    async (suspectId: string, name: string, question: string) => {
      if (!state) return;
      if (preview) {
        // Simulate the recorded thread so the card layout can be eyeballed.
        setState((prev) =>
          prev
            ? {
                ...prev,
                interrogations: [
                  ...(prev.interrogations ?? []),
                  {
                    suspectId,
                    question,
                    answer: `(vista previa) ${name} respondería en personaje y el agente registraría la respuesta aquí.`,
                    claims: [],
                    shownClueIds: [],
                    at: new Date().toISOString(),
                  },
                ],
              }
            : prev,
        );
        setMessage(`Vista previa: pregunta a ${name} registrada en su tarjeta.`);
        return;
      }
      const actionId =
        globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      try {
        await appRef.current?.sendMessage({
          role: "user",
          content: [
            {
              type: "text",
              text: [
                `Interrogatorio en tarjeta — sesión ${state.sessionId}, sospechoso ${name} (${suspectId}).`,
                `Pregunta exacta del jugador: «${question}»`,
                "Instrucción cerrada, síguela en orden:",
                `1. Llama a interrogate_suspect con sessionId="${state.sessionId}", suspectId="${suspectId}" y topic="${question.replace(/"/g, "'")}" para obtener el brief (incluye afirmaciones anteriores: mantén coherencia y reacciona si una pista descubierta las contradice, sin confesar).`,
                `2. Responde en personaje como ${name}, breve, usando solo el brief y el estado público. No reveles ni insinúes la solución.`,
                `3. Llama a record_interrogation con sessionId="${state.sessionId}", suspectId="${suspectId}", question=la pregunta exacta de arriba, answer=tu respuesta exacta en personaje, claims=hasta 5 afirmaciones clave que hayas hecho, shownClueIds=pistas descubiertas que le hayas mostrado (o []), actionId="${actionId}".`,
                `4. En el chat principal deja solo una línea breve: «Respuesta de ${name} registrada en su tarjeta.» No repitas la respuesta completa fuera de la tarjeta.`,
              ].join("\n"),
            },
          ],
        });
        setMessage(`Pregunta enviada a ${name}. Su respuesta aparecerá en su tarjeta cuando el agente la registre.`);
      } catch (error) {
        setMessage(`El host no aceptó el mensaje de interrogatorio: ${String(error)}`);
      }
    },
    [state],
  );

  const renderComponent = (type: string) => {
    if (!state) return null;
    switch (type) {
      case "ProgressHud": return <ProgressHud key={type} state={state} />;
      case "StationMap": return <StationMap key={type} state={state} call={call} busy={busy} />;
      case "SceneView": return <SceneView key={type} state={state} call={call} busy={busy} />;
      case "TerminalLog": return <TerminalLog key={type} state={state} />;
      case "Timeline": return <Timeline key={type} state={state} />;
      case "AirlockSequence": return <AirlockSequence key={type} state={state} call={call} busy={busy} />;
      case "SuspectGrid": return <SuspectGrid key={type} state={state} onInterrogate={interrogate} />;
      case "EvidenceBoard": return <EvidenceBoard key={type} state={state} call={call} busy={busy} />;
      case "Inventory": return <Inventory key={type} state={state} />;
      case "CodeLock": return <CodeLock key={type} state={state} call={call} busy={busy} />;
      case "Notebook": return <Notebook key={type} state={state} call={call} busy={busy} />;
      case "AccusationForm": return <AccusationForm key={type} state={state} call={call} busy={busy} />;
      default: return null;
    }
  };

  const available = new Set(state?.scene.components.map((c) => c.type) ?? []);
  const sections = [
    { id: "resumen", label: "Resumen", badge: "", types: ["TerminalLog"] },
    { id: "explorar", label: "Explorar", badge: "", types: ["StationMap", "SceneView"] },
    { id: "pistas", label: "Pistas", badge: state ? `${state.progress.cluesFound}/${state.progress.cluesTotal}` : "", types: ["EvidenceBoard", "Inventory", "Notebook"] },
    { id: "sospechosos", label: "Sospechosos", badge: state ? String(state.suspects.length) : "", types: ["SuspectGrid"] },
    { id: "cronologia", label: "Cronología", badge: state && state.timelineHidden > 0 ? `+${state.timelineHidden}` : "", types: ["Timeline"] },
    { id: "puzles", label: "Puzles", badge: state ? `${state.progress.puzzlesSolved}/${state.progress.puzzlesTotal}` : "", types: ["CodeLock", "AirlockSequence"] },
    { id: "acusar", label: "Acusar", badge: state ? `${Math.max(0, 3 - state.accusationAttempts)} intentos` : "", types: ["AccusationForm"] },
  ].filter((section) => section.id === "resumen" || section.types.some((type) => available.has(type)));
  const active = sections.find((section) => section.id === tab) ?? sections[0];
  const currentLocation = state?.locations.find((l) => l.id === state.currentLocationId);
  const lastClue = state?.clues[state.clues.length - 1];
  const directorBeat = (() => {
    const kind = state?.director?.signals[0]?.kind;
    switch (kind) {
      case "no_interrogations_yet": return "MIRA sugiere interrogar a alguien desde su tarjeta.";
      case "stuck_exploring": return "MIRA tiene una observación para ti en la narración.";
      case "accusation_threshold_reached": return "Material suficiente: revisa el tablero y valora acusar.";
      case "puzzle_available_ignored": return "Hay un puzle desbloqueado esperando en Puzles.";
      case "theory_built": return "Tu teoría está en el tablero. MIRA opina en la narración.";
      case "long_session_no_progress": return "La estación se mueve: atento a la narración.";
      default: return undefined;
    }
  })();
  const nextStep = !state
    ? "Inicia el caso para empezar."
    : state.status === "solved"
      ? "Caso resuelto. Revisa el resumen o empieza otro."
      : state.status === "failed"
        ? "Sin intentos de acusación. Empieza un caso nuevo."
        : state.progress.cluesFound < 2
          ? "Explora módulos e inspecciona hotspots hasta reunir al menos 2 pistas."
          : "Interroga sospechosos, conecta pistas y acusa cuando puedas defenderlo.";

  return (
    <main>
      <header className="hero compact">
        <p className="eyebrow">Helios-9 · Consola de seguridad · MIRA en línea</p>
        <h1>{state?.title ?? "Investigation Game"}</h1>
        {!state && <p>El agente genera la narrativa; el servidor MCP guarda el secreto y aplica las reglas.</p>}
        {state && <p className="objective"><strong>Objetivo:</strong> {state.objective}</p>}
        <div className="row">
          <button className="primary" disabled={!connected || busy} onClick={() => void call("start_investigation", {})}>
            {state ? "Nuevo caso" : "Iniciar caso Helios-9"}
          </button>
          {state && (
            <>
              <button disabled={busy} onClick={() => void call("get_session_snapshot", { sessionId: state.sessionId })}>
                Actualizar
              </button>
              <button disabled={busy || state.status !== "active"} onClick={() => void call("request_hint", { sessionId: state.sessionId })}>
                Pedir pista (−50)
              </button>
            </>
          )}
        </div>
        {message && <p className="message" role="status">{message}</p>}
      </header>

      {state && (
        <>
          <section className="dashboard" aria-label="Estado de la investigación">
            <div className="stat"><span>Estado</span><strong className={`status-${state.status}`}>{state.status === "active" ? "En curso" : state.status === "solved" ? "Resuelto" : "Fallido"}</strong></div>
            <div className="stat"><span>Pistas</span><strong>{state.progress.cluesFound}/{state.progress.cluesTotal}</strong></div>
            <div className="stat"><span>Puzles</span><strong>{state.progress.puzzlesSolved}/{state.progress.puzzlesTotal}</strong></div>
            <div className="stat"><span>Intentos</span><strong>{Math.max(0, 3 - state.accusationAttempts)}/3</strong></div>
            <div className="stat"><span>Puntos</span><strong>{state.score}</strong></div>
            <div className="stat wide"><span>Estás en</span><strong>{currentLocation?.name ?? "—"}</strong><small>{lastClue ? `Última pista: ${lastClue.title}` : "Aún sin pistas. A explorar."}</small></div>
            <div className="stat wide next"><span>Siguiente paso sugerido</span><strong>{nextStep}</strong>{directorBeat && <small>{directorBeat}</small>}</div>
          </section>

          <nav className="tabs" aria-label="Secciones del caso">
            {sections.map((section) => (
              <button
                key={section.id}
                className={active?.id === section.id ? "tab active" : "tab"}
                aria-current={active?.id === section.id ? "page" : undefined}
                onClick={() => setTab(section.id)}
              >
                {section.label}
                {section.badge && <em>{section.badge}</em>}
              </button>
            ))}
          </nav>

          <section className="section" aria-label={active?.label}>
            {active?.types.filter((type) => available.has(type)).map((type) => renderComponent(type))}
            {active?.id === "resumen" && !available.has("TerminalLog") && (
              <div className="card"><h2>Resumen</h2><p className="muted">Elige una sección para investigar. El estado de arriba siempre está visible.</p></div>
            )}
          </section>
          <footer>
            Sesión {state.sessionId} · versión {state.version} · El estado público nunca incluye la solución hasta resolver el caso.
          </footer>
        </>
      )}
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GameApp />
  </StrictMode>,
);
