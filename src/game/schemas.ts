import { z } from "zod";

export const Id = z.string().min(1).max(80).regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/);

export const SuspectSchema = z.object({
  id: Id,
  name: z.string().min(1).max(120),
  role: z.string().max(160).default(""),
  description: z.string().max(1000).default(""),
  alibi: z.string().max(1000).default(""),
  possibleMotives: z.array(z.string().min(1).max(300)).min(1).max(8),
});

export const MethodSchema = z.object({
  id: Id,
  label: z.string().min(1).max(200),
  description: z.string().max(1000).default(""),
});

export const ClueSchema = z.object({
  id: Id,
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(2000),
  suspectIds: z.array(Id).default([]),
  methodIds: z.array(Id).default([]),
  reliability: z.enum(["low", "medium", "high"]).default("medium"),
});

export const ItemSchema = z.object({
  id: Id,
  name: z.string().min(1).max(200),
  description: z.string().max(1000).default(""),
});

export const PuzzleSchema = z.object({
  id: Id,
  type: z.enum(["code_lock", "airlock_sequence"]),
  title: z.string().min(1).max(200),
  prompt: z.string().max(1000).default(""),
  /** code_lock only; never exposed in public state. */
  code: z.string().min(3).max(12).optional(),
  /** airlock_sequence only: the step labels the player can choose from. */
  steps: z.array(z.string().min(1).max(120)).min(3).max(10).optional(),
  /** airlock_sequence only: correct order; never exposed in public state. */
  sequence: z.array(z.string().min(1).max(120)).min(3).max(10).optional(),
  rewardClueId: Id.optional(),
  rewardItemId: Id.optional(),
});

export const TimelineEventSchema = z.object({
  id: Id,
  /** Display time, e.g. "03:12" or "T-17 min". Sorting is by array order. */
  time: z.string().min(1).max(40),
  label: z.string().min(1).max(200),
  description: z.string().max(1000).default(""),
  suspectId: Id.optional(),
  locationId: Id.optional(),
  /** If set, the event is revealed only once that clue is discovered. */
  clueId: Id.optional(),
  reliability: z.enum(["low", "medium", "high"]).default("medium"),
  kind: z.enum(["telemetry", "access", "testimony", "mira", "medical", "comms"]).default("telemetry"),
});

export const HotspotSchema = z.object({
  id: Id,
  label: z.string().min(1).max(200),
  description: z.string().max(1500).default(""),
  clueId: Id.optional(),
  itemId: Id.optional(),
  puzzleId: Id.optional(),
});

export const LocationSchema = z.object({
  id: Id,
  name: z.string().min(1).max(200),
  description: z.string().max(2000).default(""),
  hotspots: z.array(HotspotSchema).max(30).default([]),
});

export const CaseSpecSchema = z.object({
  title: z.string().min(1).max(200),
  premise: z.string().min(1).max(3000),
  objective: z.string().max(1000).default("Descubre quién lo hizo, por qué y cómo."),
  suspects: z.array(SuspectSchema).min(3).max(12),
  methods: z.array(MethodSchema).min(2).max(10),
  locations: z.array(LocationSchema).min(1).max(20),
  clues: z.array(ClueSchema).min(3).max(100),
  items: z.array(ItemSchema).max(50).default([]),
  puzzles: z.array(PuzzleSchema).max(20).default([]),
  timeline: z.array(TimelineEventSchema).max(60).default([]),
});

export type CaseSpec = z.infer<typeof CaseSpecSchema>;

export const ComponentTypeSchema = z.enum([
  "SceneView",
  "SuspectGrid",
  "EvidenceBoard",
  "Inventory",
  "CodeLock",
  "AccusationForm",
  "Notebook",
  "ProgressHud",
  "StationMap",
  "TerminalLog",
  "Timeline",
  "AirlockSequence",
]);

export const SceneSchema = z.object({
  sceneId: Id,
  locationId: Id.optional(),
  title: z.string().min(1).max(200),
  narration: z.string().max(4000).default(""),
  components: z
    .array(
      z.object({
        type: ComponentTypeSchema,
        props: z.record(z.string(), z.unknown()).default({}),
      }),
    )
    .min(1)
    .max(12),
});

export type Scene = z.infer<typeof SceneSchema>;

export const AccusationSchema = z.object({
  suspectId: Id,
  motive: z.string().min(1).max(300),
  methodId: Id,
  clueIds: z.array(Id).min(1).max(20),
});
