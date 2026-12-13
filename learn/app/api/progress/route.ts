import { loadProgress, saveEntry } from "@/lib/progress";
import { forbidden, isTrusted } from "@/lib/security";
import type { Entry } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isTrusted(req)) return forbidden();
  return Response.json(loadProgress());
}

export async function POST(req: Request) {
  if (!isTrusted(req)) return forbidden();
  const { lesson, id, entry } = (await req.json()) as { lesson: string; id: string; entry: Entry };
  return Response.json(await saveEntry(lesson, id, entry));
}
