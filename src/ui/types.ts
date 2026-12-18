export interface Hotspot {
  id: string;
  label: string;
  description: string;
  inspected: boolean;
  hasPuzzle: boolean;
  puzzleId?: string;
}
export interface GameLocation {
  id: string;
  name: string;
  description: string;
  hotspots: Hotspot[];
}
export interface Suspect {
  id: string;
  name: string;
  role: string;
  description: string;
  alibi: string;
  possibleMotives: string[];
  interrogationCount?: number;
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
  kind: string;
  intensity: 1 | 2 | 3;
  instruction: string;
}
export interface Clue {
  id: string;
  title: string;
  description: string;
  reliability: "low" | "medium" | "high";
}
export interface Puzzle {
  id: string;
  type: "code_lock" | "airlock_sequence";
  title: string;
  prompt: string;
  steps?: string[];
  sequenceLength?: number;
  solved: boolean;
}
export interface TimelineEvent {
  id: string;
  time: string;
  label: string;
  description: string;
  suspectId?: string;
  suspectName?: string;
  locationId?: string;
  locationName?: string;
  clueId?: string;
  reliability: "low" | "medium" | "high";
  kind: "telemetry" | "access" | "testimony" | "mira" | "medical" | "comms";
}
export interface PublicState {
  sessionId: string;
  version: number;
  status: "active" | "solved" | "failed";
  title: string;
  premise: string;
  objective: string;
  currentLocationId: string;
  locations: GameLocation[];
  suspects: Suspect[];
  methods: Array<{ id: string; label: string; description: string }>;
  clues: Clue[];
  inventory: Array<{ id: string; name: string; description: string }>;
  puzzles: Puzzle[];
  timeline: TimelineEvent[];
  timelineHidden: number;
  connections: Array<{ fromClueId: string; toClueId: string; note?: string }>;
  notes: string[];
  hintsUsed: number;
  accusationAttempts: number;
  score: number;
  progress: { cluesFound: number; cluesTotal: number; puzzlesSolved: number; puzzlesTotal: number };
  scene: {
    sceneId: string;
    locationId?: string;
    title: string;
    narration: string;
    components: Array<{ type: string; props: Record<string, unknown> }>;
  };
  events: Array<{ at: string; type: string; detail: string }>;
  interrogations?: InterrogationRecord[];
  director?: { signals: DirectorSignal[]; suggestedBeat?: string };
  solution?: { suspectId: string; motive: string; methodId: string; supportingClueIds: string[] };
}

export type ToolCaller = (name: string, args: Record<string, unknown>) => Promise<{
  message?: string;
  state?: PublicState;
  correct?: boolean;
}>;
