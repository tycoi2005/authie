import {
  chapterOutputSchema,
  simulationOutputSchema,
  type ChapterOutput,
  type SimulationOutput,
} from "@/lib/contracts";
import type { BeatNode, StoryAgent, WorldBible } from "@/lib/types";

type AgentContext = {
  project: {
    title: string;
    premise: string;
    language: "en" | "vi";
    genre: string;
    tone: string;
    structure: string;
  };
  world?: WorldBible;
  agents: StoryAgent[];
  beats: BeatNode[];
};

export const simulationModel = () => process.env.SIMULATION_MODEL || "gpt-5.4-mini";
export const writerModel = () => process.env.WRITER_MODEL || "gpt-5.5";
export const aiProvider = () => process.env.AI_PROVIDER || (process.env.OPENAI_API_KEY ? "openai" : "mock");

export async function generateSimulation(input: {
  context: AgentContext;
  instruction: string;
  stepCount: number;
  focusAgentIds: string[];
}): Promise<{ provider: string; model: string; output: SimulationOutput }> {
  if (aiProvider() !== "openai") {
    return {
      provider: "mock",
      model: "mock-simulator",
      output: mockSimulation(input),
    };
  }

  const raw = await runAgentsJson({
    model: simulationModel(),
    purpose: "scene-beat world simulation",
    prompt: simulationPrompt(input),
  });
  const output = simulationOutputSchema.parse(raw);

  return { provider: "openai-agents", model: simulationModel(), output };
}

export async function generateChapter(input: {
  context: AgentContext;
  beatIds: string[];
  styleInstruction?: string;
  chapterTitle?: string;
}): Promise<{ provider: string; model: string; output: ChapterOutput }> {
  if (aiProvider() !== "openai") {
    return {
      provider: "mock",
      model: "mock-writer",
      output: mockChapter(input),
    };
  }

  const raw = await runAgentsJson({
    model: writerModel(),
    purpose: "novel chapter drafting",
    prompt: chapterPrompt(input),
  });
  const output = chapterOutputSchema.parse(raw);

  return { provider: "openai-agents", model: writerModel(), output };
}

async function runAgentsJson(input: {
  model: string;
  purpose: string;
  prompt: string;
}): Promise<unknown> {
  type SdkAgent = {
    asTool?: (options: { toolName: string; toolDescription: string }) => unknown;
  };
  type AgentsSdk = {
    Agent: new (config: Record<string, unknown>) => SdkAgent;
    run: (agent: SdkAgent, prompt: string) => Promise<Record<string, unknown>>;
  };
  const sdk = (await import("@openai/agents")) as unknown as AgentsSdk;
  const { Agent, run } = sdk;

  const continuity = new Agent({
    name: "Continuity Critic",
    model: input.model,
    instructions: "Find continuity issues and weak causal links. Return only compact JSON-ready observations.",
  });
  const worldkeeper = new Agent({
    name: "Worldkeeper",
    model: input.model,
    instructions: "Track world rules, hidden forces, and consequences. Return only compact JSON-ready observations.",
  });
  const writer = new Agent({
    name: "Writer",
    model: input.model,
    instructions:
      "You are the final owner of the story output. Return strict JSON matching the requested schema, with no markdown fence.",
    tools:
      typeof continuity.asTool === "function" && typeof worldkeeper.asTool === "function"
        ? [
            continuity.asTool({
              toolName: "critique_continuity",
              toolDescription: "Check the simulated story state for contradictions.",
            }),
            worldkeeper.asTool({
              toolName: "track_world_state",
              toolDescription: "Track consequences, hidden pressures, and world rules.",
            }),
          ]
        : [],
  });

  const result = await run(
    writer,
    `${input.prompt}\n\nReturn JSON only. Do not include prose outside JSON.`,
  );
  const raw = result.finalOutput ?? result.final_output ?? result.output ?? result;
  return typeof raw === "string" ? JSON.parse(raw) : raw;
}

function simulationPrompt(input: {
  context: AgentContext;
  instruction: string;
  stepCount: number;
  focusAgentIds: string[];
}) {
  return JSON.stringify(
    {
      task: "Simulate the next scene beats for a branchable novel timeline.",
      requiredSchema: "SimulationOutput { events: SimulationEvent[], continuityWarnings: string[] }",
      stepCount: input.stepCount,
      instruction: input.instruction,
      focusAgentIds: input.focusAgentIds,
      context: input.context,
      rules: [
        `Write all new story-facing content in ${input.context.project.language === "vi" ? "Vietnamese" : "English"}.`,
        "Visible characters act from their cards and histories.",
        "Invisible agents influence through pressure, omens, timing, dreams, systems, or consequences without appearing directly.",
        "Each event must include agentUpdates for changed agents.",
        "Make branches interesting enough to compare with older timelines.",
      ],
    },
    null,
    2,
  );
}

function chapterPrompt(input: {
  context: AgentContext;
  beatIds: string[];
  styleInstruction?: string;
  chapterTitle?: string;
}) {
  const selectedBeats = input.context.beats.filter((beat) => input.beatIds.includes(beat.id));
  return JSON.stringify(
    {
      task: "Draft a polished novel chapter in Markdown from selected simulated beats.",
      requiredSchema: "ChapterOutput { title: string, synopsis: string, markdown: string }",
      chapterTitle: input.chapterTitle,
      styleInstruction: input.styleInstruction,
      selectedBeats,
      context: input.context,
      rules: [
        `Draft the chapter in ${input.context.project.language === "vi" ? "Vietnamese" : "English"}.`,
        "Honor selected beat order and consequences.",
        "Do not reveal invisible agents as literal on-page characters unless the branch events do so.",
        "Use Markdown headings and scene breaks.",
      ],
    },
    null,
    2,
  );
}

function mockSimulation(input: {
  context: AgentContext;
  instruction: string;
  stepCount: number;
  focusAgentIds: string[];
}): SimulationOutput {
  const visible = input.context.agents.find((agent) => agent.visibility === "visible");
  const invisible = input.context.agents.find((agent) => agent.visibility === "invisible");
  const focus = input.context.agents.filter((agent) => input.focusAgentIds.includes(agent.id));
  const cast = focus.length ? focus : input.context.agents.slice(-3);
  const start = input.context.beats.length;

  return {
    continuityWarnings: [],
    events: Array.from({ length: input.stepCount }, (_, index) => {
      const beatNo = start + index;
      const active = cast[index % cast.length] || visible;
      const pressure = invisible?.name || "the hidden pattern";
      if (input.context.project.language === "vi") {
        return {
          title: `Nhịp ${beatNo}: ${active?.name || "Dàn nhân vật"} thử thách nhánh truyện`,
          summary: `${input.instruction} Hệ quả siết lại quanh ${active?.name || "dàn nhân vật"}, trong khi ${pressure} âm thầm bẻ lệch thời điểm từ hậu trường.`,
          visibleConsequences: [
            `${active?.name || "Ai đó"} đưa ra một lựa chọn mà nhánh truyện khó có thể đảo ngược.`,
            "Một manh mối, vết thương, hoặc lời hứa cụ thể được để lại cho các chương sau.",
          ],
          hiddenPressures: [
            `${pressure} thay đổi trùng hợp, hình ảnh trong mơ, hoặc áp lực xã hội mà không bước lên trang truyện.`,
          ],
          agentUpdates: input.context.agents.slice(0, 5).map((agent) => ({
            agentId: agent.id,
            publicCardDelta:
              agent.visibility === "visible"
                ? `Sau nhịp ${beatNo}, ${agent.name} bị công khai buộc vào hậu quả của: ${input.instruction}.`
                : "",
            privateHistoryDelta: `${agent.name} ghi nhớ nhịp ${beatNo} như một điểm áp lực của dòng thời gian này.`,
            statePatch: {
              lastBeat: beatNo,
              lastInstruction: input.instruction,
              branchPressure: pressure,
            },
          })),
          writerNotes: "Tăng cái giá cảm xúc trước khi giải quyết vấn đề thực tế.",
        };
      }
      return {
        title: `Beat ${beatNo}: ${active?.name || "The cast"} tests the branch`,
        summary: `${input.instruction} The consequence narrows around ${active?.name || "the cast"}, while ${pressure} nudges timing from offstage.`,
        visibleConsequences: [
          `${active?.name || "Someone"} makes a choice the branch cannot easily undo.`,
          "A concrete clue, wound, or promise is left behind for later chapters.",
        ],
        hiddenPressures: [
          `${pressure} changes coincidence, dream imagery, or social pressure without stepping on page.`,
        ],
        agentUpdates: input.context.agents.slice(0, 5).map((agent) => ({
          agentId: agent.id,
          publicCardDelta:
            agent.visibility === "visible"
              ? `After beat ${beatNo}, ${agent.name} is publicly tied to the fallout of: ${input.instruction}.`
              : "",
          privateHistoryDelta: `${agent.name} records beat ${beatNo} as a pressure point in this timeline.`,
          statePatch: {
            lastBeat: beatNo,
            lastInstruction: input.instruction,
            branchPressure: pressure,
          },
        })),
        writerNotes: "Escalate the emotional cost before resolving the practical problem.",
      };
    }),
  };
}

function mockChapter(input: {
  context: AgentContext;
  beatIds: string[];
  styleInstruction?: string;
  chapterTitle?: string;
}): ChapterOutput {
  const selected = input.context.beats.filter((beat) => input.beatIds.includes(beat.id));
  const title = input.chapterTitle || selected[0]?.title || "A Branch Opens";
  if (input.context.project.language === "vi") {
    const body = selected
      .map(
        (beat) =>
          `### ${beat.title}\n\n${beat.summary}\n\nCảnh này giữ sự chú ý vào lựa chọn và hệ quả. Bên dưới hành động hữu hình, một áp lực thầm lặng sắp xếp lại điều mà nhân vật tin là có thể.`,
      )
      .join("\n\n---\n\n");
    return {
      title,
      synopsis: selected.map((beat) => beat.summary).join(" "),
      markdown: `# ${title}\n\n${input.styleInstruction ? `_${input.styleInstruction}_\n\n` : ""}${body}`,
    };
  }
  const body = selected
    .map(
      (beat) =>
        `### ${beat.title}\n\n${beat.summary}\n\nThe scene keeps its attention on choice and consequence. Beneath the visible action, a quieter pressure rearranges what the characters believe is possible.`,
    )
    .join("\n\n---\n\n");
  return {
    title,
    synopsis: selected.map((beat) => beat.summary).join(" "),
    markdown: `# ${title}\n\n${input.styleInstruction ? `_${input.styleInstruction}_\n\n` : ""}${body}`,
  };
}
