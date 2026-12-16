import { readFile, rename, writeFile } from "fs/promises";
import path from "path";
import type { HiddenMap } from "@/lib/types";

export const dynamic = "force-dynamic";

// Deleted postings: id -> date deleted ("YYYY-MM-DD"), or false once restored.
const FILE = path.join(process.cwd(), "data", "hidden.json");

async function load(): Promise<HiddenMap> {
  try {
    const parsed = JSON.parse(await readFile(FILE, "utf8"));
    const out: HiddenMap = {};
    for (const [k, v] of Object.entries(parsed ?? {})) if (v === false || typeof v === "string") out[k] = v;
    return out;
  } catch {
    return {};
  }
}

let queue: Promise<unknown> = Promise.resolve();

export async function GET() {
  return Response.json(await load(), { headers: { "Cache-Control": "no-store" } });
}

// Body: { id, hidden: boolean }
export async function PUT(req: Request) {
  let body: { id?: unknown; hidden?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "잘못된 JSON" }, { status: 400 });
  }
  if (typeof body.id !== "string" || typeof body.hidden !== "boolean") {
    return Response.json({ error: "id와 hidden(true/false)이 필요해요" }, { status: 400 });
  }
  const id = body.id;
  const value = body.hidden ? new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) : false;
  // Serialize writes so two quick clicks can't overwrite each other.
  const run = queue.then(async () => {
    const next = { ...(await load()), [id]: value };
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
