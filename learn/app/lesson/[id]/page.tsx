import { notFound } from "next/navigation";
import { LessonView } from "@/components/LessonView";
import { getCurriculum, getLesson } from "@/lib/lessons";

export const dynamic = "force-dynamic";

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lesson = getLesson(id);
  const all = getCurriculum().phases.flatMap((p) => p.lessons);
  const idx = all.findIndex((l) => l.id === id);
  if (!lesson || idx < 0) notFound();
  return <LessonView key={id} lesson={lesson} refInfo={all[idx]} next={all[idx + 1]} />;
}
