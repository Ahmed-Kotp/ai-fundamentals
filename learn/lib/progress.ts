import fs from "node:fs";
import path from "node:path";
import { PROGRESS_FILE } from "./paths";
import type { Entry, Progress } from "./types";

export function loadProgress(): Progress {
  if (!fs.existsSync(PROGRESS_FILE)) return { lessons: {} };
  return JSON.parse(fs.readFileSync(PROGRESS_FILE, "utf8"));
}

// Writes are serialized through a promise chain so two quick saves can't clobber each other.
let queue: Promise<unknown> = Promise.resolve();

export function saveEntry(lessonId: string, blockId: string, entry: Entry): Promise<Entry> {
  const job = queue.then(() => {
    const prog = loadProgress();
    const lesson = (prog.lessons[lessonId] ??= {});
    const old = lesson[blockId] ?? {};
    const merged: Entry = { ...old, ...entry, updated: new Date().toLocaleString("en-GB") };
    if (old.passed) merged.passed = true; // once passed, stays passed
    lesson[blockId] = merged;
    fs.mkdirSync(path.dirname(PROGRESS_FILE), { recursive: true });
    const tmp = PROGRESS_FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(prog, null, 2));
    fs.renameSync(tmp, PROGRESS_FILE);
    return merged;
  });
  queue = job.catch(() => undefined);
  return job;
}
