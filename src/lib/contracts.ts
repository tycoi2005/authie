import { z } from "zod";

export const projectInputSchema = z.object({
  title: z.string().min(1).default("Untitled Story"),
  premise: z.string().min(1),
  language: z.enum(["en", "vi"]).default("en"),
  genre: z.string().min(1).default("Speculative fiction"),
  tone: z.string().min(1).default("Lyrical, tense, intimate"),
  structure: z.string().min(1).default("Three-act novel"),
  world: z
    .object({
      rules: z.string().default(""),
      locations: z.string().default(""),
      factions: z.string().default(""),
      timelineNotes: z.string().default(""),
    })
    .default({ rules: "", locations: "", factions: "", timelineNotes: "" }),
});

export const agentInputSchema = z.object({
  name: z.string().min(1),
  role: z
    .enum([
      "visible_character",
      "invisible_force",
      "worldkeeper",
      "critic",
      "writer",
      "custom",
    ])
    .default("custom"),
  visibility: z.enum(["visible", "invisible", "system"]).default("visible"),
  description: z.string().default(""),
  goals: z.string().default(""),
  constraints: z.string().default(""),
  outputSchema: z.string().default("{}"),
});

export const simulateRequestSchema = z.object({
  branchId: z.string().min(1),
  parentBeatId: z.string().min(1).nullable().optional(),
  instruction: z.string().min(1),
  stepCount: z.number().int().min(1).max(8).default(3),
  focusAgentIds: z.array(z.string()).default([]),
});

export const forkRequestSchema = z.object({
  name: z.string().min(1),
  instruction: z.string().optional(),
});

export const chapterRequestSchema = z.object({
  branchId: z.string().min(1),
  beatIds: z.array(z.string()).min(1),
  styleInstruction: z.string().optional(),
  chapterTitle: z.string().optional(),
});

export const simulationEventSchema = z.object({
  title: z.string(),
  summary: z.string(),
  visibleConsequences: z.array(z.string()).default([]),
  hiddenPressures: z.array(z.string()).default([]),
  agentUpdates: z
    .array(
      z.object({
        agentId: z.string(),
        publicCardDelta: z.string().default(""),
        privateHistoryDelta: z.string().default(""),
        statePatch: z.record(z.unknown()).default({}),
      }),
    )
    .default([]),
  writerNotes: z.string().default(""),
});

export const simulationOutputSchema = z.object({
  events: z.array(simulationEventSchema).min(1),
  continuityWarnings: z.array(z.string()).default([]),
});

export const chapterOutputSchema = z.object({
  title: z.string(),
  synopsis: z.string(),
  markdown: z.string(),
});

export type ProjectInput = z.infer<typeof projectInputSchema>;
export type AgentInput = z.infer<typeof agentInputSchema>;
export type SimulationOutput = z.infer<typeof simulationOutputSchema>;
export type ChapterOutput = z.infer<typeof chapterOutputSchema>;
