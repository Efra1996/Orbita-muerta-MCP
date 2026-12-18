import type { Session } from "./engine.js";

export interface ValidationMetrics {
  generatedAt: string;
  started: number;
  solved: number;
  failed: number;
  finished: number;
  active: number;
  /** Active sessions with no update for at least 24 hours: likely abandoned. */
  staleActive: number;
  completionRate: number;
  solvedRate: number;
  medianFinishedMinutes: number | null;
  averageClueProgress: number;
  averageHintsUsed: number;
  averageAccusationAttempts: number;
  startsByDay: Record<string, number>;
  thresholds: {
    targetStarts: 500;
    targetCompletionRate: 0.4;
    startsMet: boolean;
    completionMet: boolean;
  };
  /** Demand signals the server cannot observe yet (needs a feedback/waitlist channel). */
  unmeasured: string[];
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/**
 * Privacy-light validation metrics derived only from stored sessions.
 * No player names, notes, secrets or clue contents are included.
 */
export function aggregateMetrics(sessions: Session[], now = new Date()): ValidationMetrics {
  const started = sessions.length;
  const solved = sessions.filter((s) => s.status === "solved").length;
  const failed = sessions.filter((s) => s.status === "failed").length;
  const finished = solved + failed;
  const activeSessions = sessions.filter((s) => s.status === "active");
  const staleBefore = now.getTime() - 24 * 60 * 60 * 1000;
  const staleActive = activeSessions.filter(
    (s) => Date.parse(s.updatedAt) < staleBefore,
  ).length;

  const finishedMinutes = sessions
    .filter((s) => s.status !== "active")
    .map((s) => (Date.parse(s.updatedAt) - Date.parse(s.createdAt)) / 60000)
    .filter((minutes) => Number.isFinite(minutes) && minutes >= 0);

  const startsByDay: Record<string, number> = {};
  for (const session of sessions) {
    const day = session.createdAt.slice(0, 10);
    startsByDay[day] = (startsByDay[day] ?? 0) + 1;
  }

  const completionRate = started ? finished / started : 0;
  return {
    generatedAt: now.toISOString(),
    started,
    solved,
    failed,
    finished,
    active: activeSessions.length,
    staleActive,
    completionRate: round(completionRate),
    solvedRate: round(started ? solved / started : 0),
    medianFinishedMinutes:
      median(finishedMinutes) === null ? null : round(median(finishedMinutes)!, 1),
    averageClueProgress: round(
      started
        ? sessions.reduce(
            (sum, s) =>
              sum +
              (s.caseSpec.clues.length
                ? s.discoveredClueIds.length / s.caseSpec.clues.length
                : 0),
            0,
          ) / started
        : 0,
    ),
    averageHintsUsed: round(
      started ? sessions.reduce((sum, s) => sum + s.hintsUsed, 0) / started : 0,
      2,
    ),
    averageAccusationAttempts: round(
      started
        ? sessions.reduce((sum, s) => sum + s.accusationAttempts, 0) / started
        : 0,
      2,
    ),
    startsByDay,
    thresholds: {
      targetStarts: 500,
      targetCompletionRate: 0.4,
      startsMet: started >= 500,
      completionMet: started > 0 && completionRate >= 0.4,
    },
    unmeasured: [
      "share of players asking for another case / joining a waitlist",
      "companies asking for team-building sessions",
      "acquisition channel for each start",
    ],
  };
}
