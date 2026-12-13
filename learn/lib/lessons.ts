import fs from "node:fs";
import path from "node:path";
import { CONTENT_DIR } from "./paths";
import type { Block, Curriculum, Lesson } from "./types";

/*
 Lesson files are Markdown plus interactive blocks:

   ::: exercise id=e1
   Prompt (markdown)
   ---- starter
   def f(): ...
   ---- tests
   assert f() == 1
   ---- hint
   A hint
   :::
*/

const BLOCK_START = /^:::\s*([a-z]+)(.*)$/;
const SECTION = /^----\s*([a-z]+)(.*)$/;

function parseAttrs(s: string): Record<string, string | boolean> {
  const attrs: Record<string, string | boolean> = {};
  const re = /(\w+)(?:=("([^"]*)"|\S+))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s.trim()))) {
    if (m[2] === undefined) attrs[m[1]] = true;
    else attrs[m[1]] = m[3] !== undefined ? m[3] : m[2];
  }
  return attrs;
}

function buildBlock(kind: string, attrs: Record<string, string | boolean>, body: string[]): Block {
  const sections: { name: string; attrs: Record<string, string | boolean>; lines: string[] }[] = [
    { name: "main", attrs: {}, lines: [] },
  ];
  for (const line of body) {
    const m = line.match(SECTION);
    if (m) sections.push({ name: m[1], attrs: parseAttrs(m[2]), lines: [] });
    else sections[sections.length - 1].lines.push(line);
  }
  const text = (lines: string[]) => lines.join("\n").replace(/^\n+|\n+$/g, "");
  const main = text(sections[0].lines);
  const rest = sections.slice(1);
  const first = (name: string, d = "") => {
    const s = rest.find((x) => x.name === name);
    return s ? text(s.lines) : d;
  };
  const a = attrs as Record<string, string>;
  switch (kind) {
    case "example":
      return { type: "example", id: a.id, code: main, interp: a.interp as never, title: a.title };
    case "predict":
      return { type: "predict", id: a.id, prompt: main, code: first("code"), answer: first("answer"), interp: a.interp as never };
    case "exercise":
      return {
        type: "exercise", id: a.id, prompt: main, starter: first("starter"), tests: first("tests"),
        hints: rest.filter((x) => x.name === "hint").map((x) => text(x.lines)), interp: a.interp as never,
      };
    case "mcq":
      return {
        type: "mcq", id: a.id, prompt: main, kind: a.kind,
        options: rest.filter((x) => x.name === "option").map((x) => ({ text: text(x.lines), correct: !!x.attrs.correct })),
        explain: first("explain"),
      };
    case "question":
      return { type: "question", id: a.id, prompt: main, kind: a.kind };
    case "terminal":
      return { type: "terminal", id: a.id, prompt: main, ask: first("ask", "Paste what you saw in the terminal:") };
    case "deep":
      return { type: "deep", prompt: main, title: a.title };
    default:
      return { type: "note", prompt: main, title: a.title };
  }
}

export function parseLesson(src: string): Lesson {
  const meta: Record<string, string> = {};
  let body = src;
  if (body.startsWith("---\n")) {
    const end = body.indexOf("\n---\n", 4);
    for (const line of body.slice(4, end).split("\n")) {
      const i = line.indexOf(":");
      if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, "$1");
    }
    body = body.slice(end + 5);
  }
  const blocks: Block[] = [];
  const md: string[] = [];
  const flush = () => {
    if (md.some((l) => l.trim())) blocks.push({ type: "md", text: md.join("\n").trim() });
    md.length = 0;
  };
  const lines = body.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(BLOCK_START);
    if (!m) {
      md.push(lines[i]);
      continue;
    }
    flush();
    const inner: string[] = [];
    i++;
    while (i < lines.length && lines[i].trimEnd() !== ":::") inner.push(lines[i++]);
    blocks.push(buildBlock(m[1], parseAttrs(m[2]), inner));
  }
  flush();
  return { meta, blocks };
}

export function interactiveIds(lesson: Lesson): string[] {
  return lesson.blocks
    .filter((b) => ["predict", "exercise", "mcq", "question", "terminal"].includes(b.type) || (b.type === "example" && "id" in b && b.id))
    .map((b) => (b as { id: string }).id);
}

export function getCurriculum(): Curriculum {
  const cur: Curriculum = JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, "curriculum.json"), "utf8"));
  for (const phase of cur.phases) {
    for (const l of phase.lessons) {
      if (l.file && fs.existsSync(path.join(CONTENT_DIR, l.file))) {
        l.interactive = interactiveIds(parseLesson(fs.readFileSync(path.join(CONTENT_DIR, l.file), "utf8")));
      }
    }
  }
  return cur;
}

export function getLesson(id: string): Lesson | null {
  const ref = getCurriculum().phases.flatMap((p) => p.lessons).find((l) => l.id === id);
  if (!ref?.file) return null;
  const f = path.join(CONTENT_DIR, ref.file);
  if (!fs.existsSync(f)) return null;
  return parseLesson(fs.readFileSync(f, "utf8"));
}

export function getHome(): Lesson {
  return parseLesson(fs.readFileSync(path.join(CONTENT_DIR, "home.md"), "utf8"));
}

export function findExercise(lessonId: string, blockId: string) {
  const lesson = getLesson(lessonId);
  const b = lesson?.blocks.find((x) => "id" in x && x.id === blockId);
  return b && b.type === "exercise" ? b : null;
}
