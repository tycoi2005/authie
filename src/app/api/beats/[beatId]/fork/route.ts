import { NextResponse } from "next/server";
import { forkBeat, getBranchPayload } from "@/db/repository";
import { forkRequestSchema } from "@/lib/contracts";

export async function POST(
  request: Request,
  context: { params: Promise<{ beatId: string }> },
) {
  const { beatId } = await context.params;
  const input = forkRequestSchema.parse(await request.json());
  const branch = forkBeat(beatId, input.name);
  if (!branch) return NextResponse.json({ error: "Fork failed" }, { status: 500 });
  return NextResponse.json(getBranchPayload(branch.id), { status: 201 });
}
