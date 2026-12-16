import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ALL_LESSONS, FIRST_LESSON_ID, findLesson } from "@/content";
import { formatNumber, resolveCompute } from "@/content/compute";
import { LessonPlayer } from "@/components/learn/LessonPlayer";
import type { CalcInfo } from "@/components/learn/QuestionView";
import { Kernel } from "@/components/kernel/Kernel";
import { getSession } from "@/lib/session";
import { getUserState } from "@/lib/stats";

export async function generateMetadata({ params }: PageProps<"/belajar/[lessonId]">): Promise<Metadata> {
  const { lessonId } = await params;
  const f = findLesson(lessonId);
  return { title: f ? f.lesson.title : "Pelajaran" };
}

export default async function LessonPage({ params }: PageProps<"/belajar/[lessonId]">) {
  const { lessonId } = await params;
  const found = findLesson(lessonId);
  if (!found) notFound();
  const { unit, lesson } = found;

  const session = await getSession();
  const state = session ? await getUserState(session.user.id) : null;

  // Tamu hanya boleh pelajaran pertama.
  if (!session && lesson.id !== FIRST_LESSON_ID) {
    return (
      <main className="wrap auth">
        <div className="card auth-card" style={{ textAlign: "center" }}>
          <Kernel expr="menyemangati" size={100} />
          <h1>Pelajaran ini terkunci</h1>
          <p className="muted" style={{ margin: "8px 0 16px" }}>Tamu hanya bisa mencoba pelajaran pertama. Buat akun gratis untuk membuka semuanya dan menyimpan kemajuan.</p>
          <div className="row center">
            <Link href="/daftar" className="btn">Daftar</Link>
            <Link href="/masuk" className="btn ghost">Masuk</Link>
            <Link href="/belajar" className="btn ghost">Kembali</Link>
          </div>
        </div>
      </main>
    );
  }

  // Pengguna masuk: pelajaran harus sudah terbuka (semua sebelumnya selesai) atau pernah diselesaikan.
  const practice = !!state?.completed[lesson.id];
  if (state && !practice) {
    const firstOpen = ALL_LESSONS.findIndex((x) => !state.completed[x.lesson.id]);
    if (found.index > firstOpen) {
      return (
        <main className="wrap auth">
          <div className="card auth-card" style={{ textAlign: "center" }}>
            <Kernel expr="berpikir" size={100} />
            <h1>Selesaikan pelajaran sebelumnya dulu</h1>
            <p className="muted" style={{ margin: "8px 0 16px" }}>Pelajaran dibuka berurutan supaya konsepnya nyambung.</p>
            <Link href={`/belajar/${ALL_LESSONS[firstOpen].lesson.id}`} className="btn">Ke pelajaran yang terbuka</Link>
          </div>
        </main>
      );
    }
  }

  const calc: Record<string, CalcInfo> = {};
  for (const q of lesson.questions) {
    if (q.type === "calc") {
      const value = resolveCompute(q.compute);
      calc[q.id] = { value, text: formatNumber(value, q.decimals ?? 2) };
    }
  }

  return (
    <LessonPlayer
      key={lesson.id}
      unit={{ id: unit.id, title: unit.title, accent: unit.accent }}
      lesson={lesson}
      calc={calc}
      loggedIn={!!session}
      hearts={state?.hearts ?? 5}
      nextHeartInMs={state?.nextHeartInMs ?? 0}
      practice={practice}
      nextLessonId={found.next}
    />
  );
}
