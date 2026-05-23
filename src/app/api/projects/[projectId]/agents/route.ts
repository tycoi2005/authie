import { NextResponse } from "next/server";
import { agentInputSchema } from "@/lib/contracts";
import { createAgent, listAgents } from "@/db/repository";

export async function GET(
  _request: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await context.params;
  return NextResponse.json({ agents: listAgents(projectId) });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await context.params;
  const body = await request.json();
  const input = agentInputSchema.parse(body);
  return NextResponse.json({ agents: createAgent(projectId, input) }, { status: 201 });
}
