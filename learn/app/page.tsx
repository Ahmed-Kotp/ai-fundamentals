import Link from "next/link";
import { Markdown } from "@/components/Markdown";
import { getCurriculum, getHome } from "@/lib/lessons";

export const dynamic = "force-dynamic";

export default function Home() {
  const home = getHome();
  const first = getCurriculum().phases[0]?.lessons[0];
  return (
    <article className="lesson">
      {home.blocks.map((b, i) => (b.type === "md" ? <Markdown key={i} text={b.text} /> : null))}
      {first && (
        <p>
          <Link className="btn primary big" href={`/lesson/${first.id}`}>Start with lesson {first.num}: {first.title} →</Link>
        </p>
      )}
    </article>
  );
}
