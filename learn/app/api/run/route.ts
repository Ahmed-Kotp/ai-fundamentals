import { runPython } from "@/lib/runner";
import { forbidden, isTrusted } from "@/lib/security";
import type { Interp } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isTrusted(req)) return forbidden();
  const { code, interp } = (await req.json()) as { code: string; interp?: Interp };
  return Response.json(await runPython(code ?? "", interp ?? "auto"));
}
