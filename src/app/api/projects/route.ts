import { NextResponse } from "next/server";
import { projectInputSchema } from "@/lib/contracts";
import { createProject, listProjects } from "@/db/repository";

export async function GET() {
  return NextResponse.json({ projects: listProjects() });
}

export async function POST(request: Request) {
  const body = await request.json();
  const input = projectInputSchema.parse(body);
  return NextResponse.json(createProject(input), { status: 201 });
}
