"use client";

import Link from "next/link";
import type { Lesson, LessonRef } from "@/lib/types";
import { DeepBlock, ExampleBlock, ExerciseBlock, McqBlock, PredictBlock, TextAnswerBlock } from "./Blocks";
import { Markdown, slug } from "./Markdown";
import { isDone, useProgress } from "./ProgressProvider";

export function LessonView({ lesson, refInfo, next }: { lesson: Lesson; refInfo: LessonRef; next?: LessonRef }) {
  const { entry } = useProgress();
  const ids = refInfo.interactive ?? [];
  const done = ids.filter((id) => isDone(entry(refInfo.id, id))).length;
  const pct = ids.length ? Math.round((done / ids.length) * 100) : 0;
  const concepts = lesson.blocks
    .filter((b) => b.type === "md")
    .flatMap((b) => [...(b as { text: string }).text.matchAll(/^## (.+)$/gm)].map((m) => m[1]));

  return (
    <article className="lesson">
      <div className="lesson-top">
        <div className="lesson-num">Lesson {refInfo.num}{lesson.meta.time ? ` · ⏱️ ${lesson.meta.time}` : ""}</div>
        <h1>{lesson.meta.title ?? refInfo.title}</h1>
        {lesson.meta.goal && <div className="lesson-goal"><Markdown text={lesson.meta.goal} /></div>}
        <div className="progress-row">
          <div className="progress-bar"><div style={{ width: `${pct}%` }} /></div>
          <span>{done}/{ids.length} activities</span>
        </div>
        {concepts.length > 0 && (
          <nav className="toc">
            {concepts.map((c) => (
              <a key={c} href={`#${slug(c)}`}>{c.replace(/[*`]/g, "")}</a>
            ))}
          </nav>
        )}
      </div>

      {lesson.blocks.map((b, i) => {
        switch (b.type) {
          case "md": return <Markdown key={i} text={b.text} />;
          case "example": return <ExampleBlock key={i} b={b} lesson={refInfo.id} />;
          case "predict": return <PredictBlock key={i} b={b} lesson={refInfo.id} />;
          case "exercise": return <ExerciseBlock key={i} b={b} lesson={refInfo.id} />;
          case "mcq": return <McqBlock key={i} b={b} lesson={refInfo.id} />;
          case "question":
          case "terminal": return <TextAnswerBlock key={i} b={b} lesson={refInfo.id} />;
          default: return <DeepBlock key={i} b={b} />;
        }
      })}

      <section className={`finish ${done === ids.length ? "complete" : ""}`}>
        {done === ids.length ? <h2>🎉 Lesson {refInfo.num} complete!</h2> : <h2>Finish line: {ids.length - done} activities left</h2>}
        <p>
          When you&apos;re done, go to the Claude chat in Cursor and type: <code>review {refInfo.num}</code>
        </p>
        <p className="muted">
          Claude will read your saved answers and code, correct misunderstandings, and give you a short closed-book quiz.
        </p>
        {next && (
          next.file ? <Link className="btn primary" href={`/lesson/${next.id}`}>Next: {next.num} {next.title} →</Link>
            : <span className="muted">Next up: {next.num} {next.title} (coming soon)</span>
        )}
      </section>
    </article>
  );
}
