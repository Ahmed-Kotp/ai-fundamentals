"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Curriculum } from "@/lib/types";
import { isDone, useProgress } from "./ProgressProvider";

export function Sidebar({ curriculum }: { curriculum: Curriculum }) {
  const path = usePathname();
  const { entry } = useProgress();
  return (
    <aside className="sidebar">
      <Link href="/" className="brand">
        <span className="brand-logo">🧠</span>
        <span>
          <strong>Route-AI Learn</strong>
          <small>Python → ML → Neural nets</small>
        </span>
      </Link>
      {curriculum.phases.map((phase) => (
        <div className="phase" key={phase.id}>
          <div className="phase-title">{phase.title}</div>
          {phase.subtitle && <div className="phase-sub">{phase.subtitle}</div>}
          {phase.lessons.map((l) => {
            const ids = l.interactive ?? [];
            const done = ids.filter((id) => isDone(entry(l.id, id))).length;
            const complete = ids.length > 0 && done === ids.length;
            const active = path === `/lesson/${l.id}`;
            if (!l.file) {
              return (
                <div key={l.id} className="lesson-link disabled">
                  <span className="ln">{l.num}</span> {l.title} <span className="soon">soon</span>
                </div>
              );
            }
            return (
              <Link key={l.id} href={`/lesson/${l.id}`} className={`lesson-link ${active ? "active" : ""} ${complete ? "complete" : ""}`}>
                <span className="ln">{complete ? "✓" : l.num}</span>
                <span className="lt">{l.title}</span>
                {ids.length > 0 && !complete && done > 0 && <span className="lp">{done}/{ids.length}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </aside>
  );
}
