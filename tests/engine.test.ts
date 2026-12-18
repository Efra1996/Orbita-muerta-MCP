import { describe, expect, it } from "vitest";
import {
  connectEvidence,
  createSession,
  directorSignals,
  inspectHotspot,
  interrogationBrief,
  migrateSession,
  publicState,
  recordInterrogation,
  submitAccusation,
  submitPuzzle,
  validateCase,
  type Session,
} from "../src/game/engine.js";
import { demoCase } from "../src/game/demo-case.js";
import { heliosCase } from "../src/game/helios-case.js";

describe("hybrid investigation engine", () => {
  it("validates the demo and Helios-9 cases", () => {
    expect(validateCase(demoCase)).toEqual([]);
    expect(validateCase(heliosCase)).toEqual([]);
  });

  it("defaults to the Helios-9 themed case with MIRA as a suspect", () => {
    const state = publicState(createSession({ seed: "helios" }));
    expect(state.title).toContain("Helios-9");
    expect(state.suspects.map((x) => x.id)).toContain("mira");
    expect(state.scene.components.map((c) => c.type)).toContain("StationMap");
    expect(state.scene.components.map((c) => c.type)).toContain("TerminalLog");
    expect(state.scene.components.map((c) => c.type)).toContain("Timeline");
    expect(state.scene.components.map((c) => c.type)).toContain("AirlockSequence");
  });

  it("reveals timeline events only when their clue is discovered", () => {
    const session = createSession({ seed: "timeline" });
    const before = publicState(session);
    expect(before.timeline.map((e) => e.id)).toContain("tl-gap-start");
    expect(before.timeline.map((e) => e.id)).not.toContain("tl-pharmacy");
    expect(before.timelineHidden).toBeGreaterThan(0);
    inspectHotspot(session, { locationId: "medbay", hotspotId: "pharmacy" });
    const after = publicState(session);
    expect(after.timeline.map((e) => e.id)).toContain("tl-pharmacy");
    expect(after.timelineHidden).toBe(before.timelineHidden - 1);
  });

  it("checks the airlock sequence server-side without exposing the order", () => {
    const session = createSession({ seed: "airlock" });
    const state = publicState(session);
    const puzzle = state.puzzles.find((p) => p.id === "puzzle-airlock")!;
    expect(puzzle.steps).toHaveLength(5);
    expect(puzzle).not.toHaveProperty("sequence");
    expect(JSON.stringify(state)).not.toContain('"sequence":');

    const wrong = submitPuzzle(session, {
      puzzleId: "puzzle-airlock",
      sequence: [...(puzzle.steps ?? [])],
    });
    expect(wrong.correct).toBe(false);

    const correctSequence = heliosCase.puzzles.find((p) => p.id === "puzzle-airlock")!.sequence!;
    const right = submitPuzzle(session, { puzzleId: "puzzle-airlock", sequence: correctSequence });
    expect(right.correct).toBe(true);
    expect(right.state.clues.map((c) => c.id)).toContain("clue-airlock-log");
    expect(right.state.timeline.map((e) => e.id)).toContain("tl-airlock");
  });

  it("never exposes the secret in public state", () => {
    const session = createSession({ seed: "test-seed" });
    const state = publicState(session);
    expect(state.solution).toBeUndefined();
    expect(JSON.stringify(state)).not.toContain("supportingClueIds");
    for (const clue of state.clues) {
      expect(clue).not.toHaveProperty("suspectIds");
      expect(clue).not.toHaveProperty("methodIds");
    }
  });

  it("is deterministic for the same seed", () => {
    const a = createSession({ seed: "same" });
    const b = createSession({ seed: "same" });
    expect(a.secret).toEqual(b.secret);
  });

  it("discovers clues/items and solves the code lock", () => {
    const session = createSession({ seed: "play", caseSpec: demoCase });
    const inspected = inspectHotspot(session, { locationId: "room-1", hotspotId: "desk" });
    expect(inspected.state.clues.map((c) => c.id)).toContain("clue-register");
    expect(inspected.state.inventory.map((i) => i.id)).toContain("item-glove");

    const wrong = submitPuzzle(session, { puzzleId: "puzzle-code", code: "0000" });
    expect(wrong.correct).toBe(false);
    const right = submitPuzzle(session, { puzzleId: "puzzle-code", code: "2468" });
    expect(right.correct).toBe(true);
    expect(right.state.clues.map((c) => c.id)).toContain("clue-ledger");
  });

  it("connects only discovered evidence", () => {
    const session = createSession({ seed: "board", caseSpec: demoCase });
    expect(() =>
      connectEvidence(session, { fromClueId: "clue-door", toClueId: "clue-camera" }),
    ).toThrow(/descubiertas/);
    inspectHotspot(session, { locationId: "room-1", hotspotId: "door" });
    inspectHotspot(session, { locationId: "room-2", hotspotId: "camera" });
    const state = connectEvidence(session, { fromClueId: "clue-door", toClueId: "clue-camera" });
    expect(state.connections).toHaveLength(1);
  });

  it("accepts a correct accusation backed by discovered supporting clues", () => {
    const session = createSession({ seed: "win", caseSpec: demoCase });
    // Discover everything reachable in the demo.
    for (const location of demoCase.locations) {
      for (const hotspot of location.hotspots) {
        inspectHotspot(session, { locationId: location.id, hotspotId: hotspot.id });
      }
    }
    submitPuzzle(session, { puzzleId: "puzzle-code", code: "2468" });
    const result = submitAccusation(session, {
      suspectId: session.secret.suspectId,
      motive: session.secret.motive,
      methodId: session.secret.methodId,
      clueIds: session.secret.supportingClueIds,
    });
    expect(result.correct).toBe(true);
    expect(result.state.status).toBe("solved");
    expect(result.state.solution?.suspectId).toBe(session.secret.suspectId);
  });

  it("fails after three wrong accusations without revealing which field failed", () => {
    const session = createSession({ seed: "lose", caseSpec: demoCase });
    const wrongSuspect = demoCase.suspects.find((s) => s.id !== session.secret.suspectId)!;
    let last;
    for (let i = 0; i < 3; i++) {
      last = submitAccusation(session, {
        suspectId: wrongSuspect.id,
        motive: wrongSuspect.possibleMotives[0],
        methodId: session.secret.methodId,
        clueIds: session.secret.supportingClueIds,
      });
    }
    expect(last?.correct).toBe(false);
    expect(last?.state.status).toBe("failed");
    expect(last?.message).not.toMatch(/sospechoso|móvil|método/i);
  });

  it("rejects an unsolvable hybrid case", () => {
    const broken = structuredClone(demoCase);
    for (const clue of broken.clues) {
      clue.suspectIds = [];
      clue.methodIds = [];
    }
    expect(validateCase(broken).join(" ")).toMatch(/no soluble/);
    expect(() => createSession({ caseSpec: broken })).toThrow(/inválido/);
  });

  it("records interrogation threads and feeds previous claims into the brief", () => {
    const session = createSession({ seed: "interrogation" });
    inspectHotspot(session, { locationId: "engineering", hotspotId: "panel" });
    const result = recordInterrogation(session, {
      suspectId: "systems",
      question: "¿Dónde estabas a las 03:11?",
      answer: "En ingeniería, revisando el panel. No toqué nada.",
      claims: ["Estaba en ingeniería a las 03:11", "No tocó el panel"],
      shownClueIds: ["clue-panel"],
      actionId: "int-1",
    });
    expect(result.recorded).toBe(true);
    const state = publicState(session);
    expect(state.interrogations).toHaveLength(1);
    expect(state.interrogations[0].question).toContain("03:11");
    expect(state.suspects.find((x) => x.id === "systems")?.interrogationCount).toBe(1);

    // Idempotent: same actionId does not duplicate the thread entry.
    const again = recordInterrogation(session, {
      suspectId: "systems",
      question: "¿Dónde estabas a las 03:11?",
      answer: "En ingeniería, revisando el panel. No toqué nada.",
      claims: ["Estaba en ingeniería a las 03:11"],
      actionId: "int-1",
    });
    expect(again.recorded).toBe(false);
    expect(publicState(session).interrogations).toHaveLength(1);

    const brief = interrogationBrief(session, "systems", "el panel");
    expect(brief.previousClaims).toContain("No tocó el panel");
    expect(brief.shownClueIds).toEqual(["clue-panel"]);
    expect(brief.instructions.join(" ")).toMatch(/contradice una afirmación anterior/);
    expect(brief.instructions.join(" ")).toMatch(/record_interrogation/);
    // No secret material in brief, thread or public state.
    const serialized = JSON.stringify({ brief, state: publicState(session) });
    expect(serialized).not.toContain("supportingClueIds");
    expect(serialized).not.toContain("suspectIds");
    expect(publicState(session).solution).toBeUndefined();
  });

  it("validates record_interrogation input", () => {
    const session = createSession({ seed: "interrogation-validation" });
    expect(() => recordInterrogation(session, { suspectId: "ghost" })).toThrow(/inexistente/);
    expect(() =>
      recordInterrogation(session, { suspectId: "mira", shownClueIds: ["clue-ghost"] }),
    ).toThrow(/inexistente/);
    expect(() =>
      recordInterrogation(session, { suspectId: "mira", shownClueIds: ["clue-panel"] }),
    ).toThrow(/no descubierta/);
    const capped = recordInterrogation(session, {
      suspectId: "mira",
      claims: ["1", "2", "3", "4", "5", "6"],
    });
    expect(capped.record?.claims).toHaveLength(5);
  });

  it("director signals come only from public state, with cooldown", () => {
    const session = createSession({ seed: "director" });
    expect(directorSignals(session).signals).toEqual([]);
    // Three clues, zero interrogations -> nudge to interrogate.
    inspectHotspot(session, { locationId: "bridge", hotspotId: "orders" });
    inspectHotspot(session, { locationId: "bridge", hotspotId: "trajectory" });
    inspectHotspot(session, { locationId: "engineering", hotspotId: "panel" });
    const kinds = directorSignals(session).signals.map((x) => x.kind);
    expect(kinds).toContain("no_interrogations_yet");
    expect(publicState(session).director.suggestedBeat).toBeTruthy();
    // Cooldown: the next action suppresses repeats.
    inspectHotspot(session, { locationId: "engineering", hotspotId: "tool-locker" });
    expect(directorSignals(session).signals).toEqual([]);
    // Recording an interrogation clears the underlying condition for good.
    recordInterrogation(session, { suspectId: "mira", question: "¿Qué perdiste?", answer: "17 minutos.", claims: ["Perdió 17 minutos"] });
    for (let i = 0; i < 5; i++) {
      inspectHotspot(session, { locationId: "bridge", hotspotId: "orders", actionId: `cool-${i}` });
    }
    expect(directorSignals(session).signals.map((x) => x.kind)).not.toContain("no_interrogations_yet");
    // Signals never carry secret fields.
    const serialized = JSON.stringify(directorSignals(session));
    expect(serialized).not.toContain("supportingClueIds");
    expect(serialized).not.toContain(session.secret.motive);
  });

  it("theory_built and accusation threshold signals fire from public progress", () => {
    const session = createSession({ seed: "director-2" });
    const spots: Array<[string, string]> = [
      ["bridge", "orders"], ["bridge", "trajectory"], ["engineering", "panel"],
      ["engineering", "tool-locker"], ["medbay", "autopsy"], ["medbay", "pharmacy"],
    ];
    for (const [locationId, hotspotId] of spots) inspectHotspot(session, { locationId, hotspotId });
    recordInterrogation(session, { suspectId: "mira", claims: ["Perdió 17 minutos"] });
    const clueIds = publicState(session).clues.map((c) => c.id);
    connectEvidence(session, { fromClueId: clueIds[0], toClueId: clueIds[1] });
    connectEvidence(session, { fromClueId: clueIds[1], toClueId: clueIds[2] });
    // Signals surface on whichever action the cooldown expires; collect them
    // across the burn actions and the third connection.
    const seen = new Set<string>();
    for (let i = 0; i < 6; i++) {
      inspectHotspot(session, { locationId: "bridge", hotspotId: "orders", actionId: `burn-${i}` });
      directorSignals(session).signals.forEach((x) => seen.add(x.kind));
    }
    connectEvidence(session, { fromClueId: clueIds[2], toClueId: clueIds[3] });
    directorSignals(session).signals.forEach((x) => seen.add(x.kind));
    for (let i = 0; i < 6; i++) {
      inspectHotspot(session, { locationId: "bridge", hotspotId: "orders", actionId: `burn2-${i}` });
      directorSignals(session).signals.forEach((x) => seen.add(x.kind));
    }
    const kinds = [...seen];
    expect(kinds).toContain("theory_built");
    expect(kinds).toContain("accusation_threshold_reached");
  });

  it("re-inspecting a hotspot still returns a MIRA micro-beat, never an empty click", () => {
    const session = createSession({ seed: "micro" });
    const first = inspectHotspot(session, { locationId: "engineering", hotspotId: "panel" });
    expect(first.message).toContain("Nueva pista");
    const second = inspectHotspot(session, { locationId: "engineering", hotspotId: "panel" });
    expect(second.message).toMatch(/MIRA|sensor/);
    expect(second.state.score).toBe(first.state.score);
    const puzzleSpot = inspectHotspot(session, { locationId: "airlock", hotspotId: "airlock-controls" });
    expect(puzzleSpot.message).toContain("Puzle disponible");
  });

  it("migrates pre-Fase-1 sessions without the new fields", () => {
    const session = createSession({ seed: "legacy" });
    const legacy = structuredClone(session) as Partial<Session>;
    delete legacy.interrogations;
    delete legacy.actionCount;
    delete legacy.lastDirectorActionCount;
    const migrated = migrateSession(legacy as Session);
    expect(migrated.interrogations).toEqual([]);
    expect(typeof migrated.actionCount).toBe("number");
    const state = publicState(migrated);
    expect(state.interrogations).toEqual([]);
    expect(state.director.signals).toEqual([]);
    expect(state.suspects[0].interrogationCount).toBe(0);
    // And it keeps playing.
    const result = recordInterrogation(migrated, { suspectId: "mira", claims: ["Sigue viva"] });
    expect(result.recorded).toBe(true);
  });
});
