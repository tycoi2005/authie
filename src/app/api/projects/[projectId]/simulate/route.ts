import { NextResponse } from "next/server";
import { generateSimulation } from "@/ai/provider";
import { getBeat, getBranchPayload, getLatestBeatForBranch, persistSimulation } from "@/db/repository";
import { simulateRequestSchema } from "@/lib/contracts";

export async function POST(
  request: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await context.params;
  const input = simulateRequestSchema.parse(await request.json());
  const payload = getBranchPayload(input.branchId);
  if (payload.project.id !== projectId) {
    return NextResponse.json({ error: "Branch does not belong to project" }, { status: 400 });
  }

  const fallbackParent = getLatestBeatForBranch(input.branchId);
  const parentBeat = input.parentBeatId ? getBeat(input.parentBeatId) : fallbackParent;
  if (!parentBeat) {
    return NextResponse.json({ error: "Parent beat not found" }, { status: 404 });
  }

  const generated = await generateSimulation({
    context: {
      project: payload.project,
      world: payload.world,
      agents: payload.agents,
      beats: payload.beats,
    },
    instruction: input.instruction,
    stepCount: input.stepCount,
    focusAgentIds: input.focusAgentIds,
  });

  const branch = persistSimulation({
    projectId,
    branchId: input.branchId,
    parentBeatId: parentBeat.id,
    instruction: input.instruction,
    provider: generated.provider,
    model: generated.model,
    output: generated.output,
  });

  return NextResponse.json(branch, { status: 201 });
}
