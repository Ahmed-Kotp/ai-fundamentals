import type { ReactNode } from "react";

// A tiny, dependency-free syntax highlighter for read-only code (Python and shell).
const PY =
  /(#[^\n]*)|([rbfuRBFU]{0,2}"""[\s\S]*?(?:"""|$)|[rbfuRBFU]{0,2}'''[\s\S]*?(?:'''|$)|[rbfuRBFU]{0,2}"(?:\\.|[^"\\\n])*"?|[rbfuRBFU]{0,2}'(?:\\.|[^'\\\n])*'?)|\b(\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)\b|\b(def|class|return|if|elif|else|for|while|in|not|and|or|is|import|from|as|try|except|finally|raise|with|lambda|pass|break|continue|yield|global|nonlocal|assert|del|async|await|match|case)\b|\b(None|True|False|self)\b|\b(print|len|range|int|float|str|bool|list|dict|set|tuple|type|sum|min|max|sorted|enumerate|zip|open|isinstance|round|abs|any|all|map|filter|input|super)\b(?=\()/g;

const SH = /(#[^\n]*)|("(?:\\.|[^"\\])*"|'[^']*')|(^|\n)(\s*)([\w./-]+)/g;

export function highlight(code: string, lang: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  const push = (text: string, cls?: string) => {
    if (!text) return;
    out.push(cls ? <span key={key++} className={cls}>{text}</span> : text);
  };
  if (lang === "python" || lang === "py") {
    for (const m of code.matchAll(PY)) {
      push(code.slice(last, m.index));
      const cls = m[1] ? "tk-com" : m[2] ? "tk-str" : m[3] ? "tk-num" : m[4] ? "tk-kw" : m[5] ? "tk-const" : "tk-fn";
      push(m[0], cls);
      last = m.index! + m[0].length;
    }
  } else if (lang === "bash" || lang === "sh" || lang === "zsh") {
    for (const m of code.matchAll(SH)) {
      push(code.slice(last, m.index));
      if (m[1]) push(m[1], "tk-com");
      else if (m[2]) push(m[2], "tk-str");
      else {
        push(m[3] + m[4]);
        push(m[5], "tk-fn");
      }
      last = m.index! + m[0].length;
    }
  }
  push(code.slice(last));
  return out;
}
