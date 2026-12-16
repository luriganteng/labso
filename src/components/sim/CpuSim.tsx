"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { schedule, type SchedAlgo } from "@/lib/sim/algo";
import { useKernel } from "@/components/kernel/KernelProvider";
import { Card, Chip, HwFrame, Pill, PC, SimProps, Stepper, fmt, num, pidIndex } from "./common";

const ALGOS: [SchedAlgo, string][] = [
  ["FCFS", "FCFS (First Come First Served)"],
  ["SJF", "SJF (non-preemptive)"],
  ["SRTF", "SRTF (SJF preemptive)"],
  ["PRIO", "Priority (non-preemptive)"],
  ["PRIOP", "Priority (preemptive)"],
  ["RR", "Round Robin"],
];
const INFO: Record<SchedAlgo, string> = {
  FCFS: "FCFS: yang datang lebih dulu dilayani lebih dulu. Sederhana, tapi proses pendek bisa menunggu lama di belakang proses panjang (convoy effect).",
  SJF: "SJF non-preemptive: begitu CPU bebas, pilih proses dengan burst paling pendek. Rata-rata waiting time paling kecil, tapi proses panjang bisa kelaparan.",
  SRTF: "SRTF adalah SJF yang preemptive: setiap saat jalankan proses dengan sisa burst terkecil, jadi proses baru yang lebih pendek bisa menyela.",
  PRIO: "Priority non-preemptive: angka prioritas kecil dianggap lebih penting. Proses berprioritas rendah bisa kelaparan; solusinya aging.",
  PRIOP: "Priority preemptive: proses baru yang prioritasnya lebih tinggi langsung menyela CPU.",
  RR: "Round Robin: tiap proses dapat jatah waktu (quantum), lalu pindah ke belakang antrian. Adil, tapi quantum yang terlalu kecil membuat context switch kebanyakan.",
};
type P = { a: number; b: number; pr: number };
const PRE: Record<string, { n: string; algo: SchedAlgo; q: number; p: [number, number, number][] }> = {
  fcfs: { n: "FCFS: contoh buku (Silberschatz)", algo: "FCFS", q: 4, p: [[0, 24, 1], [0, 3, 2], [0, 3, 3]] },
  sjf: { n: "SJF: proses pendek duluan", algo: "SJF", q: 4, p: [[0, 6, 1], [0, 8, 2], [0, 7, 3], [0, 3, 4]] },
  srtf: { n: "SRTF: proses menyela", algo: "SRTF", q: 4, p: [[0, 8, 1], [1, 4, 2], [2, 9, 3], [3, 5, 4]] },
  prio: { n: "Priority: angka kecil lebih penting", algo: "PRIO", q: 4, p: [[0, 10, 3], [0, 1, 1], [0, 2, 4], [0, 1, 5], [0, 5, 2]] },
  rr: { n: "Round Robin, quantum 4", algo: "RR", q: 4, p: [[0, 24, 1], [0, 3, 2], [0, 3, 3]] },
};

export function CpuSim({ preset, embedded }: SimProps) {
  const { say, setHints } = useKernel();
  const init = PRE[preset ?? "fcfs"] ?? PRE.fcfs;
  const [presetKey, setPresetKey] = useState(PRE[preset ?? "fcfs"] ? (preset ?? "fcfs") : "fcfs");
  const [algo, setAlgo] = useState<SchedAlgo>(init.algo);
  const [quantum, setQuantum] = useState(init.q);
  const [procs, setProcs] = useState<P[]>(init.p.map(([a, b, pr]) => ({ a, b, pr })));
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [guess, setGuess] = useState("");
  const [verdict, setVerdict] = useState<null | "ok" | "bad" | "empty">(null);

  const res = useMemo(
    () =>
      schedule(
        procs.map((p, i) => ({
          pid: "P" + (i + 1),
          arrival: Math.max(0, Math.round(p.a) || 0),
          burst: Math.max(1, Math.round(p.b) || 1),
          priority: Math.round(p.pr) || 1,
        })),
        algo,
        quantum,
      ),
    [procs, algo, quantum],
  );
  const compare = useMemo(() => {
    const ps = procs.map((p, i) => ({
      pid: "P" + (i + 1),
      arrival: Math.max(0, Math.round(p.a) || 0),
      burst: Math.max(1, Math.round(p.b) || 1),
      priority: Math.round(p.pr) || 1,
    }));
    const rows = ALGOS.map(([a, label]) => ({ a, label, r: schedule(ps, a, quantum) }));
    const best = Math.min(...rows.map((x) => x.r.avg.wt));
    return { rows, best };
  }, [procs, quantum]);
  const T = res.total;
  const tt = Math.min(t, T);
  const resRef = useRef(res);
  const tRef = useRef(0);
  useEffect(() => {
    tRef.current = tt;
    resRef.current = res;
  });

  useEffect(() => {
    say(INFO[algo] + " Tekan Langkah atau Putar.", "menunjuk", "tip");
    setHints([
      "Bandingkan FCFS dan SJF pada data yang sama. Lihat siapa yang menunggu paling lama.",
      "Waiting time = selesai - datang - burst. Rata-rata dihitung dari semua proses. Coba juga Round Robin dengan quantum berbeda.",
    ]);
    return () => setHints(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function advance(to: number) {
    const r = resRef.current;
    const tk = r.ticks[to - 1];
    const fin = tk?.run ? r.stats.find((s) => s.pid === tk.run && s.finish === to) : null;
    if (to >= r.total)
      say(`Selesai di t=${to}. Rata-rata waiting time ${fmt(r.avg.wt)}, turnaround ${fmt(r.avg.tat)}, dengan ${r.switches} kali context switch.`, "senang");
    else if (tk)
      say(
        tk.run
          ? `t=${to}: ${tk.run} memakai CPU.${fin ? ` ${tk.run} selesai.` : ""} Antrian siap: ${tk.queue.join(", ") || "kosong"}.`
          : `t=${to}: CPU menganggur karena belum ada proses yang datang.`,
        fin ? "semangat" : "netral",
      );
  }

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      const total = resRef.current.total;
      const cur = tRef.current;
      if (cur >= total) {
        setPlaying(false);
        return;
      }
      const nx = cur + 1;
      tRef.current = nx;
      setT(nx);
      advance(nx);
      if (nx >= total) setPlaying(false);
    }, 700 / speed);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, speed]);

  const changed = (intro: boolean, a: SchedAlgo = algo) => {
    setPlaying(false);
    setT(0);
    setVerdict(null);
    if (intro) say(INFO[a], "netral", "tip");
  };
  const step = () => {
    if (tt >= T) return;
    setT(tt + 1);
    advance(tt + 1);
  };
  const tk = res.ticks[tt - 1];
  const edit = (i: number, k: keyof P, v: string) => {
    setProcs((ps) => ps.map((p, j) => (j === i ? { ...p, [k]: num(v) } : p)));
    setPresetKey("");
    changed(false);
  };
  const marks = [...new Set([0, ...res.segments.map((s) => s.end)])].filter((m) => m <= tt);
  let lastPos = -9;

  const check = () => {
    const v = parseFloat(guess);
    if (!Number.isFinite(v)) return setVerdict("empty");
    if (Math.abs(v - res.avg.wt) < 0.02) {
      setVerdict("ok");
      say(`Tepat! Rata-rata waiting time ${fmt(res.avg.wt)}. Jalankan simulasinya untuk melihat kenapa.`, "semangat");
    } else {
      setVerdict("bad");
      say("Belum pas. Jumlahkan waiting time tiap proses (selesai - datang - burst), lalu bagi jumlah proses. Jalankan simulasinya kalau mau membandingkan.", "menyemangati");
    }
  };

  return (
    <div className={`grid2${embedded ? " embedded" : ""}`}>
      <div className="stack">
        <Card title="Pengaturan">
          <label className="fld">
            Contoh soal
            <select
              value={presetKey}
              onChange={(e) => {
                const p = PRE[e.target.value];
                setPresetKey(e.target.value);
                if (!p) return;
                setAlgo(p.algo);
                setQuantum(p.q);
                setProcs(p.p.map(([a, b, pr]) => ({ a, b, pr })));
                changed(true, p.algo);
              }}
            >
              <option value="">Atur sendiri</option>
              {Object.entries(PRE).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.n}
                </option>
              ))}
            </select>
          </label>
          <label className="fld">
            Algoritma
            <select
              value={algo}
              onChange={(e) => {
                const a = e.target.value as SchedAlgo;
                setAlgo(a);
                setPresetKey("");
                changed(true, a);
              }}
            >
              {ALGOS.map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          {algo === "RR" && (
            <label className="fld">
              Time quantum
              <input
                type="number"
                min={1}
                max={20}
                value={quantum}
                onChange={(e) => {
                  setQuantum(Math.max(1, Math.min(20, Math.round(num(e.target.value, 1)))));
                  changed(false);
                }}
              />
            </label>
          )}
        </Card>
        <Card title="Proses">
          <div className="tblwrap">
            <table className="tbl">
              <thead>
                <tr><th>PID</th><th>Datang</th><th>Burst</th><th>Prio</th></tr>
              </thead>
              <tbody>
                {procs.map((p, i) => (
                  <tr key={i}>
                    <td><Chip i={i}>P{i + 1}</Chip></td>
                    <td><input type="number" min={0} max={30} value={p.a} aria-label={`Waktu datang P${i + 1}`} onChange={(e) => edit(i, "a", e.target.value)} /></td>
                    <td><input type="number" min={1} max={30} value={p.b} aria-label={`Burst P${i + 1}`} onChange={(e) => edit(i, "b", e.target.value)} /></td>
                    <td><input type="number" min={1} max={9} value={p.pr} aria-label={`Prioritas P${i + 1}`} onChange={(e) => edit(i, "pr", e.target.value)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn ghost sm" type="button" disabled={procs.length >= 8} onClick={() => { setProcs([...procs, { a: 0, b: 3, pr: procs.length + 1 }]); setPresetKey(""); changed(false); }}>
              Tambah proses
            </button>
            <button className="btn ghost sm" type="button" disabled={procs.length <= 1} onClick={() => { setProcs(procs.slice(0, -1)); setPresetKey(""); changed(false); }}>
              Hapus terakhir
            </button>
          </div>
          <p className="muted sm" style={{ marginTop: 8 }}>Priority: angka kecil = prioritas tinggi. Maksimal 8 proses.</p>
        </Card>
      </div>
      <div className="stack">
        <Card title="Prosesor (CPU) sedang bekerja">
          {(() => {
            const activePid = tk?.run ?? null;
            const activeColor = activePid ? PC(pidIndex(activePid)) : "var(--muted)";
            const finishedCount = res.stats.filter((s) => s.finish <= tt).length;
            const waitingQueue = tk?.queue ?? [];
            return (
              <HwFrame
                device={`CPU · ${algo} · t=${tt}/${T}`}
                led={activePid ? "ok" : tt === 0 ? "idle" : "warn"}
                pulse={!!activePid && tt < T}
                captionLeft={activePid ? `Eksekusi: ${activePid} · Antrian: ${waitingQueue.length}` : "CPU idle · Antrian kosong"}
                captionRight={`${finishedCount}/${res.stats.length} selesai`}
                statusText={
                  tt === 0
                    ? "CPU siap di t=0. Tekan Langkah atau Putar untuk melihat proses masuk ke inti CPU."
                    : tt >= T
                      ? `Semua ${res.stats.length} proses selesai dieksekusi oleh CPU.`
                      : activePid
                        ? `CPU sedang mengeksekusi ${activePid} di unit ALU & Register`
                        : "CPU menganggur (idle), menunggu proses tiba di Ready Queue"
                }
              >
                <svg className="hw-svg" viewBox="0 0 520 144" role="img" aria-label={`Ilustrasi CPU: ${activePid ? `menjalankan ${activePid}` : "idle"} pada t=${tt}`}>
                  {/* RAM / Ready Queue */}
                  <rect x="10" y="22" width="136" height="100" rx="12" className={`hw-chip-box${waitingQueue.length ? " active" : ""}`} />
                  <text x="78" y="42" textAnchor="middle" className="hw-lbl">RAM (Ready Queue)</text>
                  <text x="78" y="57" textAnchor="middle" className="hw-sub">{waitingQueue.length ? `${waitingQueue.length} proses antri` : "antrian kosong"}</text>
                  {waitingQueue.slice(0, 4).map((pid, idx) => (
                    <g key={pid} transform={`translate(${24 + idx * 28}, 72)`}>
                      <rect width="24" height="22" rx="6" fill={PC(pidIndex(pid))} />
                      <text x="12" y="15" textAnchor="middle" fill="#fff" style={{ font: "600 10px var(--f-mono)" }}>{pid}</text>
                    </g>
                  ))}
                  {waitingQueue.length > 4 && (
                    <text x="78" y="112" textAnchor="middle" className="hw-sub">+{waitingQueue.length - 4} lainnya</text>
                  )}

                  {/* System Bus: RAM -> CPU */}
                  <path d="M148 72 H194" className={`hw-bus${activePid ? " active" : ""}`} />
                  <text x="171" y="64" textAnchor="middle" className="hw-sub">dispatch</text>

                  {/* CPU Chip with Pins */}
                  {Array.from({ length: 6 }, (_, i) => (
                    <g key={i}>
                      <rect x={212 + i * 18} y="10" width="8" height="10" rx="2" fill="var(--muted)" opacity="0.55" />
                      <rect x={212 + i * 18} y="124" width="8" height="10" rx="2" fill="var(--muted)" opacity="0.55" />
                    </g>
                  ))}
                  <rect x="196" y="20" width="132" height="104" rx="14" className={`hw-chip-box${activePid ? " ok" : ""}`} />
                  <text x="262" y="39" textAnchor="middle" className="hw-lbl">CPU CORE</text>
                  <rect x="212" y="48" width="100" height="44" rx="10" fill={activePid ? activeColor : "var(--surface2)"} stroke={activePid ? "none" : "var(--line)"} />
                  <text x="262" y="75" textAnchor="middle" fill={activePid ? "#fff" : "var(--muted)"} style={{ font: "700 17px var(--f-mono)" }}>
                    {activePid ?? (tt === 0 ? "SIAP" : "IDLE")}
                  </text>
                  <text x="262" y="110" textAnchor="middle" className="hw-sub">
                    {activePid ? "ALU · REG AKTIF" : "ALU MENGANGGUR"}
                  </text>

                  {/* Bus: CPU -> Done */}
                  <path d="M330 72 H374" className={`hw-bus${finishedCount > 0 ? " ok" : ""}`} />
                  <text x="352" y="64" textAnchor="middle" className="hw-sub">exit</text>

                  {/* Terminated / Selesai */}
                  <rect x="376" y="22" width="134" height="100" rx="12" className={`hw-chip-box${finishedCount === res.stats.length ? " ok" : ""}`} />
                  <text x="443" y="42" textAnchor="middle" className="hw-lbl">Selesai (Exit)</text>
                  <text x="443" y="80" textAnchor="middle" style={{ fill: "var(--ink)", font: "700 22px var(--f-mono)" }}>{finishedCount}/{res.stats.length}</text>
                  <text x="443" y="102" textAnchor="middle" className="hw-sub">proses tuntas</text>
                </svg>
              </HwFrame>
            );
          })()}
        </Card>
        <Card title="Gantt chart">
          <div className="stat" style={{ marginBottom: 10 }}>
            <div><b>{tt}</b><span>waktu (t)</span></div>
            <div><b>{!tk ? "-" : tk.run || "idle"}</b><span>sedang di CPU</span></div>
          </div>
          <div className="sm muted" style={{ marginBottom: 4 }}>Antrian siap</div>
          <div className="queue">
            {tk && tk.queue.length ? tk.queue.map((id) => <Chip key={id} i={pidIndex(id)}>{id}</Chip>) : <span className="muted sm">{tt ? "kosong" : "belum mulai"}</span>}
          </div>
          <div className="gantt" style={{ marginTop: 12 }}>
            {res.segments.filter((s) => s.start < tt).map((s, i) => {
              const e = Math.min(s.end, tt);
              return (
                <div key={i} className={`bar${s.run ? "" : " idle"}`} style={{ left: `${(s.start / T) * 100}%`, width: `${((e - s.start) / T) * 100}%`, ...(s.run ? { background: PC(pidIndex(s.run)) } : {}) }}>
                  {s.run || "idle"}
                </div>
              );
            })}
            <div className="cursor" style={{ left: `${(tt / T) * 100}%` }} />
          </div>
          <div className="ruler">
            {marks.map((m) => {
              const pos = (m / T) * 100;
              if (pos - lastPos < 5 && m !== tt && m !== T) return null;
              lastPos = pos;
              return <span key={m} style={{ left: `${pos}%` }}>{m}</span>;
            })}
          </div>
          <div style={{ marginTop: 12 }}>
            <Stepper
              onStep={step}
              playing={playing}
              onPlay={() => {
                if (playing) return setPlaying(false);
                if (tt >= T) setT(0);
                setPlaying(true);
              }}
              onAll={() => { setPlaying(false); setT(T); say(`Langsung selesai. Rata-rata waiting time ${fmt(res.avg.wt)}.`, "senang"); }}
              onReset={() => { changed(false); say(INFO[algo] + " Tekan Langkah atau Putar.", "menunjuk", "tip"); }}
            />
          </div>
          <label className="row sm muted" style={{ marginTop: 8 }}>
            Kecepatan
            <select value={speed} onChange={(e) => setSpeed(num(e.target.value, 1))} style={{ width: "auto" }}>
              <option value={0.5}>Pelan</option>
              <option value={1}>Normal</option>
              <option value={2.5}>Cepat</option>
            </select>
          </label>
        </Card>
        <Card title="Hasil per proses">
          <div className="tblwrap">
            <table className="tbl">
              <thead>
                <tr><th>PID</th><th className="r">Datang</th><th className="r">Burst</th><th className="r">Selesai</th><th className="r">Turnaround</th><th className="r">Waiting</th></tr>
              </thead>
              <tbody>
                {res.stats.map((s) => {
                  const d = s.finish <= tt;
                  return (
                    <tr key={s.pid}>
                      <td><Chip i={pidIndex(s.pid)}>{s.pid}</Chip></td>
                      <td className="r mono">{s.arrival}</td>
                      <td className="r mono">{s.burst}</td>
                      <td className="r mono">{d ? s.finish : "·"}</td>
                      <td className="r mono">{d ? s.tat : "·"}</td>
                      <td className="r mono">{d ? s.wt : "·"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="stat" style={{ marginTop: 10 }}>
            {tt >= T ? (
              <>
                <div><b>{fmt(res.avg.wt)}</b><span>rata-rata waiting</span></div>
                <div><b>{fmt(res.avg.tat)}</b><span>rata-rata turnaround</span></div>
                <div><b>{res.switches}</b><span>context switch</span></div>
              </>
            ) : (
              <span className="muted sm">Rata-rata muncul setelah semua proses selesai.</span>
            )}
          </div>
        </Card>
        <Card title="Bandingkan semua algoritma">
          <p className="sm muted" style={{ marginBottom: 8 }}>Data proses yang sama dijalankan dengan tiap algoritma{`, quantum RR = ${quantum}`}. Yang terbaik untuk rata-rata waiting ditandai.</p>
          <div className="tblwrap">
            <table className="tbl">
              <thead><tr><th>Algoritma</th><th className="r">Waiting</th><th className="r">Turnaround</th><th className="r">Context switch</th></tr></thead>
              <tbody>
                {compare.rows.map(({ a, label, r }) => {
                  const bestRow = Math.abs(r.avg.wt - compare.best) < 1e-9;
                  return (
                    <tr key={a} style={a === algo ? { background: "var(--accent-soft)" } : undefined}>
                      <td>{label.split(" (")[0]}{a === "SJF" || a === "PRIO" ? " (NP)" : a === "PRIOP" ? " (P)" : ""}</td>
                      <td className="r mono">{fmt(r.avg.wt)} {bestRow && <Pill kind="ok">terbaik</Pill>}</td>
                      <td className="r mono">{fmt(r.avg.tat)}</td>
                      <td className="r mono">{r.switches}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Tantangan">
          <p className="sm" style={{ marginBottom: 8 }}>Sebelum jalan sampai selesai: berapa rata-rata waiting time untuk data dan algoritma di atas?</p>
          <div className="row">
            <input type="number" step="0.01" placeholder="mis. 5.67" style={{ width: 130 }} value={guess} onChange={(e) => setGuess(e.target.value)} aria-label="Tebakan rata-rata waiting time" />
            <button className="btn sm" type="button" onClick={check}>Cek jawaban</button>
            <span className="res">
              {verdict === "ok" && <Pill kind="ok">Benar</Pill>}
              {verdict === "bad" && <Pill kind="bad">Belum tepat</Pill>}
              {verdict === "empty" && <Pill kind="warn">Isi angkanya dulu</Pill>}
            </span>
          </div>
          <p className="muted sm" style={{ marginTop: 8 }}>Rumus: waiting time = waktu selesai - waktu datang - burst.</p>
        </Card>
      </div>
    </div>
  );
}
