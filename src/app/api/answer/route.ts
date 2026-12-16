import { z } from "zod";
import { findLesson, findQuestion } from "@/content";
import { getSession } from "@/lib/session";
import { recordAnswer } from "@/lib/stats";

const Body = z.object({
  lessonId: z.string().min(1).max(60),
  questionId: z.string().min(1).max(80),
  correct: z.boolean(),
  first: z.boolean(),
  practice: z.boolean(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Belum masuk" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  const b = parsed.data;
  const q = findQuestion(b.questionId);
  if (!q || q.lessonId !== b.lessonId || !findLesson(b.lessonId))
    return Response.json({ error: "Soal tidak dikenal" }, { status: 400 });
  const out = await recordAnswer({ userId: session.user.id, ...b });
  return Response.json(out);
}
