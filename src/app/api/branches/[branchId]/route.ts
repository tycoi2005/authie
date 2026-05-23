import { NextResponse } from "next/server";
import { getBranchPayload } from "@/db/repository";

export async function GET(
  _request: Request,
  context: { params: Promise<{ branchId: string }> },
) {
  const { branchId } = await context.params;
  return NextResponse.json(getBranchPayload(branchId));
}
