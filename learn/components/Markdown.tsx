import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { highlight } from "./highlight";

export function slug(s: string) {
  return s.toLowerCase().replace(/[^\w]+/g, "-").replace(/^-|-$/g, "");
}

function textOf(children: React.ReactNode): string {
  if (typeof children === "string" || typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(textOf).join("");
  if (children && typeof children === "object" && "props" in children)
    return textOf((children as { props: { children?: React.ReactNode } }).props.children);
  return "";
}

export function Markdown({ text }: { text: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children }) => <h2 id={slug(textOf(children))}>{children}</h2>,
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer">
              {children}
            </a>
          ),
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children }) => {
            const lang = /language-(\w+)/.exec(className ?? "")?.[1];
            const raw = String(children ?? "");
            if (!lang && !raw.includes("\n")) return <code>{children}</code>;
            return (
              <pre className={`code lang-${lang ?? "text"}`}>
                {lang && <span className="code-lang">{lang}</span>}
                <code>{highlight(raw.replace(/\n$/, ""), lang ?? "")}</code>
              </pre>
            );
          },
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
