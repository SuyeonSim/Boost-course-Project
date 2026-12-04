import { readFile } from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

// Read the file on every request so editing data/ranked-jobs.json shows up on refresh.
export async function GET() {
  try {
    const raw = await readFile(path.join(process.cwd(), "data", "ranked-jobs.json"), "utf8");
    return new Response(raw, {
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (e) {
    return Response.json({ error: `ranked-jobs.json을 읽지 못했어요: ${(e as Error).message}` }, { status: 500 });
  }
}
