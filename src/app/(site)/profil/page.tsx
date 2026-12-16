import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BADGES } from "@/content/badges";
import { UNITS } from "@/content";
import { SettingsForm } from "@/components/site/SettingsForm";
import { SignOutButton } from "@/components/site/SignOutButton";
import { getSession } from "@/lib/session";
import { getUserState } from "@/lib/stats";
import { GuidedTour } from "@/components/site/GuidedTour";

export const metadata: Metadata = { title: "Profil" };

export default async function Profile() {
  const session = await getSession();
  if (!session) redirect("/masuk");
  const st = await getUserState(session.user.id);
  const earned = new Set(st.badges);

  return (
    <main className="wrap profile">
      <GuidedTour
        id="profile"
        steps={[
          { selector: ".prof-head", title: "Profil akun", text: "Di bagian ini Anda dapat melihat informasi akun dan keluar dari sesi." },
          { selector: ".stat-grid", title: "Statistik belajar", text: "Level, XP, streak, dan jumlah pelajaran selesai dirangkum di sini." },
          { selector: "[aria-labelledby=progres]", title: "Progres tiap unit", text: "Pantau berapa pelajaran yang sudah selesai di setiap unit." },
          { selector: "[aria-labelledby=atur]", title: "Atur pengalaman belajar", text: "Pilih seberapa sering Kernel memberi arahan, tema tampilan, dan efek suara." },
        ]}
      />
      <section className="card prof-head">
        <div className="avatar big" aria-hidden>{session.user.name.slice(0, 1).toUpperCase()}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1>{session.user.name}</h1>
          <p className="muted" style={{ overflowWrap: "anywhere" }}>{session.user.email}</p>
        </div>
        <SignOutButton />
      </section>

      <section className="stat-grid" aria-label="Statistik">
        <div className="card"><span className="muted sm">Level</span><b className="mono big">{st.level}</b><div className="pbar small"><i style={{ width: `${(st.levelInto / st.levelNeed) * 100}%` }} /></div></div>
        <div className="card"><span className="muted sm">Total XP</span><b className="mono big">{st.xp}</b></div>
        <div className="card"><span className="muted sm">Hari beruntun</span><b className="mono big">{st.streak}</b><span className="muted sm">terpanjang {st.longestStreak}</span></div>
        <div className="card"><span className="muted sm">Pelajaran selesai</span><b className="mono big">{Object.keys(st.completed).length}</b></div>
      </section>

      <section aria-labelledby="progres">
        <h2 id="progres" className="sec-title">Progres unit</h2>
        <div className="stack">
          {UNITS.map((u) => {
            const n = u.lessons.filter((l) => st.completed[l.id]).length;
            return (
              <div key={u.id} className="card unit-prog-row">
                <b>{u.title}</b>
                <div className="pbar small" style={{ ["--bar" as string]: `var(--p${u.accent})` }}><i style={{ width: `${(n / u.lessons.length) * 100}%`, background: `var(--p${u.accent})` }} /></div>
                <span className="mono sm">{n}/{u.lessons.length}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="lencana">
        <h2 id="lencana" className="sec-title">Lencana ({earned.size}/{BADGES.length})</h2>
        <ul className="badge-grid">
          {BADGES.map((b) => (
            <li key={b.id} className={`card badge${earned.has(b.id) ? "" : " off"}`}>
              <span className="badge-emoji" aria-hidden>{earned.has(b.id) ? b.emoji : "🔒"}</span>
              <b>{b.title}</b>
              <span className="muted sm">{b.desc}</span>
              <span className="sr-only">{earned.has(b.id) ? "Sudah didapat" : "Belum didapat"}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="atur">
        <h2 id="atur" className="sec-title">Pengaturan</h2>
        <div className="card"><SettingsForm /></div>
      </section>
    </main>
  );
}
