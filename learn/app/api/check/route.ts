import { findExercise } from "@/lib/lessons";
import { loadProgress, saveEntry } from "@/lib/progress";
import { runPython } from "@/lib/runner";
import { forbidden, isTrusted } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isTrusted(req)) return forbidden();
  const { lesson, id, code } = (await req.json()) as { lesson: string; id: string; code: string };
  const ex = findExercise(lesson, id);
  if (!ex) return Response.json({ error: "exercise not found" }, { status: 404 });
  const result = await runPython(`${code}\n\n# ---------- tests ----------\n${ex.tests}\n`, ex.interp ?? "auto");
  const passed = result.returncode === 0;
  const attempts = (loadProgress().lessons[lesson]?.[id]?.attempts ?? 0) + 1;
  const entry = await saveEntry(lesson, id, { kind: "exercise", code, passed, attempts });
  return Response.json({ ...result, passed, entry });
}
