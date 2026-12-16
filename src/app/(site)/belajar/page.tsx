import type { Metadata } from "next";
import Link from "next/link";
import { ALL_LESSONS, FIRST_LESSON_ID, UNITS } from "@/content";
import { Kernel } from "@/components/kernel/Kernel";
import { getSession } from "@/lib/session";
import { getUserState } from "@/lib/stats";
import { GuidedTour } from "@/components/site/GuidedTour";

export const metadata: Metadata = { title: "Jalur belajar" };

export default async function Path() {
  const session = await getSession();
  const state = session ? await getUserState(session.user.id) : null;
  const done = state?.completed ?? {};
  const firstOpen = ALL_LESSONS.findIndex((x) => !done[x.lesson.id]);
  const currentIdx = session ? (firstOpen === -1 ? ALL_LESSONS.length : firstOpen) : 0;
  const idxOf = new Map(ALL_LESSONS.map((x, i) => [x.lesson.id, i]));
  const doneCount = Object.keys(done).length;

  return (
    <main className="wrap path-page">
      <GuidedTour
        id={session ? "learning-path-account" : "learning-path-guest"}
        steps={[
          { selector: ".path-top", title: "Jalur belajar Anda", text: "Bagian ini menunjukkan progres pelajaran. Setelah masuk, progres dan XP Anda tersimpan di akun." },
          { selector: ".unit-banner", title: "Materi dibagi per unit", text: "Setiap unit berisi beberapa pelajaran dengan topik Sistem Operasi yang berbeda." },
          { selector: ".nodes", title: "Pilih pelajaran", text: "Pilih pelajaran yang terbuka untuk mulai belajar. Pelajaran berikutnya akan terbuka setelah Anda menyelesaikan pelajaran sebelumnya." },
        ]}
      />
      <div className="path-top">
        <div>
          <h1>Jalur belajar</h1>
          <p className="muted">
            {session ? `${doneCount} dari ${ALL_LESSONS.length} pelajaran selesai.` : "Mode tamu: hanya pelajaran pertama yang terbuka dan hasil tidak tersimpan."}
          </p>
        </div>
        {state && (
          <div className="level-card" aria-label={`Level ${state.level}`}>
            <b>Level {state.level}</b>
            <div className="pbar small"><i style={{ width: `${(state.levelInto / state.levelNeed) * 100}%` }} /></div>
            <span className="muted sm mono">{state.levelInto}/{state.levelNeed} XP</span>
          </div>
        )}
      </div>

      {!session && (
        <div className="note guest-note">
          <Kernel expr="menunjuk" size={44} decorative />
          <span>Mau menyimpan XP, streak, dan membuka semua unit? <Link href="/daftar"><b>Buat akun gratis</b></Link> atau <Link href="/masuk"><b>masuk</b></Link>.</span>
        </div>
      )}

      {UNITS.map((u, ui) => {
        const n = u.lessons.filter((l) => done[l.id]).length;
        return (
          <section key={u.id} className="unit" aria-labelledby={`u-${u.id}`}>
            <div className="unit-banner" style={{ background: `var(--p${u.accent})` }}>
              <div>
                <p className="unit-no">Unit {ui + 1} · {u.minggu}</p>
                <h2 id={`u-${u.id}`}>{u.title}</h2>
                <p>{u.blurb}</p>
              </div>
              <span className="unit-prog mono">{n}/{u.lessons.length}</span>
            </div>
            <ol className="nodes">
              {u.lessons.map((l, li) => {
                const gi = idxOf.get(l.id)!;
                const isDone = !!done[l.id];
                const isCurrent = session ? gi === currentIdx : l.id === FIRST_LESSON_ID;
                const open = session ? gi <= currentIdx : l.id === FIRST_LESSON_ID;
                const offset = [0, 46, 74, 46, 0, -46, -74, -46][li % 8];
                const stars = done[l.id]?.stars ?? 0;
                const inner = (
                  <>
                    <span className={`node-btn${isDone ? " done" : ""}${isCurrent ? " current" : ""}${!open ? " locked" : ""}`} style={{ ["--c" as string]: `var(--p${u.accent})` }}>
                      {!open ? "🔒" : isDone ? "✓" : l.kind === "simulasi" ? "🧪" : li + 1}
                    </span>
                    <span className="node-label">
                      <b>{l.title}</b>
                      <span className="muted sm">{l.blurb}</span>
                      {isDone && <span className="stars-sm" aria-label={`${stars} bintang`}>{"★".repeat(stars)}{"☆".repeat(3 - stars)}</span>}
                      {l.kind === "simulasi" && <span className="pill warn">Simulasi</span>}
                    </span>
                  </>
                );
                return (
                  <li key={l.id} className="node-row" style={{ transform: `translateX(${offset}px)` }}>
                    {isCurrent && <span className="node-kernel"><Kernel expr="menunjuk" size={52} decorative /></span>}
                    {open ? (
                      <Link href={`/belajar/${l.id}`} className="node-link" aria-label={`${l.title}${isDone ? ", selesai" : isCurrent ? ", lanjutkan" : ""}`}>{inner}</Link>
                    ) : (
                      <span className="node-link disabled" aria-disabled="true" aria-label={`${l.title}, terkunci`}>{inner}</span>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </main>
  );
}
