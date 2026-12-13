"use client";

import { useEffect, useState } from "react";
import type { Block, RunResult } from "@/lib/types";
import { CodeEditor } from "./CodeEditor";
import { Markdown } from "./Markdown";
import { Output } from "./Output";
import { apiRun, useProgress } from "./ProgressProvider";

type B<T extends Block["type"]> = Extract<Block, { type: T }>;

function Card({ kind, label, done, children }: { kind: string; label: string; done?: boolean; children: React.ReactNode }) {
  return (
    <section className={`card card-${kind}`}>
      <header className="card-head">
        <span>{label}</span>
        {done && <span className="done-pill">✓ done</span>}
      </header>
      <div className="card-body">{children}</div>
    </section>
  );
}

/* ---------------------------------------------------------------- ▶ Example */
export function ExampleBlock({ b, lesson }: { b: B<"example">; lesson: string }) {
  const { entry, save } = useProgress();
  const [code, setCode] = useState(b.code);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const run = async () => {
    setRunning(true);
    const r = await apiRun(code, b.interp ?? "auto");
    setResult(r);
    setRunning(false);
    if (b.id) save(lesson, b.id, { kind: "example", ran: true, code });
  };
  const forced = b.interp === "system" ? " · runs with SYSTEM Python" : b.interp === "venv" ? " · runs with .venv Python" : "";
  return (
    <Card kind="example" label={`▶ Try it: edit & run (⌘+Enter)${forced}`} done={b.id ? !!entry(lesson, b.id)?.ran : undefined}>
      <CodeEditor value={code} onChange={setCode} onRun={run} />
      <div className="actions">
        <button className="btn primary" onClick={run} disabled={running}>▶ Run</button>
        <button className="btn ghost" onClick={() => { setCode(b.code); setResult(null); }}>↺ Reset</button>
      </div>
      <Output result={result} running={running} />
    </Card>
  );
}

/* ---------------------------------------------------------------- 🔮 Predict */
export function PredictBlock({ b, lesson }: { b: B<"predict">; lesson: string }) {
  const { entry, save, loaded } = useProgress();
  const saved = entry(lesson, b.id);
  const [guess, setGuess] = useState("");
  const [locked, setLocked] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (loaded && saved?.prediction) {
      setGuess(saved.prediction);
      setLocked(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);
  const lockAndRun = async () => {
    setLocked(true);
    setRunning(true);
    const r = await apiRun(b.code, b.interp ?? "auto");
    setResult(r);
    setRunning(false);
    save(lesson, b.id, { kind: "predict", prediction: guess, ran: true });
  };
  return (
    <Card kind="predict" label="🔮 Predict first, then run" done={!!saved?.ran}>
      <Markdown text={b.prompt} />
      <CodeEditor value={b.code} readOnly />
      <label className="field-label">Your prediction (write it before running, be specific):</label>
      <textarea className="answer" rows={2} value={guess} disabled={locked} onChange={(e) => setGuess(e.target.value)}
        placeholder="I think it will print… because…" />
      <div className="actions">
        {!locked ? (
          <button className="btn primary" onClick={lockAndRun} disabled={guess.trim().length < 2}>🔒 Lock in prediction & run</button>
        ) : (
          <button className="btn" onClick={lockAndRun} disabled={running}>▶ Run again</button>
        )}
      </div>
      <Output result={result} running={running} />
      {locked && (result || saved?.ran) && b.answer && (
        <div className="reveal">
          <div className="reveal-title">💡 Why</div>
          <Markdown text={b.answer} />
        </div>
      )}
    </Card>
  );
}

/* ---------------------------------------------------------------- ✍️ Exercise */
export function ExerciseBlock({ b, lesson }: { b: B<"exercise">; lesson: string }) {
  const { entry, save, check, loaded } = useProgress();
  const saved = entry(lesson, b.id);
  const [code, setCode] = useState(b.starter);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [hints, setHints] = useState(0);
  const [showTests, setShowTests] = useState(false);
  useEffect(() => {
    if (loaded && saved) {
      if (saved.code) setCode(saved.code);
      setHints(saved.hintsUsed ?? 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);
  const runOnly = async () => {
    setRunning(true);
    setResult(await apiRun(code, b.interp ?? "auto"));
    setRunning(false);
  };
  const runTests = async () => {
    setRunning(true);
    setResult(await check(lesson, b.id, code));
    setRunning(false);
  };
  const nextHint = () => {
    const n = hints + 1;
    setHints(n);
    save(lesson, b.id, { kind: "exercise", hintsUsed: n });
  };
  return (
    <Card kind="exercise" label="✍️ Exercise: write it yourself" done={!!saved?.passed}>
      <Markdown text={b.prompt} />
      <CodeEditor value={code} onChange={setCode} onRun={runTests} />
      <div className="actions">
        <button className="btn primary" onClick={runTests} disabled={running}>✔ Check (⌘+Enter)</button>
        <button className="btn" onClick={runOnly} disabled={running}>▶ Run without tests</button>
        {hints < b.hints.length && (
          <button className="btn ghost" onClick={nextHint}>💡 Hint ({b.hints.length - hints} left)</button>
        )}
        <button className="btn ghost" onClick={() => setShowTests((s) => !s)}>{showTests ? "Hide tests" : "👀 Show tests"}</button>
        <button className="btn ghost" onClick={() => { if (confirm("Reset to the starter code?")) setCode(b.starter); }}>↺ Reset</button>
      </div>
      {b.hints.slice(0, hints).map((h, i) => (
        <div className="hint" key={i}><strong>Hint {i + 1}:</strong> <Markdown text={h} /></div>
      ))}
      {showTests && (
        <div className="tests"><div className="field-label">The tests that check your code:</div><CodeEditor value={b.tests} readOnly /></div>
      )}
      {result && result.passed !== undefined && (
        <div className={`verdict ${result.passed ? "pass" : "fail"}`}>
          {result.passed ? "✅ All tests passed! Nice work." : "❌ Not yet. Read the error below (from the bottom up) and try again."}
        </div>
      )}
      <Output result={result} running={running} />
    </Card>
  );
}

/* ---------------------------------------------------------------- 📕 Multiple choice */
/** Deterministic shuffle (same order on every visit) so the correct answer's position gives nothing away. */
function shuffled<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rand = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function McqBlock({ b, lesson }: { b: B<"mcq">; lesson: string }) {
  const { entry, save } = useProgress();
  const saved = entry(lesson, b.id);
  const choice = saved?.choice;
  const answered = choice !== undefined;
  const label = b.kind === "warmup" ? "🔁 Warm-up: from earlier lessons (no peeking!)" : b.kind === "exam" ? "🏁 Exam question" : "📕 Quick check (answer from memory)";
  return (
    <Card kind={b.kind === "warmup" ? "warmup" : "mcq"} label={label} done={answered}>
      <Markdown text={b.prompt} />
      <div className="options">
        {shuffled(b.options.map((o, i) => [o, i] as const), b.id).map(([o, i], pos) => {
          const cls = !answered ? "" : o.correct ? "correct" : i === choice ? "wrong" : "dim";
          return (
            <button key={i} className={`option ${cls}`} disabled={answered}
              onClick={() => save(lesson, b.id, { kind: "mcq", choice: i, correct: o.correct })}>
              <span className="option-letter">{String.fromCharCode(65 + pos)}</span>
              <Markdown text={o.text} />
            </button>
          );
        })}
      </div>
      {answered && (
        <div className={`reveal ${saved?.correct ? "good" : "bad"}`}>
          <div className="reveal-title">{saved?.correct ? "✅ Correct" : "❌ Not quite. This is a good one to remember."}</div>
          <Markdown text={b.explain} />
        </div>
      )}
    </Card>
  );
}

/* ---------------------------------------------------------------- 🗣️ Question / ⌨️ Terminal */
export function TextAnswerBlock({ b, lesson }: { b: B<"question"> | B<"terminal">; lesson: string }) {
  const { entry, save, loaded } = useProgress();
  const saved = entry(lesson, b.id);
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<"" | "saving" | "saved">("");
  useEffect(() => {
    if (loaded && saved?.value) setValue(saved.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);
  const doSave = async () => {
    if (!value.trim() || value === saved?.value) return;
    setStatus("saving");
    await save(lesson, b.id, { kind: b.type, value });
    setStatus("saved");
  };
  const isTerm = b.type === "terminal";
  const label = isTerm
    ? "⌨️ Do it in Cursor's terminal"
    : b.kind === "explain" ? "🗣️ Explain it in your own words" : "🧠 Think & answer";
  return (
    <Card kind={isTerm ? "terminal" : "question"} label={label} done={!!saved?.value?.trim()}>
      <Markdown text={b.prompt} />
      {isTerm && <div className="field-label"><Markdown text={b.ask} /></div>}
      <textarea className={`answer ${isTerm ? "mono" : ""}`} rows={isTerm ? 6 : 4} value={value}
        onChange={(e) => { setValue(e.target.value); setStatus(""); }} onBlur={doSave}
        placeholder={isTerm ? "Paste the terminal output here…" : "Type your answer…"} />
      <div className="actions">
        <button className="btn primary" onClick={doSave} disabled={!value.trim()}>💾 Save answer</button>
        <span className="save-status">
          {status === "saving" ? "Saving…" : status === "saved" || (saved?.value && value === saved.value) ? "✓ Saved. Claude can read it when you ask for a review." : ""}
        </span>
      </div>
    </Card>
  );
}

/* ---------------------------------------------------------------- 🔬 Deep dive */
export function DeepBlock({ b }: { b: B<"deep"> | B<"note"> }) {
  if (b.type === "note") {
    return <div className="note"><Markdown text={b.prompt} /></div>;
  }
  return (
    <details className="deep">
      <summary>🔬 Go deeper: {b.title ?? "under the hood"}</summary>
      <Markdown text={b.prompt} />
    </details>
  );
}
