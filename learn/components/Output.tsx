"use client";

import type { RunResult } from "@/lib/types";

export function Output({ result, running }: { result: RunResult | null; running: boolean }) {
  if (running) return <div className="output running">Running…</div>;
  if (!result) return null;
  const empty = !result.stdout && !result.stderr && result.images.length === 0;
  return (
    <div className={`output ${result.returncode === 0 ? "ok" : "err"}`}>
      {result.stdout && <pre className="stdout">{result.stdout}</pre>}
      {result.stderr && <pre className="stderr">{result.stderr}</pre>}
      {result.images.map((b64, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} className="plot" alt={`plot ${i + 1}`} src={`data:image/png;base64,${b64}`} />
      ))}
      {empty && <pre className="stdout muted">(no output: nothing was printed)</pre>}
      <div className="output-meta">
        <span className={`badge badge-${result.label}`}>{result.label === "venv" ? ".venv Python" : "system Python"}</span>
        <span title={result.interpreter}>{result.interpreter}</span>
        <span>· {result.duration.toFixed(2)}s</span>
        <span>· exit code {result.returncode}</span>
      </div>
    </div>
  );
}
