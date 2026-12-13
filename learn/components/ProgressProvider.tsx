"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Entry, Progress, RunResult, Interp } from "@/lib/types";

const HEADERS = { "Content-Type": "application/json", "x-route-ai-learn": "1" };

export async function apiRun(code: string, interp: Interp = "auto"): Promise<RunResult> {
  const r = await fetch("/api/run", { method: "POST", headers: HEADERS, body: JSON.stringify({ code, interp }) });
  return r.json();
}

type Ctx = {
  progress: Progress;
  loaded: boolean;
  entry: (lesson: string, id: string) => Entry | undefined;
  save: (lesson: string, id: string, entry: Entry) => Promise<void>;
  check: (lesson: string, id: string, code: string) => Promise<RunResult>;
};

const ProgressCtx = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<Progress>({ lessons: {} });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/progress", { headers: HEADERS })
      .then((r) => r.json())
      .then((p: Progress) => {
        setProgress(p);
        setLoaded(true);
      });
  }, []);

  const put = (lesson: string, id: string, e: Entry) =>
    setProgress((p) => ({
      lessons: { ...p.lessons, [lesson]: { ...(p.lessons[lesson] ?? {}), [id]: e } },
    }));

  const save = useCallback(async (lesson: string, id: string, entry: Entry) => {
    const r = await fetch("/api/progress", { method: "POST", headers: HEADERS, body: JSON.stringify({ lesson, id, entry }) });
    put(lesson, id, await r.json());
  }, []);

  const check = useCallback(async (lesson: string, id: string, code: string) => {
    const r = await fetch("/api/check", { method: "POST", headers: HEADERS, body: JSON.stringify({ lesson, id, code }) });
    const res = await r.json();
    if (res.entry) put(lesson, id, res.entry);
    return res as RunResult;
  }, []);

  const entry = useCallback((lesson: string, id: string) => progress.lessons[lesson]?.[id], [progress]);

  return <ProgressCtx.Provider value={{ progress, loaded, entry, save, check }}>{children}</ProgressCtx.Provider>;
}

export function useProgress() {
  const c = useContext(ProgressCtx);
  if (!c) throw new Error("useProgress must be used inside <ProgressProvider>");
  return c;
}

/** Is this block "done" for progress purposes? */
export function isDone(e: Entry | undefined): boolean {
  if (!e) return false;
  if (e.kind === "exercise") return !!e.passed;
  if (e.kind === "mcq") return e.choice !== undefined;
  if (e.kind === "predict") return !!e.prediction && !!e.ran;
  if (e.kind === "example") return !!e.ran;
  return !!e.value?.trim();
}
