import { useMemo, useState } from "react";
import type { PublicState, ToolCaller } from "./types.js";

const actionId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

export function ProgressHud({ state }: { state: PublicState }) {
  return (
    <section className="hud" aria-label="Progreso">
      <div><strong>{state.score}</strong><span>puntos</span></div>
      <div><strong>{state.progress.cluesFound}/{state.progress.cluesTotal}</strong><span>pistas</span></div>
      <div><strong>{state.progress.puzzlesSolved}/{state.progress.puzzlesTotal}</strong><span>puzles</span></div>
      <div><strong>{state.accusationAttempts}/3</strong><span>acusaciones</span></div>
      <div className={`status status-${state.status}`}>{state.status}</div>
    </section>
  );
}

export function SceneView({
  state,
  call,
  busy,
}: {
  state: PublicState;
  call: ToolCaller;
  busy: boolean;
}) {
  const [locationId, setLocationId] = useState(state.currentLocationId);
  const location = state.locations.find((x) => x.id === locationId) ?? state.locations[0];
  return (
    <section className="card scene">
      <div className="card-head">
        <div>
          <p className="eyebrow">Escena</p>
          <h2>{state.scene.title}</h2>
        </div>
        <select value={location?.id} onChange={(e) => setLocationId(e.target.value)} aria-label="Ubicación">
          {state.locations.map((x) => (
            <option key={x.id} value={x.id}>{x.name}</option>
          ))}
        </select>
      </div>
      {state.scene.narration && <p className="narration">{state.scene.narration}</p>}
      <h3>{location?.name}</h3>
      <p>{location?.description}</p>
      <div className="hotspots">
        {location?.hotspots.map((hotspot) => (
          <button
            key={hotspot.id}
            disabled={busy || state.status !== "active"}
            onClick={() =>
              void call("inspect_hotspot", {
                sessionId: state.sessionId,
                locationId: location.id,
                hotspotId: hotspot.id,
                actionId: actionId(),
              })
            }
          >
            <span>{hotspot.inspected ? "✓ " : "⌕ "}{hotspot.label}</span>
            <small>{hotspot.description}</small>
            {hotspot.hasPuzzle && <em>Contiene un puzle</em>}
          </button>
        ))}
      </div>
    </section>
  );
}

export function SuspectGrid({
  state,
  onInterrogate,
}: {
  state: PublicState;
  onInterrogate: (suspectId: string, name: string, question: string) => Promise<void> | void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [sendingId, setSendingId] = useState<string | null>(null);
  const threadFor = (suspectId: string) =>
    (state.interrogations ?? []).filter((record) => record.suspectId === suspectId);

  const ask = async (suspectId: string, name: string) => {
    const question = (drafts[suspectId] ?? "").trim();
    if (!question || sendingId) return;
    setSendingId(suspectId);
    try {
      await onInterrogate(suspectId, name, question);
      setDrafts((prev) => ({ ...prev, [suspectId]: "" }));
    } finally {
      setSendingId(null);
    }
  };

  return (
    <section className="card">
      <p className="eyebrow">Sospechosos</p>
      <h2>Personas de interés</h2>
      <p className="muted">
        Abre una tarjeta para interrogar: la pregunta y la respuesta viven en su hilo, no en el chat principal.
      </p>
      <div className="grid suspect-grid">
        {state.suspects.map((suspect) => {
          const thread = threadFor(suspect.id);
          const open = openId === suspect.id;
          return (
            <article className={`suspect ${open ? "open" : ""}`} key={suspect.id}>
              <div className="suspect-head">
                <div className="avatar" aria-hidden>{suspect.name.slice(0, 1)}</div>
                <div>
                  <h3>{suspect.name}</h3>
                  <p className="muted">{suspect.role}</p>
                </div>
                <span className="thread-count" title="Interrogatorios registrados">
                  {suspect.interrogationCount ?? thread.length} 💬
                </span>
              </div>
              <p>{suspect.description}</p>
              <p><strong>Coartada:</strong> {suspect.alibi}</p>
              <p><strong>Móviles posibles:</strong> {suspect.possibleMotives.join(" · ")}</p>
              <button
                aria-expanded={open}
                onClick={() => setOpenId(open ? null : suspect.id)}
              >
                {open ? "Cerrar interrogatorio" : thread.length ? "Abrir hilo de interrogatorio" : "Interrogar"}
              </button>
              {open && (
                <div className="interrogation">
                  <div className="thread" aria-label={`Hilo con ${suspect.name}`}>
                    {thread.length === 0 ? (
                      <p className="muted">Sin preguntas todavía. Que empiece el interrogatorio.</p>
                    ) : (
                      thread.map((record, index) => (
                        <div className="exchange" key={`${record.at}-${index}`}>
                          {record.question && (
                            <p className="bubble player"><span>Tú</span>{record.question}</p>
                          )}
                          {record.answer && (
                            <p className="bubble suspect-answer"><span>{suspect.name}</span>{record.answer}</p>
                          )}
                          {record.claims.length > 0 && (
                            <ul className="claims">
                              {record.claims.map((claim) => (
                                <li key={claim}>Afirmó: «{claim}»</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))
                    )}
                    {sendingId === suspect.id && (
                      <p className="muted">Esperando respuesta del agente… aparecerá aquí, en la tarjeta.</p>
                    )}
                  </div>
                  <div className="ask-row">
                    <input
                      value={drafts[suspect.id] ?? ""}
                      maxLength={1000}
                      placeholder={`Pregunta a ${suspect.name}…`}
                      disabled={state.status !== "active" || sendingId === suspect.id}
                      onChange={(e) => setDrafts({ ...drafts, [suspect.id]: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void ask(suspect.id, suspect.name);
                      }}
                      aria-label={`Pregunta para ${suspect.name}`}
                    />
                    <button
                      className="primary"
                      disabled={
                        state.status !== "active" ||
                        sendingId === suspect.id ||
                        !(drafts[suspect.id] ?? "").trim()
                      }
                      onClick={() => void ask(suspect.id, suspect.name)}
                    >
                      Preguntar
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function EvidenceBoard({
  state,
  call,
  busy,
}: {
  state: PublicState;
  call: ToolCaller;
  busy: boolean;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const title = (id: string) => state.clues.find((x) => x.id === id)?.title ?? id;
  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev.slice(-1), id]));
  return (
    <section className="card board">
      <p className="eyebrow">Tablero</p>
      <h2>Evidencias</h2>
      {state.clues.length === 0 ? (
        <p className="muted">Todavía no has descubierto pistas. Inspecciona la escena.</p>
      ) : (
        <>
          <div className="grid">
            {state.clues.map((clue) => (
              <button
                key={clue.id}
                className={`clue ${selected.includes(clue.id) ? "selected" : ""}`}
                onClick={() => toggle(clue.id)}
              >
                <span className={`reliability ${clue.reliability}`}>{clue.reliability}</span>
                <strong>{clue.title}</strong>
                <small>{clue.description}</small>
              </button>
            ))}
          </div>
          <button
            className="primary"
            disabled={busy || selected.length !== 2 || state.status !== "active"}
            onClick={async () => {
              await call("connect_evidence", {
                sessionId: state.sessionId,
                fromClueId: selected[0],
                toClueId: selected[1],
                actionId: actionId(),
              });
              setSelected([]);
            }}
          >
            Conectar las dos pistas seleccionadas
          </button>
          {state.connections.length > 0 && (
            <ul className="connections">
              {state.connections.map((c, i) => (
                <li key={i}>{title(c.fromClueId)} ↔ {title(c.toClueId)}</li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

export function Inventory({ state }: { state: PublicState }) {
  return (
    <section className="card">
      <p className="eyebrow">Inventario</p>
      <h2>Objetos</h2>
      {state.inventory.length === 0 ? (
        <p className="muted">Sin objetos todavía.</p>
      ) : (
        <ul className="items">
          {state.inventory.map((item) => (
            <li key={item.id}><strong>{item.name}</strong><span>{item.description}</span></li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function CodeLock({
  state,
  call,
  busy,
}: {
  state: PublicState;
  call: ToolCaller;
  busy: boolean;
}) {
  const [codes, setCodes] = useState<Record<string, string>>({});
  const puzzles = state.puzzles.filter((p) => p.type === "code_lock");
  if (!puzzles.length) return null;
  return (
    <section className="card">
      <p className="eyebrow">Puzle</p>
      <h2>Cierre codificado</h2>
      {puzzles.map((puzzle) => (
        <div className="puzzle" key={puzzle.id}>
          <h3>{puzzle.title} {puzzle.solved ? "✓" : ""}</h3>
          <p>{puzzle.prompt}</p>
          <div className="row">
            <input
              inputMode="numeric"
              placeholder="Código"
              disabled={puzzle.solved || state.status !== "active"}
              value={codes[puzzle.id] ?? ""}
              onChange={(e) => setCodes({ ...codes, [puzzle.id]: e.target.value })}
            />
            <button
              className="primary"
              disabled={busy || puzzle.solved || !codes[puzzle.id] || state.status !== "active"}
              onClick={() =>
                void call("submit_puzzle_attempt", {
                  sessionId: state.sessionId,
                  puzzleId: puzzle.id,
                  code: codes[puzzle.id],
                  actionId: actionId(),
                })
              }
            >
              Probar
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}

export function Notebook({
  state,
  call,
  busy,
}: {
  state: PublicState;
  call: ToolCaller;
  busy: boolean;
}) {
  const [note, setNote] = useState("");
  return (
    <section className="card">
      <p className="eyebrow">Libreta</p>
      <h2>Notas del jugador</h2>
      <ul>{state.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
      <div className="row">
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Escribe una deducción…" />
        <button
          disabled={busy || !note.trim() || state.status !== "active"}
          onClick={async () => {
            await call("save_note", { sessionId: state.sessionId, note, actionId: actionId() });
            setNote("");
          }}
        >
          Guardar
        </button>
      </div>
    </section>
  );
}

export function AccusationForm({
  state,
  call,
  busy,
}: {
  state: PublicState;
  call: ToolCaller;
  busy: boolean;
}) {
  const [suspectId, setSuspectId] = useState(state.suspects[0]?.id ?? "");
  const suspect = state.suspects.find((x) => x.id === suspectId);
  const [motive, setMotive] = useState("");
  const [methodId, setMethodId] = useState(state.methods[0]?.id ?? "");
  const [clueIds, setClueIds] = useState<string[]>([]);
  const effectiveMotive = motive || suspect?.possibleMotives[0] || "";
  const canSubmit = useMemo(
    () => state.status === "active" && suspectId && effectiveMotive && methodId && clueIds.length >= 2,
    [state.status, suspectId, effectiveMotive, methodId, clueIds],
  );
  return (
    <section className="card accusation">
      <p className="eyebrow">Resolución</p>
      <h2>Formular acusación</h2>
      <p className="muted">Necesitas culpable, móvil, método y al menos dos pistas de apoyo descubiertas. Máximo tres intentos.</p>
      <label>Sospechoso
        <select value={suspectId} onChange={(e) => { setSuspectId(e.target.value); setMotive(""); }}>
          {state.suspects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label>Móvil
        <select value={effectiveMotive} onChange={(e) => setMotive(e.target.value)}>
          {suspect?.possibleMotives.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </label>
      <label>Método
        <select value={methodId} onChange={(e) => setMethodId(e.target.value)}>
          {state.methods.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </label>
      <fieldset>
        <legend>Pruebas</legend>
        {state.clues.map((clue) => (
          <label className="check" key={clue.id}>
            <input
              type="checkbox"
              checked={clueIds.includes(clue.id)}
              onChange={(e) =>
                setClueIds((prev) => (e.target.checked ? [...prev, clue.id] : prev.filter((x) => x !== clue.id)))
              }
            />
            {clue.title}
          </label>
        ))}
        {!state.clues.length && <p className="muted">Descubre pistas antes de acusar.</p>}
      </fieldset>
      <button
        className="danger"
        disabled={busy || !canSubmit}
        onClick={() =>
          void call("submit_accusation", {
            sessionId: state.sessionId,
            accusation: { suspectId, motive: effectiveMotive, methodId, clueIds },
          })
        }
      >
        Presentar acusación
      </button>
      {state.status === "solved" && state.solution && (
        <p className="success">
          Caso resuelto: {state.suspects.find((s) => s.id === state.solution?.suspectId)?.name} — {state.solution.motive}.
        </p>
      )}
      {state.status === "failed" && <p className="error">Caso no resuelto: se agotaron las acusaciones.</p>}
    </section>
  );
}

export function StationMap({
  state,
  call,
  busy,
}: {
  state: PublicState;
  call: ToolCaller;
  busy: boolean;
}) {
  const [selectedId, setSelectedId] = useState(state.currentLocationId);
  const selected = state.locations.find((x) => x.id === selectedId) ?? state.locations[0];
  return (
    <section className="card station-map">
      <p className="eyebrow">Helios-9 · Módulos</p>
      <h2>Mapa de la estación</h2>
      <div className="module-grid" role="list">
        {state.locations.map((location) => {
          const inspected = location.hotspots.filter((h) => h.inspected).length;
          return (
            <button
              key={location.id}
              role="listitem"
              className={`module ${location.id === selected?.id ? "selected" : ""} ${location.id === state.currentLocationId ? "current" : ""}`}
              onClick={() => setSelectedId(location.id)}
            >
              <span className="module-dot" aria-hidden />
              <strong>{location.name}</strong>
              <small>{inspected}/{location.hotspots.length} puntos inspeccionados</small>
              {location.id === state.currentLocationId && <em>Posición actual</em>}
            </button>
          );
        })}
      </div>
      {selected && (
        <div className="module-detail">
          <h3>{selected.name}</h3>
          <p>{selected.description}</p>
          <div className="hotspots">
            {selected.hotspots.map((hotspot) => (
              <button
                key={hotspot.id}
                disabled={busy || state.status !== "active"}
                onClick={() =>
                  void call("inspect_hotspot", {
                    sessionId: state.sessionId,
                    locationId: selected.id,
                    hotspotId: hotspot.id,
                    actionId: actionId(),
                  })
                }
              >
                <span>{hotspot.inspected ? "✓ " : "⌕ "}{hotspot.label}</span>
                <small>{hotspot.description}</small>
                {hotspot.hasPuzzle && <em>Acceso codificado</em>}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function TerminalLog({ state }: { state: PublicState }) {
  const lines = [
    "[MIRA] Consola de seguridad enlazada. Buenos días, oficial. Llega 17 minutos tarde a un asesinato.",
    `[SISTEMA] Tormenta de radiación: evacuación no disponible. Retardo con la Tierra: 11 min.`,
    `[CASO] ${state.title} · estado ${state.status} · puntuación ${state.score}`,
    ...state.clues.map((clue) => `[EVIDENCIA:${clue.reliability.toUpperCase()}] ${clue.title}`),
    ...state.events.slice(-8).map((event) => `[${event.at.slice(11, 19)}] ${event.detail}`),
    state.status === "active"
      ? "[MIRA] Sigo sin recordar el intervalo crítico. Le sugiero que no confíe en nadie. Incluyéndome."
      : "[MIRA] Protocolo de acusación cerrado. Archivo sellado para la Tierra.",
  ];
  return (
    <section className="card terminal">
      <p className="eyebrow">MIRA · Registro</p>
      <h2>Terminal de la estación</h2>
      <pre aria-label="Registro de MIRA">{lines.join("\n")}</pre>
    </section>
  );
}

const KIND_LABEL: Record<string, string> = {
  telemetry: "Telemetría",
  access: "Acceso",
  testimony: "Testimonio",
  mira: "MIRA",
  medical: "Médico",
  comms: "Comunicaciones",
};

export function Timeline({ state }: { state: PublicState }) {
  const [kind, setKind] = useState<string>("all");
  const events = state.timeline.filter((e) => kind === "all" || e.kind === kind);
  return (
    <section className="card timeline-card">
      <div className="card-head">
        <div>
          <p className="eyebrow">Reconstrucción</p>
          <h2>Línea temporal</h2>
        </div>
        <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Filtrar por tipo">
          <option value="all">Todo</option>
          {Object.entries(KIND_LABEL).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
      {events.length === 0 ? (
        <p className="muted">Sin eventos de este tipo todavía.</p>
      ) : (
        <ol className="timeline">
          {events.map((event) => (
            <li key={event.id} className={`tl-${event.kind}`}>
              <time>{event.time}</time>
              <div>
                <strong>{event.label}</strong>
                <span className={`reliability ${event.reliability}`}>{event.reliability}</span>
                <p>{event.description}</p>
                <small>
                  {KIND_LABEL[event.kind]}
                  {event.locationName ? ` · ${event.locationName}` : ""}
                  {event.suspectName ? ` · ${event.suspectName}` : ""}
                </small>
              </div>
            </li>
          ))}
        </ol>
      )}
      {state.timelineHidden > 0 && (
        <p className="muted">
          MIRA retiene {state.timelineHidden} evento(s) hasta que descubras las pistas que los desbloquean.
        </p>
      )}
    </section>
  );
}

export function AirlockSequence({
  state,
  call,
  busy,
}: {
  state: PublicState;
  call: ToolCaller;
  busy: boolean;
}) {
  const puzzles = state.puzzles.filter((p) => p.type === "airlock_sequence");
  const [chosen, setChosen] = useState<Record<string, string[]>>({});
  if (!puzzles.length) return null;
  return (
    <section className="card airlock">
      <p className="eyebrow">Puzle · Esclusa</p>
      <h2>Secuencia segura de esclusa</h2>
      {puzzles.map((puzzle) => {
        const selected = chosen[puzzle.id] ?? [];
        const target = puzzle.sequenceLength ?? puzzle.steps?.length ?? 0;
        return (
          <div className="puzzle" key={puzzle.id}>
            <h3>{puzzle.title} {puzzle.solved ? "✓" : ""}</h3>
            <p>{puzzle.prompt}</p>
            <div className="sequence-slots" aria-label="Secuencia elegida">
              {Array.from({ length: target }, (_, i) => (
                <span key={i} className={selected[i] ? "slot filled" : "slot"}>
                  {i + 1}. {selected[i] ?? "—"}
                </span>
              ))}
            </div>
            <div className="row">
              {(puzzle.steps ?? []).map((step) => (
                <button
                  key={step}
                  disabled={busy || puzzle.solved || state.status !== "active" || selected.includes(step)}
                  onClick={() => setChosen({ ...chosen, [puzzle.id]: [...selected, step] })}
                >
                  {step}
                </button>
              ))}
            </div>
            <div className="row">
              <button
                disabled={busy || puzzle.solved || selected.length === 0}
                onClick={() => setChosen({ ...chosen, [puzzle.id]: [] })}
              >
                Reiniciar
              </button>
              <button
                className="primary"
                disabled={busy || puzzle.solved || selected.length !== target || state.status !== "active"}
                onClick={async () => {
                  const result = await call("submit_puzzle_attempt", {
                    sessionId: state.sessionId,
                    puzzleId: puzzle.id,
                    sequence: selected,
                    actionId: actionId(),
                  });
                  if (!result.correct) setChosen({ ...chosen, [puzzle.id]: [] });
                }}
              >
                Ejecutar secuencia
              </button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
