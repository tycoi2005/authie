import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  premise: text("premise").notNull(),
  language: text("language").notNull().default("en"),
  genre: text("genre").notNull(),
  tone: text("tone").notNull(),
  structure: text("structure").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const worldBibles = sqliteTable("world_bibles", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull(),
  rules: text("rules").notNull(),
  locations: text("locations").notNull(),
  factions: text("factions").notNull(),
  timelineNotes: text("timeline_notes").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const storyAgents = sqliteTable("story_agents", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  visibility: text("visibility").notNull(),
  description: text("description").notNull(),
  goals: text("goals").notNull(),
  constraints: text("constraints").notNull(),
  outputSchema: text("output_schema").notNull(),
  createdAt: text("created_at").notNull(),
});

export const agentTemplates = sqliteTable("agent_templates", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  visibility: text("visibility").notNull(),
  description: text("description").notNull(),
  createdAt: text("created_at").notNull(),
});

export const timelineBranches = sqliteTable("timeline_branches", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull(),
  name: text("name").notNull(),
  parentBranchId: text("parent_branch_id"),
  forkedFromBeatId: text("forked_from_beat_id"),
  createdAt: text("created_at").notNull(),
});

export const beatNodes = sqliteTable("beat_nodes", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull(),
  branchId: text("branch_id").notNull(),
  parentBeatId: text("parent_beat_id"),
  stepIndex: integer("step_index").notNull(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  eventJson: text("event_json").notNull(),
  createdAt: text("created_at").notNull(),
});

export const simulationRuns = sqliteTable("simulation_runs", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull(),
  branchId: text("branch_id").notNull(),
  parentBeatId: text("parent_beat_id"),
  instruction: text("instruction").notNull(),
  provider: text("provider").notNull(),
  model: text("model").notNull(),
  outputJson: text("output_json").notNull(),
  createdAt: text("created_at").notNull(),
});

export const agentSnapshots = sqliteTable("agent_snapshots", {
  id: text("id").primaryKey(),
  agentId: text("agent_id").notNull(),
  beatId: text("beat_id").notNull(),
  publicCard: text("public_card").notNull(),
  privateHistory: text("private_history").notNull(),
  stateJson: text("state_json").notNull(),
  createdAt: text("created_at").notNull(),
});

export const beatAgentStates = sqliteTable("beat_agent_states", {
  id: text("id").primaryKey(),
  beatId: text("beat_id").notNull(),
  agentId: text("agent_id").notNull(),
  snapshotId: text("snapshot_id").notNull(),
  createdAt: text("created_at").notNull(),
});

export const chapterDrafts = sqliteTable("chapter_drafts", {
  id: text("id").primaryKey(),
  branchId: text("branch_id").notNull(),
  title: text("title").notNull(),
  beatIds: text("beat_ids").notNull(),
  markdown: text("markdown").notNull(),
  createdAt: text("created_at").notNull(),
});
