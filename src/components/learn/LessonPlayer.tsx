"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Card, Lesson } from "@/content/types";
import { BADGE_MAP } from "@/content/badges";
import { KernelGuide } from "@/components/kernel/KernelGuide";
import { Kernel } from "@/components/kernel/Kernel";
import { useKernel } from "@/components/kernel/KernelProvider";
import { useApp } from "@/components/AppProvider";
import { HeartIcon, HeartsBar } from "@/components/Hearts";
import { CodeBlock, DataTable, RichText } from "@/components/RichText";
import { Sim } from "@/components/sim";
import { QuestionView, correctText, type CalcInfo, type CheckFn } from "./QuestionView";
import { scoreLesson } from "@/lib/game";
import { playSound } from "@/lib/sound";
import { GuidedTour } from "@/components/site/GuidedTour";

const guestLessonTour = [
  { selector: ".player-top", title: "Lihat posisi Anda", text: "Bar ini menunjukkan kemajuan kartu dan kuis. Dalam mode tamu, hasil sesi ini tidak disimpan." },
  { selector: ".player-main .lcard", title: "Baca satu konsep dulu", text: "Setiap kartu membahas satu ide, kadang dilengkapi analogi, istilah, atau simulasi kecil." },
  { selector: ".player-foot", title: "Lanjutkan ke kuis", text: "Gunakan tombol Lanjut untuk membaca kartu berikutnya. Setelah semua kartu, Anda akan mengerjakan kuis dan bisa meminta petunjuk Kernel." },
];

type Props = {
  unit: { id: string; title: string; accent: number };
  lesson: Lesson;
  calc: Record<string, CalcInfo>;
  loggedIn: boolean;
  hearts: number;
  nextHeartInMs: number;
  /** Pelajaran ini sudah pernah diselesaikan: mode latihan, tanpa kehilangan nyawa. */
  practice: boolean;
  nextLessonId: string | null;
};

type Result = {
  practice: boolean;
  xpGained: number;
  accuracy: number;
  stars: number;
  streak?: number;
  leveledUp?: boolean;
  level?: number;
  newBadges: string[];
  saved: boolean;
};

const GOOD = ["Mantap!", "Tepat sekali!", "Keren, lanjut!", "Betul!"];
const BAD = ["Belum tepat, tapi tenang.", "Hampir. Baca penjelasannya ya.", "Salah itu bagian dari belajar."];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

function CardView({ card }: { card: Card }) {
  return (
    <article className="lcard">
      <h2>{card.title}</h2>
      {card.body.map((p, i) => <p key={i}><RichText text={p} /></p>)}
      {card.table && <DataTable table={card.table} />}
      {card.code && <CodeBlock code={card.code} />}
      {card.analogy && (
        <aside className="analogy">
          <b>Analogi</b>
          <p><RichText text={card.analogy} /></p>
        </aside>
      )}
      {card.terms && card.terms.length > 0 && (
        <div className="terms" aria-label="Istilah penting">
          {card.terms.map((t) => <span key={t} className="term">{t}</span>)}
        </div>
      )}
      {card.sim && (
        <div className="sim-embed">
          <Sim sim={card.sim} embedded />
        </div>
      )}
    </article>
  );
}

export function LessonPlayer({ unit, lesson, calc, loggedIn, hearts: hearts0, nextHeartInMs, practice, nextLessonId }: Props) {
  const router = useRouter();
  const { settings } = useApp();
  const { say, setHints } = useKernel();
  const [phase, setPhase] = useState<"cards" | "quiz" | "result">("cards");
  const [ci, setCi] = useState(0);
  const [queue, setQueue] = useState<string[]>(() => lesson.questions.map((q) => q.id));
  const [pos, setPos] = useState(0);
  const [first, setFirst] = useState<Record<string, boolean>>({});
  const [checked, setChecked] = useState<null | { correct: boolean }>(null);
  const [hearts, setHearts] = useState(hearts0);
  const [nextIn, setNextIn] = useState(nextHeartInMs);
  const [ready, setReady] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const hintsUsed = useRef(0);
  const checkRef = useRef<CheckFn | null>(null);
  const qById = useMemo(() => new Map(lesson.questions.map((q) => [q.id, q])), [lesson]);
  const q = qById.get(queue[pos]);
  const card = lesson.cards[ci];
  const total = lesson.questions.length;
  const correctCount = Object.values(first).filter(Boolean).length;
  const noHearts = loggedIn && !practice && hearts <= 0;

  const report = useCallback((r: boolean, fn: CheckFn | null) => {
    checkRef.current = fn;
    setReady(r);
  }, []);

  // Kernel untuk kartu
  useEffect(() => {
    if (phase !== "cards") return;
    if (card.kernel) say(card.kernel.text, card.kernel.expr ?? "menunjuk", "tip");
    else if (ci === 0) say(`Pelajaran ini: ${lesson.blurb}`, "netral", "tip");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, ci]);

  // Petunjuk untuk soal
  useEffect(() => {
    if (phase !== "quiz" || !q) return;
    setHints(q.hints, () => {
      hintsUsed.current += 1;
    });
    if (pos === 0 && !checked) say("Waktunya kuis. Jika merasa kesulitan, silakan minta petunjuk. Bonus XP akan berkurang jika petunjuk digunakan.", "semangat", "tip");
    return () => setHints(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, q?.id]);

  const progress =
    phase === "cards"
      ? (ci / (lesson.cards.length + total)) * 100
      : phase === "quiz"
        ? ((lesson.cards.length + correctCount) / (lesson.cards.length + total)) * 100
        : 100;

  const exit = () => {
    if (!window.confirm("Keluar dari pelajaran? Kemajuan sesi ini tidak disimpan.")) return;
    router.push("/belajar");
  };

  function showResult(r: Result) {
    setResult(r);
    if (settings.soundOn) playSound("done");
    setPhase("result");
    setBusy(false);
  }

  /** Simpan hasil ke server. Kalau gagal atau belum masuk, hasil dihitung lokal saja. */
  async function finish(finalFirst: Record<string, boolean>) {
    const correctFirst = Object.values(finalFirst).filter(Boolean).length;
    setBusy(true);
    setSaveError(false);
    if (loggedIn) {
      try {
        const res = await fetch("/api/complete", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ lessonId: lesson.id, correctFirst, hintsUsed: hintsUsed.current }),
        });
        if (!res.ok) throw new Error(String(res.status));
        showResult({ ...(await res.json()), saved: true });
        router.refresh();
        return;
      } catch {
        setSaveError(true);
      }
    }
    const sc = scoreLesson({ total, correctFirst, hintsUsed: hintsUsed.current, practice });
    showResult({ practice, xpGained: sc.xp, accuracy: sc.accuracy, stars: sc.stars, newBadges: [], saved: false });
  }

  async function onCheck() {
    if (!q || !checkRef.current || checked || busy) return;
    const ok = checkRef.current();
    const isFirst = !(q.id in first);
    const nextFirst = isFirst ? { ...first, [q.id]: ok } : first;
    if (isFirst) setFirst(nextFirst);
    setChecked({ correct: ok });
    if (settings.soundOn) playSound(ok ? "ok" : "bad");
    say(ok ? pick(GOOD) : pick(BAD), ok ? (isFirst ? "semangat" : "senang") : "menyemangati");
    if (!ok) setQueue((qq) => [...qq, q.id]);
    if (loggedIn) {
      try {
        const res = await fetch("/api/answer", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ lessonId: lesson.id, questionId: q.id, correct: ok, first: isFirst, practice }),
        });
        if (res.ok) {
          const d = await res.json();
          setHearts(d.hearts);
          setNextIn(d.nextHeartInMs);
        }
      } catch {
        /* jaringan putus: lanjut tanpa menyimpan jawaban ini */
      }
    }
  }

  function onContinue() {
    if (!checked) return;
    setChecked(null);
    setReady(false);
    checkRef.current = null;
    if (pos + 1 >= queue.length) void finish(first);
    else setPos(pos + 1);
  }

  // Enter = tombol utama
  const primaryRef = useRef<() => void>(() => {});
  useEffect(() => {
    primaryRef.current = () => {
      if (phase === "cards") {
        if (ci + 1 < lesson.cards.length) setCi(ci + 1);
        else {
          setPhase("quiz");
          setPos(0);
        }
      } else if (phase === "quiz") {
        if (checked) onContinue();
        else if (ready) void onCheck();
      }
    };
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.isComposing) return;
      const t = e.target as HTMLElement;
      if (t && ["INPUT", "SELECT", "TEXTAREA", "BUTTON", "A"].includes(t.tagName)) return;
      e.preventDefault();
      primaryRef.current();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  /* ---------- Layar-layar ---------- */

  if (phase === "result" && result) {
    const face = result.stars === 3 ? "semangat" : result.stars === 2 ? "senang" : "menyemangati";
    return (
      <div className="player">
        <div className="end-screen">
          <Kernel expr={face} size={130} />
          <h1>{result.practice ? "Latihan selesai" : "Pelajaran selesai"}</h1>
          <div className="stars" aria-label={`${result.stars} dari 3 bintang`}>
            {[1, 2, 3].map((n) => <span key={n} className={n <= result.stars ? "on" : ""}>★</span>)}
          </div>
          <div className="stat center-stat">
            <div><b>{result.accuracy}%</b><span>akurasi jawaban pertama</span></div>
            <div><b>+{result.xpGained}</b><span>XP</span></div>
            {result.streak !== undefined && <div><b>{result.streak}</b><span>hari beruntun</span></div>}
          </div>
          {result.leveledUp && <p className="pill ok">Naik ke level {result.level}!</p>}
          {result.newBadges.length > 0 && (
            <div className="newbadges">
              {result.newBadges.map((b) => (
                <div key={b} className="badge-pop"><span aria-hidden>{BADGE_MAP[b]?.emoji}</span><b>{BADGE_MAP[b]?.title ?? b}</b></div>
              ))}
            </div>
          )}
          {!result.saved && (
            <div className="note" style={{ maxWidth: 420 }}>
              {loggedIn && saveError
                ? "Koneksi bermasalah, hasil ini belum tersimpan. Coba selesaikan lagi nanti."
                : <>Anda belum masuk, jadi hasil ini tidak tersimpan. <Link href="/daftar"><b>Buat akun gratis</b></Link> untuk menyimpan XP dan membuka semua pelajaran.</>}
            </div>
          )}
          <div className="row center">
            {nextLessonId && loggedIn && <Link className="btn" href={`/belajar/${nextLessonId}`}>Pelajaran berikutnya</Link>}
            {!loggedIn && <Link className="btn" href="/daftar">Daftar untuk lanjut</Link>}
            <Link className={`btn ${loggedIn && !nextLessonId ? "" : "ghost"}`} href="/belajar">Kembali ke jalur</Link>
          </div>
        </div>
      </div>
    );
  }

  const isQuiz = phase === "quiz" && !!q;
  const lastCard = ci + 1 >= lesson.cards.length;

  return (
    <div className="player" data-accent={unit.accent}>
      <GuidedTour id={loggedIn ? "account-lesson" : "guest-lesson"} steps={guestLessonTour} />
      <header className="player-top">
        <button type="button" className="icon-btn" onClick={exit} aria-label="Keluar dari pelajaran">✕</button>
        <div className="pbar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} aria-label="Kemajuan pelajaran">
          <i style={{ width: `${progress}%` }} />
        </div>
        {loggedIn ? <HeartsBar hearts={hearts} nextInMs={nextIn} /> : <span className="muted sm">Tamu</span>}
      </header>

      <main className="player-main">
        {phase === "cards" ? (
          <>
            <p className="eyebrow">{unit.title} · {lesson.title} · Kartu {ci + 1}/{lesson.cards.length}</p>
            <CardView key={ci} card={card} />
          </>
        ) : isQuiz ? (
          <>
            <p className="eyebrow">
              Soal {Math.min(Object.keys(first).length + (q.id in first ? 0 : 1), total)} dari {total}
              {practice && " · latihan, tanpa kehilangan nyawa"}
              {noHearts && " · nyawa habis, lanjut santai (XP separuh)"}
              {queue.length > total && pos >= total && " · mengulang soal yang salah"}
            </p>
            <QuestionView q={q} calc={calc[q.id]} locked={!!checked} report={report} onSubmit={() => (checked ? onContinue() : void onCheck())} />
          </>
        ) : null}
      </main>

      <footer className={`player-foot${checked ? (checked.correct ? " ok" : " bad") : ""}`}>
        <div className="foot-inner">
          <KernelGuide compact />
          {checked && q && (
            <div className="feedback" role="status">
              <b>{checked.correct ? "Benar!" : "Belum tepat"}</b>
              {!checked.correct && <p><span className="muted">Jawaban benar: </span><RichText text={correctText(q, calc[q.id])} /></p>}
              <p><RichText text={q.explanation.replace("{ans}", calc[q.id]?.text ?? "")} /></p>
              {!checked.correct && <p className="muted sm">Soal ini muncul lagi di akhir.</p>}
            </div>
          )}
          <div className="foot-actions">
            {phase === "cards" ? (
              <>
                {ci > 0 && <button type="button" className="btn ghost" onClick={() => setCi(ci - 1)}>Kembali</button>}
                <button type="button" className="btn big" onClick={() => primaryRef.current()}>
                  {lastCard ? "Mulai kuis" : "Lanjut"}
                </button>
              </>
            ) : checked ? (
              <button type="button" className={`btn big ${checked.correct ? "" : "danger"}`} onClick={onContinue} disabled={busy}>
                {busy ? "Menyimpan…" : "Lanjut"}
              </button>
            ) : (
              <button type="button" className="btn big" disabled={!ready || busy} onClick={() => void onCheck()}>Periksa</button>
            )}
          </div>
        </div>
      </footer>
      {loggedIn && hearts <= 1 && phase === "quiz" && !practice && !checked && (
        <p className="heart-warn" role="status"><HeartIcon size={16} /> Nyawa tinggal {hearts}. Hati-hati.</p>
      )}
    </div>
  );
}
