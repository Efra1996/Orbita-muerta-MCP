import { describe, expect, it } from "vitest";
import { createSession } from "../src/game/engine.js";
import { aggregateMetrics } from "../src/game/metrics.js";

describe("validation metrics", () => {
  it("aggregates starts, completion and stale sessions without leaking content", () => {
    const solved = createSession({ seed: "a", playerName: "Ada" });
    solved.status = "solved";
    solved.createdAt = "2026-12-01T10:00:00.000Z";
    solved.updatedAt = "2026-12-01T10:40:00.000Z";
    solved.discoveredClueIds = solved.caseSpec.clues.map((c) => c.id);

    const stale = createSession({ seed: "b" });
    stale.createdAt = "2026-12-01T11:00:00.000Z";
    stale.updatedAt = "2026-12-01T11:05:00.000Z";

    const metrics = aggregateMetrics([solved, stale], new Date("2026-12-03T00:00:00.000Z"));
    expect(metrics.started).toBe(2);
    expect(metrics.finished).toBe(1);
    expect(metrics.completionRate).toBe(0.5);
    expect(metrics.staleActive).toBe(1);
    expect(metrics.medianFinishedMinutes).toBe(40);
    expect(metrics.startsByDay).toEqual({ "2026-12-01": 2 });
    expect(JSON.stringify(metrics)).not.toContain("Ada");
    expect(JSON.stringify(metrics)).not.toContain("secret");
  });

  it("reports zeros for no sessions", () => {
    const metrics = aggregateMetrics([]);
    expect(metrics.started).toBe(0);
    expect(metrics.completionRate).toBe(0);
    expect(metrics.medianFinishedMinutes).toBeNull();
  });
});
