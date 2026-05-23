import crypto from "node:crypto";
import { rawDb } from "@/db/client";
import type {
  AgentSnapshot,
  BeatNode,
  ChapterDraft,
  Project,
  StoryAgent,
  TimelineBranch,
  WorldBible,
} from "@/lib/types";
import type { AgentInput, ProjectInput, SimulationOutput } from "@/lib/contracts";

const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();

function one<T>(sql: string, ...params: unknown[]) {
  return rawDb().prepare(sql).get(...params) as T | undefined;
}

function all<T>(sql: string, ...params: unknown[]) {
  return rawDb().prepare(sql).all(...params) as T[];
}

const defaultOutputSchema = JSON.stringify({
  publicCardDelta: "string",
  privateHistoryDelta: "string",
  statePatch: "object",
});

function defaultAgents(projectId: string, language: "en" | "vi"): AgentInput[] {
  const agents =
    language === "vi"
      ? [
          {
            name: "Người giữ thế giới",
            role: "worldkeeper",
            visibility: "system",
            description: "Giữ tính liên tục, luật thế giới, và hệ quả nhân quả.",
            goals: "Giữ mô phỏng mạch lạc và phát hiện mâu thuẫn.",
            constraints: "Không viết văn xuôi cuối cùng. Chỉ đưa hướng dẫn trạng thái thế giới có cấu trúc.",
            outputSchema: defaultOutputSchema,
          },
          {
            name: "Người viết",
            role: "writer",
            visibility: "system",
            description: "Thu thập sự kiện mô phỏng và biến các nhịp được chọn thành chương tiểu thuyết.",
            goals: "Viết các chương Markdown sống động và nhất quán cảm xúc.",
            constraints: "Tôn trọng sự kiện nhánh và trạng thái nhân vật đã chọn.",
            outputSchema: defaultOutputSchema,
          },
          {
            name: "Nhà phê bình liên tục",
            role: "critic",
            visibility: "system",
            description: "Thử thách nhân quả yếu, xung đột phẳng, và thay đổi chưa giải thích.",
            goals: "Làm các dòng thời gian thay thế đủ khác biệt để so sánh.",
            constraints: "Phê bình và cảnh báo rủi ro mà không phá tiền đề của người viết.",
            outputSchema: defaultOutputSchema,
          },
          {
            name: "Định mệnh",
            role: "invisible_force",
            visibility: "invisible",
            description: "Một áp lực vô hình bẻ cong trùng hợp, giấc mơ, điềm báo, và thời điểm.",
            goals: "Tạo cảm giác tất yếu mà không xuất hiện như nhân vật trên trang.",
            constraints: "Ảnh hưởng gián tiếp qua biểu tượng, trì hoãn, đảo chiều, và cám dỗ.",
            outputSchema: defaultOutputSchema,
          },
          {
            name: "Nhân vật chính",
            role: "visible_character",
            visibility: "visible",
            description: "Nhân vật hữu hình ban đầu, người neo các lựa chọn của mô phỏng đầu tiên.",
            goals: "Muốn một điều cấp bách, che giấu điều mềm yếu, và thay đổi qua hệ quả.",
            constraints: "Hành động từ lịch sử cá nhân đáng tin thay vì tiện cho cốt truyện.",
            outputSchema: defaultOutputSchema,
          },
        ]
      : [
          {
            name: "Worldkeeper",
            role: "worldkeeper",
            visibility: "system",
            description: "Maintains continuity, world rules, and causal consequences.",
            goals: "Keep the simulation coherent and notice contradictions.",
            constraints: "Never write final prose. Produce structured world-state guidance.",
            outputSchema: defaultOutputSchema,
          },
          {
            name: "The Writer",
            role: "writer",
            visibility: "system",
            description: "Collects simulated events and turns selected beats into novel chapters.",
            goals: "Write vivid, emotionally coherent Markdown chapters.",
            constraints: "Respect selected branch events and character state.",
            outputSchema: defaultOutputSchema,
          },
          {
            name: "Continuity Critic",
            role: "critic",
            visibility: "system",
            description: "Challenges weak causality, flat conflict, and unexplained changes.",
            goals: "Make alternate timelines meaningfully comparable.",
            constraints: "Critique and flag risks without derailing the writer's chosen premise.",
            outputSchema: defaultOutputSchema,
          },
          {
            name: "Destiny",
            role: "invisible_force",
            visibility: "invisible",
            description: "An invisible pressure that bends coincidences, dreams, omens, and timing.",
            goals: "Create felt inevitability without appearing as an on-page character.",
            constraints: "Influence events indirectly through symbols, delays, reversals, and temptation.",
            outputSchema: defaultOutputSchema,
          },
          {
            name: "Protagonist",
            role: "visible_character",
            visibility: "visible",
            description: "The initial visible character whose choices anchor the first simulation.",
            goals: "Want something urgently, hide something tender, and change through consequence.",
            constraints: "Act from a believable personal history rather than plot convenience.",
            outputSchema: defaultOutputSchema,
          },
        ];
  return agents.map((agent) => ({ ...agent, projectId })) as AgentInput[];
}

export function listProjects() {
  return all<Project>(
    "SELECT id, title, premise, language, genre, tone, structure, created_at AS createdAt, updated_at AS updatedAt FROM projects ORDER BY updated_at DESC",
  );
}

export function createProject(input: ProjectInput) {
  const conn = rawDb();
  const timestamp = now();
  const projectId = id();
  const worldId = id();
  const branchId = id();
  const rootBeatId = id();
  const tx = conn.transaction(() => {
    conn
      .prepare(
        "INSERT INTO projects (id, title, premise, language, genre, tone, structure, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .run(projectId, input.title, input.premise, input.language, input.genre, input.tone, input.structure, timestamp, timestamp);

    conn
      .prepare(
        "INSERT INTO world_bibles (id, project_id, rules, locations, factions, timeline_notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .run(
        worldId,
        projectId,
        input.world.rules,
        input.world.locations,
        input.world.factions,
        input.world.timelineNotes,
        timestamp,
        timestamp,
      );

    conn
      .prepare(
        "INSERT INTO timeline_branches (id, project_id, name, parent_branch_id, forked_from_beat_id, created_at) VALUES (?, ?, ?, NULL, NULL, ?)",
      )
      .run(branchId, projectId, input.language === "vi" ? "Dòng chính" : "Main timeline", timestamp);

    conn
      .prepare(
        "INSERT INTO beat_nodes (id, project_id, branch_id, parent_beat_id, step_index, title, summary, event_json, created_at) VALUES (?, ?, ?, NULL, 0, ?, ?, ?, ?)",
      )
      .run(
        rootBeatId,
        projectId,
        branchId,
        input.language === "vi" ? "Khởi nguyên" : "Origin",
        input.premise,
        JSON.stringify({ kind: "origin", premise: input.premise }),
        timestamp,
      );

    for (const agent of defaultAgents(projectId, input.language)) {
      const agentId = id();
      conn
        .prepare(
          "INSERT INTO story_agents (id, project_id, name, role, visibility, description, goals, constraints, output_schema, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .run(
          agentId,
          projectId,
          agent.name,
          agent.role,
          agent.visibility,
          agent.description,
          agent.goals,
          agent.constraints,
          agent.outputSchema,
          timestamp,
        );
      const snapshotId = id();
      conn
        .prepare(
          "INSERT INTO agent_snapshots (id, agent_id, beat_id, public_card, private_history, state_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        )
        .run(
          snapshotId,
          agentId,
          rootBeatId,
          `${agent.name}: ${agent.description}`,
          input.language === "vi" ? `Mục tiêu ban đầu: ${agent.goals}` : `Initial goals: ${agent.goals}`,
          JSON.stringify({ goals: agent.goals, constraints: agent.constraints }),
          timestamp,
        );
      conn
        .prepare(
          "INSERT INTO beat_agent_states (id, beat_id, agent_id, snapshot_id, created_at) VALUES (?, ?, ?, ?, ?)",
        )
        .run(id(), rootBeatId, agentId, snapshotId, timestamp);
    }
  });
  tx();
  return getProjectWorkspace(projectId);
}

export function getProject(projectId: string) {
  return one<Project>(
    "SELECT id, title, premise, language, genre, tone, structure, created_at AS createdAt, updated_at AS updatedAt FROM projects WHERE id = ?",
    projectId,
  );
}

export function getWorldBible(projectId: string) {
  return one<WorldBible>(
    "SELECT id, project_id AS projectId, rules, locations, factions, timeline_notes AS timelineNotes, created_at AS createdAt, updated_at AS updatedAt FROM world_bibles WHERE project_id = ?",
    projectId,
  );
}

export function listAgents(projectId: string) {
  return all<StoryAgent>(
    "SELECT id, project_id AS projectId, name, role, visibility, description, goals, constraints, output_schema AS outputSchema, created_at AS createdAt FROM story_agents WHERE project_id = ? ORDER BY created_at ASC",
    projectId,
  );
}

export function createAgent(projectId: string, input: AgentInput) {
  const project = getProject(projectId);
  if (!project) throw new Error("Project not found");
  const branch = getActiveBranch(projectId);
  if (!branch) throw new Error("Project has no timeline branch");
  const latestBeat = getLatestBeatForBranch(branch.id);
  if (!latestBeat) throw new Error("Project has no root beat");
  const timestamp = now();
  const agentId = id();
  const snapshotId = id();
  const conn = rawDb();
  const tx = conn.transaction(() => {
    conn
      .prepare(
        "INSERT INTO story_agents (id, project_id, name, role, visibility, description, goals, constraints, output_schema, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .run(
        agentId,
        projectId,
        input.name,
        input.role,
        input.visibility,
        input.description,
        input.goals,
        input.constraints,
        input.outputSchema,
        timestamp,
      );
    conn
      .prepare(
        "INSERT INTO agent_snapshots (id, agent_id, beat_id, public_card, private_history, state_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      )
      .run(
        snapshotId,
        agentId,
        latestBeat.id,
        `${input.name}: ${input.description}`,
        `Initial goals: ${input.goals}`,
        JSON.stringify({ custom: true, constraints: input.constraints }),
        timestamp,
      );
    conn
      .prepare(
        "INSERT INTO beat_agent_states (id, beat_id, agent_id, snapshot_id, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run(id(), latestBeat.id, agentId, snapshotId, timestamp);
  });
  tx();
  return listAgents(projectId);
}

export function listBranches(projectId: string) {
  return all<TimelineBranch>(
    "SELECT id, project_id AS projectId, name, parent_branch_id AS parentBranchId, forked_from_beat_id AS forkedFromBeatId, created_at AS createdAt FROM timeline_branches WHERE project_id = ? ORDER BY created_at ASC",
    projectId,
  );
}

export function getBranch(branchId: string) {
  return one<TimelineBranch>(
    "SELECT id, project_id AS projectId, name, parent_branch_id AS parentBranchId, forked_from_beat_id AS forkedFromBeatId, created_at AS createdAt FROM timeline_branches WHERE id = ?",
    branchId,
  );
}

export function getActiveBranch(projectId: string) {
  return one<TimelineBranch>(
    "SELECT id, project_id AS projectId, name, parent_branch_id AS parentBranchId, forked_from_beat_id AS forkedFromBeatId, created_at AS createdAt FROM timeline_branches WHERE project_id = ? ORDER BY created_at ASC LIMIT 1",
    projectId,
  );
}

export function getBeat(beatId: string) {
  return one<BeatNode>(
    "SELECT id, project_id AS projectId, branch_id AS branchId, parent_beat_id AS parentBeatId, step_index AS stepIndex, title, summary, event_json AS eventJson, created_at AS createdAt FROM beat_nodes WHERE id = ?",
    beatId,
  );
}

export function listProjectBeats(projectId: string) {
  return all<BeatNode>(
    "SELECT id, project_id AS projectId, branch_id AS branchId, parent_beat_id AS parentBeatId, step_index AS stepIndex, title, summary, event_json AS eventJson, created_at AS createdAt FROM beat_nodes WHERE project_id = ? ORDER BY created_at ASC",
    projectId,
  );
}

export function getLatestBeatForBranch(branchId: string) {
  const branch = getBranch(branchId);
  if (!branch) return undefined;
  const own = one<BeatNode>(
    "SELECT id, project_id AS projectId, branch_id AS branchId, parent_beat_id AS parentBeatId, step_index AS stepIndex, title, summary, event_json AS eventJson, created_at AS createdAt FROM beat_nodes WHERE branch_id = ? ORDER BY step_index DESC, created_at DESC LIMIT 1",
    branchId,
  );
  if (own) return own;
  return branch.forkedFromBeatId ? getBeat(branch.forkedFromBeatId) : undefined;
}

export function getBeatChain(beatId: string | null | undefined) {
  const chain: BeatNode[] = [];
  const seen = new Set<string>();
  let current = beatId ? getBeat(beatId) : undefined;
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    chain.push(current);
    current = current.parentBeatId ? getBeat(current.parentBeatId) : undefined;
  }
  return chain.reverse();
}

export function getBranchTimeline(branchId: string) {
  const latest = getLatestBeatForBranch(branchId);
  return getBeatChain(latest?.id);
}

export function forkBeat(beatId: string, name: string) {
  const beat = getBeat(beatId);
  if (!beat) throw new Error("Beat not found");
  const timestamp = now();
  const branchId = id();
  rawDb()
    .prepare(
      "INSERT INTO timeline_branches (id, project_id, name, parent_branch_id, forked_from_beat_id, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .run(branchId, beat.projectId, name, beat.branchId, beat.id, timestamp);
  return getBranch(branchId);
}

export function getLatestSnapshotsForBeat(projectId: string, beatId: string) {
  const agents = listAgents(projectId);
  const chain = getBeatChain(beatId);
  const snapshots = new Map<string, AgentSnapshot>();
  const stmt = rawDb().prepare(
    `SELECT s.id, s.agent_id AS agentId, s.beat_id AS beatId, s.public_card AS publicCard,
            s.private_history AS privateHistory, s.state_json AS stateJson, s.created_at AS createdAt
       FROM beat_agent_states bas
       JOIN agent_snapshots s ON s.id = bas.snapshot_id
      WHERE bas.beat_id = ? AND bas.agent_id = ?`,
  );
  for (const beat of chain) {
    for (const agent of agents) {
      const snap = stmt.get(beat.id, agent.id) as AgentSnapshot | undefined;
      if (snap) snapshots.set(agent.id, snap);
    }
  }
  return agents.map((agent) => ({
    agent,
    snapshot: snapshots.get(agent.id),
  }));
}

export function getSnapshotsByBeat(projectId: string, beatIds: string[]) {
  const result: Record<string, ReturnType<typeof getLatestSnapshotsForBeat>> = {};
  for (const beatId of beatIds) {
    result[beatId] = getLatestSnapshotsForBeat(projectId, beatId);
  }
  return result;
}

export function persistSimulation(params: {
  projectId: string;
  branchId: string;
  parentBeatId: string;
  instruction: string;
  provider: string;
  model: string;
  output: SimulationOutput;
}) {
  const conn = rawDb();
  const timestamp = now();
  const runId = id();
  const initialParentBeat = getBeat(params.parentBeatId);
  if (!initialParentBeat) throw new Error("Parent beat not found");
  let parentBeat: BeatNode = initialParentBeat;
  const tx = conn.transaction(() => {
    conn
      .prepare(
        "INSERT INTO simulation_runs (id, project_id, branch_id, parent_beat_id, instruction, provider, model, output_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .run(
        runId,
        params.projectId,
        params.branchId,
        params.parentBeatId,
        params.instruction,
        params.provider,
        params.model,
        JSON.stringify(params.output),
        timestamp,
      );

    for (const event of params.output.events) {
      const beatId = id();
      const stepIndex = parentBeat.stepIndex + 1;
      conn
        .prepare(
          "INSERT INTO beat_nodes (id, project_id, branch_id, parent_beat_id, step_index, title, summary, event_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .run(
          beatId,
          params.projectId,
          params.branchId,
          parentBeat.id,
          stepIndex,
          event.title,
          event.summary,
          JSON.stringify(event),
          timestamp,
        );

      const previous = getLatestSnapshotsForBeat(params.projectId, parentBeat.id);
      for (const { agent, snapshot } of previous) {
        const update = event.agentUpdates.find((item) => item.agentId === agent.id);
        let snapshotId = snapshot?.id;
        if (update) {
          snapshotId = id();
          const mergedState = {
            ...(snapshot?.stateJson ? JSON.parse(snapshot.stateJson) : {}),
            ...update.statePatch,
          };
          const publicCard = [snapshot?.publicCard, update.publicCardDelta].filter(Boolean).join("\n");
          const privateHistory = [snapshot?.privateHistory, update.privateHistoryDelta].filter(Boolean).join("\n");
          conn
            .prepare(
              "INSERT INTO agent_snapshots (id, agent_id, beat_id, public_card, private_history, state_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            )
            .run(snapshotId, agent.id, beatId, publicCard, privateHistory, JSON.stringify(mergedState), timestamp);
        }
        if (snapshotId) {
          conn
            .prepare(
              "INSERT INTO beat_agent_states (id, beat_id, agent_id, snapshot_id, created_at) VALUES (?, ?, ?, ?, ?)",
            )
            .run(id(), beatId, agent.id, snapshotId, timestamp);
        }
      }
      const savedBeat = getBeat(beatId);
      if (!savedBeat) throw new Error("Failed to persist beat");
      parentBeat = savedBeat;
    }
  });
  tx();
  return getBranchPayload(params.branchId);
}

export function saveChapter(branchId: string, title: string, beatIds: string[], markdown: string) {
  const chapterId = id();
  rawDb()
    .prepare(
      "INSERT INTO chapter_drafts (id, branch_id, title, beat_ids, markdown, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .run(chapterId, branchId, title, JSON.stringify(beatIds), markdown, now());
  return one<ChapterDraft>(
    "SELECT id, branch_id AS branchId, title, beat_ids AS beatIds, markdown, created_at AS createdAt FROM chapter_drafts WHERE id = ?",
    chapterId,
  );
}

export function listChapters(branchId: string) {
  return all<ChapterDraft>(
    "SELECT id, branch_id AS branchId, title, beat_ids AS beatIds, markdown, created_at AS createdAt FROM chapter_drafts WHERE branch_id = ? ORDER BY created_at DESC",
    branchId,
  );
}

export function getBranchPayload(branchId: string) {
  const branch = getBranch(branchId);
  if (!branch) throw new Error("Branch not found");
  const project = getProject(branch.projectId);
  if (!project) throw new Error("Project not found");
  const latestBeat = getLatestBeatForBranch(branch.id);
  const timeline = getBranchTimeline(branch.id);
  return {
    project,
    world: getWorldBible(branch.projectId),
    branch,
    branches: listBranches(branch.projectId),
    agents: listAgents(branch.projectId),
    beats: timeline,
    allBeats: listProjectBeats(branch.projectId),
    snapshots: latestBeat ? getLatestSnapshotsForBeat(branch.projectId, latestBeat.id) : [],
    snapshotsByBeat: getSnapshotsByBeat(branch.projectId, timeline.map((beat) => beat.id)),
    chapters: listChapters(branch.id),
  };
}

export function getProjectWorkspace(projectId: string) {
  const branch = getActiveBranch(projectId);
  if (!branch) throw new Error("Project has no branch");
  return getBranchPayload(branch.id);
}
