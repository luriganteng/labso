import Link from "next/link";
import { Kernel } from "@/components/kernel/Kernel";
import { UNITS } from "@/content";
import { SIM_META } from "@/components/sim/meta";
import { getSession } from "@/lib/session";
import { FirstVisitTour } from "@/components/site/FirstVisitTour";

export default async function Landing() {
  const session = await getSession();
  const lessons = UNITS.reduce((a, u) => a + u.lessons.length, 0);
  const questions = UNITS.reduce((a, u) => a + u.lessons.reduce((b, l) => b + l.questions.length, 0), 0);
  return (
    <main className="wrap landing">
      <FirstVisitTour />
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">Sistem Operasi, versi main-main serius</p>
          <h1>Belajar Sistem Operasi tanpa bikin ngantuk.</h1>
          <p className="lead">
            Materi disajikan dalam bagian singkat dengan kuis interaktif. Anda juga bisa mencoba konsep seperti penjadwalan, memori, dan disk melalui simulasi. Kernel, robot kecil kami, akan menemani Anda belajar.
          </p>
          <div className="row">
            <Link href="/belajar" className="btn big">{session ? "Lanjut belajar" : "Mulai belajar"}</Link>
            <Link href="/simulasi" className="btn big ghost">Coba simulasi</Link>
          </div>
          {!session && <p className="muted sm" style={{ marginTop: 10 }}>Tanpa akun pun bisa mencoba pelajaran pertama. Daftar untuk menyimpan XP dan membuka semuanya.</p>}
        </div>
        <div className="hero-art"><Kernel expr="semangat" size={220} /></div>
      </section>

      <section aria-labelledby="fitur">
        <h2 id="fitur" className="sec-title">Cara belajarnya</h2>
        <div className="feat-grid">
          <div className="card"><h3>Materi singkat</h3><p>Kartu pendek dengan analogi sehari-hari. Satu ide per kartu, tanpa tembok teks.</p></div>
          <div className="card"><h3>Kuis bergaya game</h3><p>Pilihan ganda, urutkan, pasangkan, dan soal hitung. Ada nyawa, XP, streak, dan lencana.</p></div>
          <div className="card"><h3>Simulasi interaktif</h3><p>Jalankan algoritma langkah demi langkah, ubah datanya, lihat hasilnya langsung.</p></div>
          <div className="card"><h3>Kernel, si pemandu</h3><p>Memberi petunjuk bertahap. Atur seberapa sering Kernel muncul melalui pengaturan profil.</p></div>
        </div>
      </section>

      <section aria-labelledby="jalur">
        <h2 id="jalur" className="sec-title">Isi jalur belajar</h2>
        <p className="muted" style={{ marginBottom: 14 }}>{UNITS.length} unit, {lessons} pelajaran, {questions} soal.</p>
        <ol className="unit-list">
          {UNITS.map((u, i) => (
            <li key={u.id} className="card unit-li" style={{ borderLeft: `6px solid var(--p${u.accent})` }}>
              <b>{i + 1}. {u.title}</b>
              <span className="muted sm">{u.blurb}</span>
              <span className="muted sm mono">{u.lessons.length} pelajaran</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="sims">
        <h2 id="sims" className="sec-title">Tujuh simulasi</h2>
        <div className="feat-grid">
          {SIM_META.map((s) => (
            <Link key={s.id} href={`/simulasi/${s.id}`} className="card linkcard"><h3>{s.title}</h3><p className="sm muted">{s.blurb}</p></Link>
          ))}
        </div>
      </section>
    </main>
  );
}
