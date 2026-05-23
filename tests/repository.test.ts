import { describe, expect, it } from "vitest";
import {
  createAgent,
  createProject,
  forkBeat,
  getBeatChain,
  getBranchPayload,
  getLatestSnapshotsForBeat,
  persistSimulation,
} from "@/db/repository";
import { simulationOutputSchema } from "@/lib/contracts";

function fixtureProject() {
  return createProject({
    title: "Test Novel",
    premise: "A locksmith hears future arguments inside old doors.",
    language: "en",
    genre: "Mystery",
    tone: "Quiet dread",
    structure: "Three acts",
    world: {
      rules: "Doors remember possible futures.",
      locations: "Workshop, station, drowned theater.",
      factions: "Lock guild, city clerks.",
      timelineNotes: "",
    },
  });
}

describe("timeline persistence", () => {
  it("forks without mutating the original beat chain", () => {
    const workspace = fixtureProject();
    const root = workspace.beats[0];
    const branch = forkBeat(root.id, "A stranger path");

    expect(branch?.forkedFromBeatId).toBe(root.id);
    expect(getBranchPayload(workspace.branch.id).beats).toHaveLength(1);
    expect(getBranchPayload(branch!.id).beats.map((beat) => beat.id)).toEqual([root.id]);
  });

  it("resolves agent snapshots at the selected beat", () => {
    const workspace = fixtureProject();
    const root = workspace.beats[0];
    const protagonist = workspace.agents.find((agent) => agent.visibility === "visible")!;

    persistSimulation({
      projectId: workspace.project.id,
      branchId: workspace.branch.id,
      parentBeatId: root.id,
      instruction: "Make the door answer back.",
      provider: "mock",
      model: "mock",
      output: {
        continuityWarnings: [],
        events: [
          {
            title: "The answer",
            summary: "The locksmith hears a voice name a future crime.",
            visibleConsequences: [],
            hiddenPressures: [],
            writerNotes: "",
            agentUpdates: [
              {
                agentId: protagonist.id,
                publicCardDelta: "The locksmith is now linked to a future crime.",
                privateHistoryDelta: "Fear becomes curiosity.",
                statePatch: { fear: "curiosity" },
              },
            ],
          },
        ],
      },
    });

    const latest = getBranchPayload(workspace.branch.id).beats.at(-1)!;
    const snapshots = getLatestSnapshotsForBeat(workspace.project.id, latest.id);
    const protagonistSnapshot = snapshots.find((entry) => entry.agent.id === protagonist.id)?.snapshot;

    expect(protagonistSnapshot?.publicCard).toContain("future crime");
    expect(protagonistSnapshot?.privateHistory).toContain("Fear becomes curiosity");
    expect(getBeatChain(latest.id)).toHaveLength(2);
  });

  it("adds a custom invisible agent", () => {
    const workspace = fixtureProject();
    const agents = createAgent(workspace.project.id, {
      name: "The Debt",
      role: "custom",
      visibility: "invisible",
      description: "A social obligation that behaves like weather.",
      goals: "Pressure every promise.",
      constraints: "Never appear as a person.",
      outputSchema: "{}",
    });
    expect(agents.some((agent) => agent.name === "The Debt")).toBe(true);
  });

  it("creates Vietnamese project defaults", () => {
    const workspace = createProject({
      title: "Truyen thu",
      premise: "Một thành phố nghe được giấc mơ của chính nó.",
      language: "vi",
      genre: "Kỳ ảo",
      tone: "Thân mật",
      structure: "Ba hồi",
      world: {
        rules: "Giấc mơ có thể thay đổi đường phố.",
        locations: "Phố mưa.",
        factions: "Người giữ chuông.",
        timelineNotes: "",
      },
    });

    expect(workspace.project.language).toBe("vi");
    expect(workspace.branch.name).toBe("Dòng chính");
    expect(workspace.beats[0].title).toBe("Khởi nguyên");
    expect(workspace.agents.some((agent) => agent.name === "Định mệnh")).toBe(true);
  });
});

describe("structured output contracts", () => {
  it("accepts valid simulation output and rejects malformed data", () => {
    expect(() =>
      simulationOutputSchema.parse({
        events: [{ title: "Beat", summary: "Something changes." }],
      }),
    ).not.toThrow();

    expect(() => simulationOutputSchema.parse({ events: [] })).toThrow();
  });
});
