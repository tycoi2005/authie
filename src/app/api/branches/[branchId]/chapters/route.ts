import { NextResponse } from "next/server";
import { generateChapter } from "@/ai/provider";
import { chapterRequestSchema } from "@/lib/contracts";
import { getBranchPayload, saveChapter } from "@/db/repository";

export async function POST(
  request: Request,
  context: { params: Promise<{ branchId: string }> },
) {
  const { branchId } = await context.params;
  const input = chapterRequestSchema.parse({ ...(await request.json()), branchId });
  const payload = getBranchPayload(branchId);
  const generated = await generateChapter({
    context: {
      project: payload.project,
      world: payload.world,
      agents: payload.agents,
      beats: payload.beats,
    },
    beatIds: input.beatIds,
    styleInstruction: input.styleInstruction,
    chapterTitle: input.chapterTitle,
  });
  const chapter = saveChapter(branchId, generated.output.title, input.beatIds, generated.output.markdown);
  return NextResponse.json({ chapter, provider: generated.provider, model: generated.model }, { status: 201 });
}
