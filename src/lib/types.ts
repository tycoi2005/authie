export type AgentVisibility = "visible" | "invisible" | "system";

export type AgentRole =
  | "visible_character"
  | "invisible_force"
  | "worldkeeper"
  | "critic"
  | "writer"
  | "custom";

export type StoryAgent = {
  id: string;
  projectId: string;
  name: string;
  role: AgentRole;
  visibility: AgentVisibility;
  description: string;
  goals: string;
  constraints: string;
  outputSchema: string;
  createdAt: string;
};

export type AgentSnapshot = {
  id: string;
  agentId: string;
  beatId: string;
  publicCard: string;
  privateHistory: string;
  stateJson: string;
  createdAt: string;
};

export type BeatNode = {
  id: string;
  projectId: string;
  branchId: string;
  parentBeatId: string | null;
  stepIndex: number;
  title: string;
  summary: string;
  eventJson: string;
  createdAt: string;
};

export type TimelineBranch = {
  id: string;
  projectId: string;
  name: string;
  parentBranchId: string | null;
  forkedFromBeatId: string | null;
  createdAt: string;
};

export type Project = {
  id: string;
  title: string;
  premise: string;
  language: "en" | "vi";
  genre: string;
  tone: string;
  structure: string;
  createdAt: string;
  updatedAt: string;
};

export type WorldBible = {
  id: string;
  projectId: string;
  rules: string;
  locations: string;
  factions: string;
  timelineNotes: string;
  createdAt: string;
  updatedAt: string;
};

export type ChapterDraft = {
  id: string;
  branchId: string;
  title: string;
  beatIds: string;
  markdown: string;
  createdAt: string;
};
