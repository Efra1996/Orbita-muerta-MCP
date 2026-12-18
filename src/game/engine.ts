import { createHash, randomUUID } from "node:crypto";
import { heliosCase } from "./helios-case.js";
import {
  AccusationSchema,
  CaseSpecSchema,
  SceneSchema,
  type CaseSpec,
  type Scene,
} from "./schemas.js";

export interface SecretSolution {
  suspectId: string;
  motive: string;
  methodId: string;
  supportingClueIds: string[];
}

export interface GameEvent {
  at: string;
  type: string;
  detail: string;
  /** Monotonic per-session action counter (absent in pre-Fase-1 sessions). */
  action?: number;
}

export interface InterrogationRecord {
  suspectId: string;
  topic?: string;
  question?: string;
  answer?: string;
  claims: string[];
  shownClueIds: string[];
  at: string;
}

export interface DirectorSignal {
  kind:
    | "no_interrogations_yet"
    | "stuck_exploring"
    | "accusation_threshold_reached"
    | "puzzle_available_ignored"
    | "theory_built"
    | "long_session_no_progress";
  intensity: 1 | 2 | 3;
  instruction: string;
}

export interface Session {
  id: string;
  version: number;
  status: "active" | "solved" | "failed";
  createdAt: string;
  updatedAt: string;
  playerName?: string;
  caseSpec: CaseSpec;
  secret: SecretSolution;
  currentLocationId: string;
  discoveredClueIds: string[];
  inventoryItemIds: string[];
  solvedPuzzleIds: string[];
  inspectedHotspotIds: string[];
  connections: Array<{ fromClueId: string; toClueId: string; note?: string }>;
  notes: string[];
  hintsUsed: number;
  accusationAttempts: number;
  score: number;
  scene: Scene;
  events: GameEvent[];
  processedActionIds: string[];
  /** Fase 1: full interrogation threads, recorded by the agent. */
  interrogations: InterrogationRecord[];
  /** Fase 1: monotonic action counter driving director-signal cooldown. */
  actionCount: number;
  /** Fase 1: actionCount when the last director signal was surfaced. */
  lastDirectorActionCount?: number;
}

/**
 * Tolerant migration for sessions persisted before Fase 1 (or any future
 * additive field): fills defaults in place instead of rejecting the session.
 */
export function migrateSession(session: Session): Session {
  const raw = session as Partial<Session>;
  if (!Array.isArray(raw.interrogations)) session.interrogations = [];
  if (typeof raw.actionCount !== "number") session.actionCount = session.events?.length ?? 0;
  if (!Array.isArray(raw.processedActionIds)) session.processedActionIds = [];
  if (!Array.isArray(raw.connections)) session.connections = [];
  if (!Array.isArray(raw.notes)) session.notes = [];
  if (!Array.isArray(raw.events)) session.events = [];
  return session;
}

export class GameError extends Error {}

function hashSeed(seed: string): number {
  return Number.parseInt(createHash("sha256").update(seed).digest("hex").slice(0, 8), 16);
}

function pick<T>(items: T[], seed: string): T {
  return items[hashSeed(seed) % items.length];
}

function uniqueIds(values: string[], label: string, issues: string[]) {
  if (new Set(values).size !== values.length) issues.push(`IDs duplicados en ${label}.`);
}

export function validateCase(caseSpec: CaseSpec): string[] {
  const issues: string[] = [];
  uniqueIds(caseSpec.suspects.map((x) => x.id), "suspects", issues);
  uniqueIds(caseSpec.methods.map((x) => x.id), "methods", issues);
  uniqueIds(caseSpec.locations.map((x) => x.id), "locations", issues);
  uniqueIds(caseSpec.clues.map((x) => x.id), "clues", issues);
  uniqueIds(caseSpec.items.map((x) => x.id), "items", issues);
  uniqueIds(caseSpec.puzzles.map((x) => x.id), "puzzles", issues);

  const suspectIds = new Set(caseSpec.suspects.map((x) => x.id));
  const methodIds = new Set(caseSpec.methods.map((x) => x.id));
  const clueIds = new Set(caseSpec.clues.map((x) => x.id));
  const itemIds = new Set(caseSpec.items.map((x) => x.id));
  const puzzleIds = new Set(caseSpec.puzzles.map((x) => x.id));

  for (const clue of caseSpec.clues) {
    for (const id of clue.suspectIds) if (!suspectIds.has(id)) issues.push(`La pista ${clue.id} referencia un sospechoso inexistente: ${id}.`);
    for (const id of clue.methodIds) if (!methodIds.has(id)) issues.push(`La pista ${clue.id} referencia un método inexistente: ${id}.`);
  }
  for (const location of caseSpec.locations) {
    uniqueIds(location.hotspots.map((x) => x.id), `hotspots de ${location.id}`, issues);
    for (const hotspot of location.hotspots) {
      if (hotspot.clueId && !clueIds.has(hotspot.clueId)) issues.push(`Hotspot ${hotspot.id}: pista inexistente ${hotspot.clueId}.`);
      if (hotspot.itemId && !itemIds.has(hotspot.itemId)) issues.push(`Hotspot ${hotspot.id}: objeto inexistente ${hotspot.itemId}.`);
      if (hotspot.puzzleId && !puzzleIds.has(hotspot.puzzleId)) issues.push(`Hotspot ${hotspot.id}: puzle inexistente ${hotspot.puzzleId}.`);
    }
  }
  for (const puzzle of caseSpec.puzzles) {
    if (puzzle.rewardClueId && !clueIds.has(puzzle.rewardClueId)) issues.push(`Puzle ${puzzle.id}: recompensa inexistente ${puzzle.rewardClueId}.`);
    if (puzzle.rewardItemId && !itemIds.has(puzzle.rewardItemId)) issues.push(`Puzle ${puzzle.id}: objeto inexistente ${puzzle.rewardItemId}.`);
    if (puzzle.type === "code_lock" && !puzzle.code) issues.push(`Puzle ${puzzle.id}: code_lock sin código.`);
    if (puzzle.type === "airlock_sequence") {
      if (!puzzle.steps?.length || !puzzle.sequence?.length) {
        issues.push(`Puzle ${puzzle.id}: airlock_sequence necesita steps y sequence.`);
      } else {
        const stepSet = new Set(puzzle.steps);
        if (stepSet.size !== puzzle.steps.length) issues.push(`Puzle ${puzzle.id}: pasos duplicados.`);
        for (const step of puzzle.sequence) {
          if (!stepSet.has(step)) issues.push(`Puzle ${puzzle.id}: paso de la secuencia no ofrecido: ${step}.`);
        }
        if (new Set(puzzle.sequence).size !== puzzle.sequence.length) {
          issues.push(`Puzle ${puzzle.id}: la secuencia repite pasos.`);
        }
      }
    }
  }
  uniqueIds(caseSpec.timeline.map((x) => x.id), "timeline", issues);
  const locationIds = new Set(caseSpec.locations.map((x) => x.id));
  for (const event of caseSpec.timeline) {
    if (event.suspectId && !suspectIds.has(event.suspectId)) issues.push(`Timeline ${event.id}: sospechoso inexistente ${event.suspectId}.`);
    if (event.locationId && !locationIds.has(event.locationId)) issues.push(`Timeline ${event.id}: ubicación inexistente ${event.locationId}.`);
    if (event.clueId && !clueIds.has(event.clueId)) issues.push(`Timeline ${event.id}: pista inexistente ${event.clueId}.`);
  }

  // Hybrid-mode solvability guard: at least one suspect/method pair must be
  // supported by two clues, so the server can lock a fair secret solution.
  const supported = caseSpec.suspects.some((suspect) =>
    caseSpec.methods.some(
      (method) =>
        caseSpec.clues.filter(
          (clue) => clue.suspectIds.includes(suspect.id) && clue.methodIds.includes(method.id),
        ).length >= 2,
    ),
  );
  if (!supported) {
    issues.push(
      "Caso no soluble en modo híbrido: ninguna combinación sospechoso+método está apoyada por al menos dos pistas etiquetadas.",
    );
  }
  return issues;
}

function chooseSecret(caseSpec: CaseSpec, seed: string): SecretSolution {
  const candidates = caseSpec.suspects.flatMap((suspect) =>
    caseSpec.methods.map((method) => {
      const supportingClueIds = caseSpec.clues
        .filter((clue) => clue.suspectIds.includes(suspect.id) && clue.methodIds.includes(method.id))
        .map((clue) => clue.id);
      return { suspect, method, supportingClueIds };
    }),
  ).filter((candidate) => candidate.supportingClueIds.length >= 2);

  if (!candidates.length) throw new GameError("No hay una solución secreta válida para este caso.");
  const chosen = pick(candidates, `${seed}:solution`);
  return {
    suspectId: chosen.suspect.id,
    motive: pick(chosen.suspect.possibleMotives, `${seed}:motive`),
    methodId: chosen.method.id,
    supportingClueIds: chosen.supportingClueIds,
  };
}

function defaultScene(caseSpec: CaseSpec): Scene {
  const first = caseSpec.locations[0];
  return {
    sceneId: "opening",
    locationId: first.id,
    title: caseSpec.title,
    narration: caseSpec.premise,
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
  };
}

function touch(session: Session, type: string, detail: string) {
  migrateSession(session);
  session.version += 1;
  session.actionCount += 1;
  session.updatedAt = new Date().toISOString();
  session.events.push({ at: session.updatedAt, type, detail, action: session.actionCount });
  if (session.events.length > 200) session.events = session.events.slice(-200);
  // Director cooldown bookkeeping: remember when a signal first surfaces so
  // publicState can suppress repeats for the next few actions. Equality is
  // allowed through so the triggering action itself still shows the signal.
  const signals = rawDirectorSignals(session);
  if (
    signals.length &&
    (session.lastDirectorActionCount === undefined ||
      session.actionCount - session.lastDirectorActionCount >= DIRECTOR_COOLDOWN_ACTIONS)
  ) {
    session.lastDirectorActionCount = session.actionCount;
  }
}

function assertActive(session: Session) {
  if (session.status !== "active") throw new GameError(`La partida ya terminó con estado: ${session.status}.`);
}

function claimAction(session: Session, actionId?: string): boolean {
  if (!actionId) return true;
  if (session.processedActionIds.includes(actionId)) return false;
  session.processedActionIds.push(actionId);
  if (session.processedActionIds.length > 500) {
    session.processedActionIds = session.processedActionIds.slice(-500);
  }
  return true;
}

export function createSession(input: {
  caseSpec?: unknown;
  seed?: string;
  playerName?: string;
}): Session {
  const caseSpec = CaseSpecSchema.parse(input.caseSpec ?? heliosCase);
  const issues = validateCase(caseSpec);
  if (issues.length) throw new GameError(`CaseSpec inválido:\n- ${issues.join("\n- ")}`);
  const now = new Date().toISOString();
  const session: Session = {
    id: randomUUID(),
    version: 1,
    status: "active",
    createdAt: now,
    updatedAt: now,
    playerName: input.playerName,
    caseSpec,
    secret: chooseSecret(caseSpec, input.seed ?? randomUUID()),
    currentLocationId: caseSpec.locations[0].id,
    discoveredClueIds: [],
    inventoryItemIds: [],
    solvedPuzzleIds: [],
    inspectedHotspotIds: [],
    connections: [],
    notes: [],
    hintsUsed: 0,
    accusationAttempts: 0,
    score: 1000,
    scene: defaultScene(caseSpec),
    events: [{ at: now, type: "created", detail: "Investigación creada.", action: 0 }],
    processedActionIds: [],
    interrogations: [],
    actionCount: 0,
  };
  return session;
}

const DIRECTOR_COOLDOWN_ACTIONS = 4;

function rawDirectorSignals(session: Session): DirectorSignal[] {
  if (session.status !== "active") return [];
  const signals: DirectorSignal[] = [];
  const clues = session.discoveredClueIds.length;

  if (clues >= 3 && session.interrogations.length === 0) {
    signals.push({
      kind: "no_interrogations_yet",
      intensity: 2,
      instruction:
        "MIRA comenta la última pista con humor seco y sugiere interrogar a alguien desde su tarjeta de sospechoso.",
    });
  }

  // Consecutive inspections at the tail of the log with nothing new found.
  let dryInspections = 0;
  for (let i = session.events.length - 1; i >= 0; i--) {
    const event = session.events[i];
    if (event.type !== "inspect") break;
    if (/Nueva pista|Nuevo objeto/.test(event.detail)) break;
    dryInspections += 1;
  }
  if (dryInspections >= 4) {
    signals.push({
      kind: "stuck_exploring",
      intensity: 2,
      instruction:
        "El jugador lleva varias inspecciones sin hallazgo: MIRA deja caer una observación útil sobre un módulo o sospechoso aún sin tocar, sin revelar hechos nuevos.",
    });
  }

  if (clues >= 6) {
    signals.push({
      kind: "accusation_threshold_reached",
      intensity: 1,
      instruction:
        "Ya hay material de sobra: sugiere revisar el tablero de evidencias, conectar pistas y valorar una acusación defendible.",
    });
  }

  for (const puzzle of session.caseSpec.puzzles) {
    if (session.solvedPuzzleIds.includes(puzzle.id)) continue;
    const hotspot = session.caseSpec.locations
      .flatMap((location) => location.hotspots.map((h) => ({ location, hotspot: h })))
      .find(({ hotspot: h }) => h.puzzleId === puzzle.id);
    if (!hotspot) continue;
    const key = `${hotspot.location.id}:${hotspot.hotspot.id}`;
    if (!session.inspectedHotspotIds.includes(key)) continue;
    const inspectEvent = [...session.events]
      .reverse()
      .find((e) => e.type === "inspect" && e.detail.includes(hotspot.hotspot.label));
    const attempted = session.events.some(
      (e) =>
        (e.type === "puzzle_failed" || e.type === "puzzle_solved") &&
        e.detail.includes(puzzle.title) &&
        (inspectEvent === undefined || (e.action ?? 0) >= (inspectEvent.action ?? 0)),
    );
    const since = session.actionCount - (inspectEvent?.action ?? 0);
    if (!attempted && since >= 4) {
      signals.push({
        kind: "puzzle_available_ignored",
        intensity: 1,
        instruction: `El puzle «${puzzle.title}» lleva rato desbloqueado sin intentarse: MIRA lo menciona de pasada, con sorna, sin dar la solución.`,
      });
      break;
    }
  }

  if (session.connections.length >= 3) {
    signals.push({
      kind: "theory_built",
      intensity: 2,
      instruction:
        "El jugador ha construido una teoría en el tablero: MIRA la comenta razonando solo sobre las pistas públicas conectadas, sin confirmar ni negar la solución.",
    });
  }

  const progressTypes = new Set(["puzzle_solved", "connect_evidence", "interrogation_recorded", "solved"]);
  let lastProgressAction = 0;
  session.events.forEach((event, index) => {
    const isProgress =
      progressTypes.has(event.type) ||
      (event.type === "inspect" && /Nueva pista|Nuevo objeto/.test(event.detail));
    if (isProgress) lastProgressAction = Math.max(lastProgressAction, event.action ?? index);
  });
  if (session.actionCount >= 12 && session.actionCount - lastProgressAction >= 8) {
    signals.push({
      kind: "long_session_no_progress",
      intensity: 3,
      instruction:
        "Sesión larga sin progreso: dispara un micro-evento (un sensor, un mensaje con retardo de la Tierra, un sospechoso que busca al jugador) que reabra la anticipación sin inventar hechos canónicos.",
    });
  }

  return signals.sort((a, b) => b.intensity - a.intensity);
}

/**
 * Director signals computed ONLY from public state (never the secret), with a
 * cooldown so the agent is nudged, not spammed.
 */
export function directorSignals(session: Session): {
  signals: DirectorSignal[];
  suggestedBeat?: string;
} {
  migrateSession(session);
  const last = session.lastDirectorActionCount;
  if (last !== undefined && session.actionCount - last > 0 && session.actionCount - last < DIRECTOR_COOLDOWN_ACTIONS) {
    return { signals: [], suggestedBeat: undefined };
  }
  const signals = rawDirectorSignals(session);
  return { signals, suggestedBeat: signals[0]?.instruction };
}

export function publicState(session: Session) {
  migrateSession(session);
  const discovered = new Set(session.discoveredClueIds);
  const inventory = new Set(session.inventoryItemIds);
  const solved = new Set(session.solvedPuzzleIds);
  return {
    sessionId: session.id,
    version: session.version,
    status: session.status,
    playerName: session.playerName,
    title: session.caseSpec.title,
    premise: session.caseSpec.premise,
    objective: session.caseSpec.objective,
    currentLocationId: session.currentLocationId,
    locations: session.caseSpec.locations.map((location) => ({
      id: location.id,
      name: location.name,
      description: location.description,
      hotspots: location.hotspots.map((hotspot) => ({
        id: hotspot.id,
        label: hotspot.label,
        description: hotspot.description,
        inspected: session.inspectedHotspotIds.includes(`${location.id}:${hotspot.id}`),
        hasPuzzle: Boolean(hotspot.puzzleId),
        puzzleId: hotspot.puzzleId,
      })),
    })),
    suspects: session.caseSpec.suspects.map((suspect) => ({
      ...suspect,
      interrogationCount: session.interrogations.filter((r) => r.suspectId === suspect.id).length,
    })),
    methods: session.caseSpec.methods,
    clues: session.caseSpec.clues
      .filter((clue) => discovered.has(clue.id))
      .map(({ suspectIds: _suspectIds, methodIds: _methodIds, ...clue }) => clue),
    inventory: session.caseSpec.items.filter((item) => inventory.has(item.id)),
    puzzles: session.caseSpec.puzzles.map((puzzle) => ({
      id: puzzle.id,
      type: puzzle.type,
      title: puzzle.title,
      prompt: puzzle.prompt,
      // Step labels are public; the correct order and codes never are.
      steps: puzzle.type === "airlock_sequence" ? puzzle.steps : undefined,
      sequenceLength: puzzle.type === "airlock_sequence" ? puzzle.sequence?.length : undefined,
      solved: solved.has(puzzle.id),
    })),
    timeline: session.caseSpec.timeline
      .filter((event) => !event.clueId || discovered.has(event.clueId))
      .map((event) => ({
        ...event,
        suspectName: event.suspectId
          ? session.caseSpec.suspects.find((x) => x.id === event.suspectId)?.name
          : undefined,
        locationName: event.locationId
          ? session.caseSpec.locations.find((x) => x.id === event.locationId)?.name
          : undefined,
      })),
    timelineHidden: session.caseSpec.timeline.filter(
      (event) => event.clueId && !discovered.has(event.clueId),
    ).length,
    connections: session.connections,
    notes: session.notes,
    hintsUsed: session.hintsUsed,
    accusationAttempts: session.accusationAttempts,
    score: session.score,
    progress: {
      cluesFound: session.discoveredClueIds.length,
      cluesTotal: session.caseSpec.clues.length,
      puzzlesSolved: session.solvedPuzzleIds.length,
      puzzlesTotal: session.caseSpec.puzzles.length,
    },
    scene: session.scene,
    events: session.events.slice(-20),
    // Full interrogation threads for the suspect cards (public: the player
    // asked these questions and heard these answers).
    interrogations: session.interrogations,
    director: directorSignals(session),
    // Only revealed after a correct accusation.
    solution: session.status === "solved" ? session.secret : undefined,
  };
}

export type PublicState = ReturnType<typeof publicState>;

export function presentScene(session: Session, rawScene: unknown) {
  assertActive(session);
  const scene = SceneSchema.parse(rawScene);
  if (scene.locationId && !session.caseSpec.locations.some((x) => x.id === scene.locationId)) {
    throw new GameError(`Ubicación inexistente: ${scene.locationId}.`);
  }
  session.scene = scene;
  if (scene.locationId) session.currentLocationId = scene.locationId;
  touch(session, "scene", `Escena presentada: ${scene.title}.`);
  return publicState(session);
}

export function inspectHotspot(
  session: Session,
  input: { locationId: string; hotspotId: string; actionId?: string },
) {
  assertActive(session);
  if (!claimAction(session, input.actionId)) return { state: publicState(session), message: "Acción ya procesada." };
  const location = session.caseSpec.locations.find((x) => x.id === input.locationId);
  const hotspot = location?.hotspots.find((x) => x.id === input.hotspotId);
  if (!location || !hotspot) throw new GameError("Punto de inspección inexistente.");
  session.currentLocationId = location.id;
  const key = `${location.id}:${hotspot.id}`;
  if (!session.inspectedHotspotIds.includes(key)) session.inspectedHotspotIds.push(key);

  const found: string[] = [];
  if (hotspot.clueId && !session.discoveredClueIds.includes(hotspot.clueId)) {
    session.discoveredClueIds.push(hotspot.clueId);
    session.score += 50;
    found.push(`Nueva pista: ${session.caseSpec.clues.find((x) => x.id === hotspot.clueId)?.title}`);
  }
  if (hotspot.itemId && !session.inventoryItemIds.includes(hotspot.itemId)) {
    session.inventoryItemIds.push(hotspot.itemId);
    found.push(`Nuevo objeto: ${session.caseSpec.items.find((x) => x.id === hotspot.itemId)?.name}`);
  }
  if (hotspot.puzzleId && !session.solvedPuzzleIds.includes(hotspot.puzzleId)) {
    const puzzle = session.caseSpec.puzzles.find((x) => x.id === hotspot.puzzleId);
    if (puzzle) found.push(`Puzle disponible: ${puzzle.title} (sección Puzles).`);
  }
  // Micro-reward: an inspection must never be an empty click. Re-inspecting
  // (or a hotspot with no clue/item/puzzle) still returns a deterministic
  // MIRA flavour beat — public facts only, never the secret.
  if (!found.length) {
    const beats = [
      `MIRA: «Nada nuevo en ${hotspot.label}. Lo cual, en esta estación, ya es sospechoso.»`,
      `MIRA: «${hotspot.label}, otra vez. Su persistencia quedará registrada. Como todo.»`,
      `Un sensor parpadea en ${location.name}. MIRA: «Ruido de la tormenta. Probablemente.»`,
      `MIRA: «Sin cambios en ${hotspot.label}. El hueco de 17 minutos sigue sin explicarse.»`,
    ];
    found.push(beats[hashSeed(`${location.id}:${hotspot.id}:${session.actionCount}`) % beats.length]);
  }
  touch(session, "inspect", `Inspeccionado ${hotspot.label}.${found.length ? ` ${found.join(" ")}` : ""}`);
  return {
    state: publicState(session),
    message: [hotspot.description, ...found].filter(Boolean).join("\n"),
  };
}

export function submitPuzzle(
  session: Session,
  input: { puzzleId: string; code?: string; sequence?: string[]; actionId?: string },
) {
  assertActive(session);
  if (!claimAction(session, input.actionId)) return { state: publicState(session), message: "Acción ya procesada.", correct: false };
  const puzzle = session.caseSpec.puzzles.find((x) => x.id === input.puzzleId);
  if (!puzzle) throw new GameError("Puzle inexistente.");
  if (session.solvedPuzzleIds.includes(puzzle.id)) {
    return { state: publicState(session), message: "Ese puzle ya estaba resuelto.", correct: true };
  }
  const correct =
    puzzle.type === "airlock_sequence"
      ? JSON.stringify(input.sequence ?? []) === JSON.stringify(puzzle.sequence ?? [])
      : (input.code ?? "").trim() === puzzle.code;
  if (!correct) {
    session.score = Math.max(0, session.score - 25);
    touch(session, "puzzle_failed", `Intento fallido en ${puzzle.title}.`);
    return { state: publicState(session), message: puzzle.type === "airlock_sequence" ? "Secuencia incorrecta. MIRA ha bloqueado la esclusa por seguridad." : "Código incorrecto.", correct: false };
  }
  session.solvedPuzzleIds.push(puzzle.id);
  session.score += 100;
  if (puzzle.rewardClueId && !session.discoveredClueIds.includes(puzzle.rewardClueId)) {
    session.discoveredClueIds.push(puzzle.rewardClueId);
  }
  if (puzzle.rewardItemId && !session.inventoryItemIds.includes(puzzle.rewardItemId)) {
    session.inventoryItemIds.push(puzzle.rewardItemId);
  }
  touch(session, "puzzle_solved", `Puzle resuelto: ${puzzle.title}.`);
  return { state: publicState(session), message: puzzle.type === "airlock_sequence" ? "Secuencia correcta. La esclusa se abre y revela lo que guardaba." : "Código correcto. Se ha desbloqueado una recompensa.", correct: true };
}

export function connectEvidence(
  session: Session,
  input: { fromClueId: string; toClueId: string; note?: string; actionId?: string },
) {
  assertActive(session);
  if (!claimAction(session, input.actionId)) return publicState(session);
  for (const id of [input.fromClueId, input.toClueId]) {
    if (!session.discoveredClueIds.includes(id)) throw new GameError(`Solo puedes conectar pistas descubiertas: ${id}.`);
  }
  if (input.fromClueId === input.toClueId) throw new GameError("Una pista no puede conectarse consigo misma.");
  const exists = session.connections.some(
    (x) =>
      (x.fromClueId === input.fromClueId && x.toClueId === input.toClueId) ||
      (x.fromClueId === input.toClueId && x.toClueId === input.fromClueId),
  );
  if (!exists) session.connections.push({ fromClueId: input.fromClueId, toClueId: input.toClueId, note: input.note });
  touch(session, "connect_evidence", "Evidencias conectadas en el tablero.");
  return publicState(session);
}

export function saveNote(session: Session, input: { note: string; actionId?: string }) {
  assertActive(session);
  if (!claimAction(session, input.actionId)) return publicState(session);
  const note = input.note.trim();
  if (!note) throw new GameError("La nota está vacía.");
  session.notes.push(note.slice(0, 2000));
  touch(session, "note", "Nota guardada.");
  return publicState(session);
}

export function interrogationBrief(session: Session, suspectId: string, topic?: string) {
  migrateSession(session);
  const suspect = session.caseSpec.suspects.find((x) => x.id === suspectId);
  if (!suspect) throw new GameError("Sospechoso inexistente.");
  const knownClues = session.caseSpec.clues.filter(
    (clue) => session.discoveredClueIds.includes(clue.id) && clue.suspectIds.includes(suspectId),
  );
  const previous = session.interrogations.filter((r) => r.suspectId === suspectId);
  const previousClaims = previous.flatMap((r) => r.claims);
  const shownClueIds = [...new Set(previous.flatMap((r) => r.shownClueIds))];
  return {
    suspect,
    topic,
    knownClues: knownClues.map(({ id, title, description, reliability }) => ({ id, title, description, reliability })),
    previousClaims,
    shownClueIds,
    previousQuestions: previous.map((r) => r.question).filter(Boolean),
    instructions: [
      "Interpreta a este sospechoso usando solo su descripción, coartada y las pistas conocidas listadas.",
      "No afirmes ni niegues ser la persona responsable.",
      "No inventes hechos canónicos nuevos; si necesitas uno, preséntalo como declaración del personaje, no como verdad confirmada.",
      "Mantén la respuesta breve y deja una posible siguiente pregunta para el jugador.",
      ...(previousClaims.length
        ? [
            `Ya afirmaste antes: ${previousClaims.map((c) => `«${c}»`).join("; ")}. Mantén la coherencia con eso.`,
            "Si una pista descubierta contradice una afirmación anterior, reacciona: nervios, corrección de coartada o un desliz. No confieses.",
          ]
        : []),
      "Al terminar de responder en personaje, registra el intercambio con record_interrogation: la pregunta exacta del jugador, tu respuesta exacta, hasta 5 afirmaciones clave (claims) y las pistas que le hayas mostrado (shownClueIds). Sin ese registro no hay memoria ni contradicciones.",
    ],
  };
}

export function recordInterrogation(
  session: Session,
  input: {
    suspectId: string;
    topic?: string;
    question?: string;
    answer?: string;
    claims?: string[];
    shownClueIds?: string[];
    actionId?: string;
  },
) {
  migrateSession(session);
  assertActive(session);
  if (!claimAction(session, input.actionId)) {
    return { state: publicState(session), message: "Interrogatorio ya registrado.", recorded: false };
  }
  const suspect = session.caseSpec.suspects.find((x) => x.id === input.suspectId);
  if (!suspect) throw new GameError("Sospechoso inexistente.");
  const shownClueIds = [...new Set(input.shownClueIds ?? [])];
  for (const clueId of shownClueIds) {
    if (!session.caseSpec.clues.some((c) => c.id === clueId)) {
      throw new GameError(`Pista mostrada inexistente: ${clueId}.`);
    }
    if (!session.discoveredClueIds.includes(clueId)) {
      throw new GameError(`No puedes mostrar una pista aún no descubierta: ${clueId}.`);
    }
  }
  const claims = (input.claims ?? [])
    .map((claim) => claim.trim().slice(0, 200))
    .filter(Boolean)
    .slice(0, 5);
  const record: InterrogationRecord = {
    suspectId: input.suspectId,
    topic: input.topic?.trim().slice(0, 500) || undefined,
    question: input.question?.trim().slice(0, 1000) || undefined,
    answer: input.answer?.trim().slice(0, 4000) || undefined,
    claims,
    shownClueIds,
    at: new Date().toISOString(),
  };
  session.interrogations.push(record);
  if (session.interrogations.length > 200) {
    session.interrogations = session.interrogations.slice(-200);
  }
  touch(session, "interrogation_recorded", `Interrogatorio registrado: ${suspect.name}.`);
  return {
    state: publicState(session),
    message: `Interrogatorio de ${suspect.name} registrado en su tarjeta (${claims.length} afirmación/es).`,
    recorded: true,
    record,
  };
}

export function requestHint(session: Session) {
  assertActive(session);
  session.hintsUsed += 1;
  session.score = Math.max(0, session.score - 50);
  const undiscoveredHotspot = session.caseSpec.locations
    .flatMap((location) => location.hotspots.map((hotspot) => ({ location, hotspot })))
    .find(({ location, hotspot }) => !session.inspectedHotspotIds.includes(`${location.id}:${hotspot.id}`));
  const unsolvedPuzzle = session.caseSpec.puzzles.find((p) => !session.solvedPuzzleIds.includes(p.id));
  const hint = undiscoveredHotspot
    ? `Revisa «${undiscoveredHotspot.hotspot.label}» en ${undiscoveredHotspot.location.name}.`
    : unsolvedPuzzle
      ? `El puzle «${unsolvedPuzzle.title}» aún guarda información.`
      : "Compara las pistas de alta fiabilidad y busca qué sospechoso y método aparecen juntos más de una vez.";
  touch(session, "hint", "Pista de ayuda solicitada.");
  return { hint, state: publicState(session) };
}

export function submitAccusation(session: Session, raw: unknown) {
  assertActive(session);
  const accusation = AccusationSchema.parse(raw);
  session.accusationAttempts += 1;
  const supporting = accusation.clueIds.filter((id) => session.secret.supportingClueIds.includes(id));
  const discoveredSupporting = supporting.filter((id) => session.discoveredClueIds.includes(id));
  const checks = {
    suspect: accusation.suspectId === session.secret.suspectId,
    motive: accusation.motive === session.secret.motive,
    method: accusation.methodId === session.secret.methodId,
    evidence: discoveredSupporting.length >= 2,
  };
  const correct = Object.values(checks).every(Boolean);
  if (correct) {
    session.status = "solved";
    session.score += 500;
    touch(session, "solved", "Acusación correcta. Caso resuelto.");
  } else {
    session.score = Math.max(0, session.score - 150);
    if (session.accusationAttempts >= 3) session.status = "failed";
    touch(session, "accusation_failed", `Acusación incorrecta (${session.accusationAttempts}/3).`);
  }
  return {
    correct,
    // Deliberately aggregate-only: do not tell the player which field failed.
    message: correct
      ? "Acusación correcta. La cadena de pruebas sostiene la conclusión."
      : session.status === "failed"
        ? "La acusación no se sostiene y se han agotado los intentos."
        : "La acusación todavía no se sostiene con las pruebas presentadas.",
    state: publicState(session),
  };
}
