import { readFile, rename, writeFile } from "fs/promises";
import path from "path";
import { isStatus, type StatusMap } from "@/lib/types";

export const dynamic = "force-dynamic";

const FILE = path.join(process.cwd(), "data", "status.json");

async function load(): Promise<StatusMap> {
  try {
    const parsed = JSON.parse(await readFile(FILE, "utf8"));
    const out: StatusMap = {};
    for (const [k, v] of Object.entries(parsed ?? {})) if (isStatus(v)) out[k] = v;
    return out;
  } catch {
    return {};
  }
}

let queue: Promise<unknown> = Promise.resolve();

export async function GET() {
  return Response.json(await load(), { headers: { "Cache-Control": "no-store" } });
}

// Body: { id, status } for one job, or { statuses: StatusMap } to merge many (localStorage restore).
export async function PUT(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "잘못된 JSON" }, { status: 400 });
  }
  const updates: StatusMap = {};
  const b = body as { id?: unknown; status?: unknown; statuses?: Record<string, unknown> };
  if (typeof b.id === "string" && isStatus(b.status)) updates[b.id] = b.status;
  if (b.statuses && typeof b.statuses === "object") {
    for (const [k, v] of Object.entries(b.statuses)) if (isStatus(v)) updates[k] = v;
  }
  if (Object.keys(updates).length === 0) {
    return Response.json({ error: "id와 올바른 status가 필요해요" }, { status: 400 });
  }
  // Serialize writes so two quick changes can't overwrite each other.
  const run = queue.then(async () => {
    const next = { ...(await load()), ...updates };
    await writeFile(FILE + ".tmp", JSON.stringify(next, null, 2) + "\n", "utf8");
    await rename(FILE + ".tmp", FILE);
    return next;
  });
  queue = run.catch(() => undefined);
  try {
    return Response.json(await run);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
