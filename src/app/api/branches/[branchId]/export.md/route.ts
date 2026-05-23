import { getBranchPayload } from "@/db/repository";

export async function GET(
  _request: Request,
  context: { params: Promise<{ branchId: string }> },
) {
  const { branchId } = await context.params;
  const payload = getBranchPayload(branchId);
  const chapters = payload.chapters.length
    ? payload.chapters.map((chapter) => chapter.markdown).join("\n\n")
    : payload.beats.map((beat) => `## ${beat.title}\n\n${beat.summary}`).join("\n\n");
  const markdown = `# ${payload.project.title}\n\n_${payload.branch.name}_\n\n${chapters}\n`;
  return new Response(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${payload.project.title.replaceAll('"', "")}.md"`,
    },
  });
}
