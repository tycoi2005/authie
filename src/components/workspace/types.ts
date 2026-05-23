import type { AgentSnapshot, BeatNode, ChapterDraft, Project, StoryAgent, TimelineBranch, WorldBible } from "@/lib/types";

export type SnapshotPair = {
  agent: StoryAgent;
  snapshot?: AgentSnapshot;
};

export type WorkspacePayload = {
  project: Project;
  world?: WorldBible;
  branch: TimelineBranch;
  branches: TimelineBranch[];
  agents: StoryAgent[];
  beats: BeatNode[];
  allBeats: BeatNode[];
  snapshots: SnapshotPair[];
  snapshotsByBeat: Record<string, SnapshotPair[]>;
  chapters: ChapterDraft[];
};
