import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findQuestion, allQuestionIds } from "@/content";
import { RichText } from "@/components/RichText";
import { getSession, isAdminEmail } from "@/lib/session";
import { questionStats, userCount } from "@/lib/stats";

export const metadata: Metadata = { title: "Admin" };

export default async function Admin() {
  const session = await getSession();
  if (!session || !isAdminEmail(session.user.email)) notFound();
  const [stats, users] = await Promise.all([questionStats(), userCount()]);
  const by = new Map(stats.map((s) => [s.questionId, s]));
  const rows = allQuestionIds()
    .map((id) => {
      const info = findQuestion(id)!;
      const s = by.get(id);
      const total = s?.total ?? 0;
      const wrong = s?.wrong ?? 0;
      return { id, info, total, wrong, rate: total ? wrong / total : -1 };
    })
    .sort((a, b) => b.rate - a.rate || b.total - a.total);
  const totalAttempts = stats.reduce((a, s) => a + s.total, 0);

  return (
    <main className="wrap">
      <h1>Statistik soal</h1>
      <p className="muted" style={{ marginBottom: 14 }}>Hanya jawaban pertama per soal yang dihitung. Soal yang sering salah mungkin ambigu atau materinya perlu diperjelas.</p>
      <div className="stat-grid">
        <div className="card"><span className="muted sm">Pengguna</span><b className="mono big">{users}</b></div>
        <div className="card"><span className="muted sm">Jawaban tercatat</span><b className="mono big">{totalAttempts}</b></div>
        <div className="card"><span className="muted sm">Soal</span><b className="mono big">{rows.length}</b></div>
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        {totalAttempts === 0 ? (
          <p className="muted">Belum ada jawaban. Statistik muncul setelah pengguna masuk dan mengerjakan kuis.</p>
        ) : (
          <div className="tblwrap">
            <table className="tbl">
              <thead><tr><th>Soal</th><th>Pelajaran</th><th className="r">Percobaan</th><th className="r">Salah</th><th className="r">% salah</th></tr></thead>
              <tbody>
                {rows.filter((r) => r.total > 0).map((r) => (
                  <tr key={r.id}>
                    <td style={{ maxWidth: 420 }}><span className="mono sm muted">{r.id}</span><br /><RichText text={r.info.q.prompt} /></td>
                    <td className="mono sm">{r.info.lessonId}</td>
                    <td className="r mono">{r.total}</td>
                    <td className="r mono">{r.wrong}</td>
                    <td className="r mono"><b style={{ color: r.rate >= 0.5 ? "var(--bad)" : r.rate >= 0.3 ? "var(--warn)" : "inherit" }}>{Math.round(r.rate * 100)}%</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
