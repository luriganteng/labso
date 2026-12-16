import { z } from "zod";
import { findLesson } from "@/content";
import { getSession } from "@/lib/session";
import { completeLesson } from "@/lib/stats";

const Body = z.object({
  lessonId: z.string().min(1).max(60),
  correctFirst: z.number().int().min(0).max(100),
  hintsUsed: z.number().int().min(0).max(1000),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Belum masuk" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  const lesson = findLesson(parsed.data.lessonId);
  if (!lesson) return Response.json({ error: "Pelajaran tidak dikenal" }, { status: 400 });
  const total = lesson.lesson.questions.length;
  const out = await completeLesson({
    userId: session.user.id,
    lessonId: parsed.data.lessonId,
    total,
    correctFirst: Math.min(total, parsed.data.correctFirst),
    hintsUsed: parsed.data.hintsUsed,
    wantPractice: false,
  });
  return Response.json(out);
}
