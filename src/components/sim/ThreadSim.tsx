"use client";

import { useEffect, useMemo, useState } from "react";
import { raceRun, threadSchedule } from "@/lib/sim/algo";
import { useKernel } from "@/components/kernel/KernelProvider";
import { Card, HwFrame, PC, Pill, SimProps, Stepper, SubTabs, fmt, list } from "./common";

type Sub = "par" | "race";
const HINTS: Record<Sub, string[]> = {
  par: [
    "Tambah jumlah core dan lihat waktu total turun. Tapi apakah turunnya selalu setengah?",
    "Waktu total tidak bisa lebih kecil dari tugas terpanjang. Coba satu tugas yang jauh lebih panjang dari yang lain.",
  ],
  race: [
    "Setiap counter++ sebenarnya tiga langkah: LOAD, ADD, STORE. Thread lain bisa menyela di antaranya.",
    "Hasil salah terjadi saat dua thread sama-sama LOAD nilai lama, lalu keduanya STORE. Satu penambahan hilang. Nyalakan mutex untuk mencegahnya.",
  ],
};
const INTRO: Record<Sub, string> = {
  par: "Beberapa tugas bisa dikerjakan bersamaan oleh beberapa thread di core berbeda. Ubah jumlah core dan durasi tugas.",
  race: "Dua thread menambah counter yang sama. Tekan Langkah untuk melihat penjadwal menyisipkan mereka, lalu coba nyalakan mutex.",
};

function Par() {
  const { say } = useKernel();
  const [txt, setTxt] = useState("4, 4, 4, 4");
  const [cores, setCores] = useState(2);
  const durations = useMemo(() => list(txt).filter((n) => n > 0).slice(0, 8), [txt]);
  const r = useMemo(() => threadSchedule(durations, cores), [durations, cores]);
  const W = Math.max(r.makespan, 1);
  return (
    <div className="grid2">
      <div className="stack">
        <Card title="Pengaturan">
          <label className="fld">Durasi tiap tugas (detik), maksimal 8<input value={txt} onChange={(e) => setTxt(e.target.value)} /></label>
          <label className="fld">
            Jumlah core
            <select value={cores} onChange={(e) => {
              const c = +e.target.value;
              setCores(c);
              const rr = threadSchedule(durations, c);
              say(`Dengan ${c} core, waktu total ${fmt(rr.makespan)} detik. Speedup ${fmt(rr.speedup)}x dibanding satu thread (${fmt(rr.serial)} detik).`, rr.speedup > 1.5 ? "senang" : "menunjuk");
            }}>
              {[1, 2, 3, 4, 8].map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </Card>
        <Card title="Hasil">
          <div className="stat">
            <div><b>{fmt(r.serial)}</b><span>detik, satu thread</span></div>
            <div><b>{fmt(r.makespan)}</b><span>detik, {cores} core</span></div>
            <div><b>{fmt(r.speedup)}x</b><span>speedup</span></div>
          </div>
          <p className="muted sm" style={{ marginTop: 8 }}>Tiap tugas diambil oleh core yang paling dulu bebas. Waktu total ditentukan core yang paling lama sibuk.</p>
        </Card>
      </div>
      <div className="stack">
        <Card title="Prosesor Multi-Core bekerja">
          <HwFrame
            device={`CPU · ${cores} CORE · ${durations.length} TUGAS`}
            led="ok"
            pulse
            captionLeft={`Speedup: ${fmt(r.speedup)}x`}
            captionRight={`${fmt(r.makespan)} dtk`}
            statusText={`${cores} core bekerja paralel membaca dan menulis ke Shared RAM.`}
          >
            <svg className="hw-svg" viewBox="0 0 520 132" role="img" aria-label={`Ilustrasi prosesor ${cores} core`}>
              <rect x="14" y="10" width="492" height="70" rx="12" className="hw-chip-box" />
              <text x="260" y="27" textAnchor="middle" className="hw-sub">DIE PROSESOR ({cores} CORE)</text>
              {r.lanes.map((lane, ci) => {
                const w = Math.min(106, Math.floor(464 / cores) - 6);
                const totalW = cores * (w + 6) - 6;
                const x = 260 - totalW / 2 + ci * (w + 6);
                const busy = lane.length > 0;
                return (
                  <g key={ci}>
                    <rect x={x} y="34" width={w} height="38" rx="7" className={`hw-chip-box${busy ? " ok" : ""}`} />
                    <text x={x + w / 2} y="49" textAnchor="middle" className="hw-lbl">C{ci + 1}</text>
                    <text x={x + w / 2} y="64" textAnchor="middle" className="hw-sub">
                      {busy ? lane.map((s) => `T${s.task + 1}`).slice(0, 3).join(",") : "idle"}
                    </text>
                  </g>
                );
              })}
              <path d="M260 80 V94" className="hw-bus active" />
              <rect x="120" y="94" width="280" height="30" rx="8" className="hw-chip-box active" />
              <text x="260" y="114" textAnchor="middle" className="hw-lbl">Shared Cache &amp; RAM</text>
            </svg>
          </HwFrame>
        </Card>
        <Card title="Timeline per core">
          {r.lanes.map((lane, ci) => (
            <div key={ci} style={{ marginBottom: 10 }}>
              <div className="sm muted" style={{ marginBottom: 2 }}>Core {ci + 1}</div>
              <div className="gantt" style={{ height: 36 }}>
                {lane.map((s) => (
                  <div key={s.task} className="bar" style={{ left: `${(s.start / W) * 100}%`, width: `${((s.end - s.start) / W) * 100}%`, background: PC(s.task) }}>T{s.task + 1}</div>
                ))}
              </div>
            </div>
          ))}
          <div className="ruler"><span style={{ left: "0%" }}>0</span><span style={{ left: "100%" }}>{fmt(r.makespan)}</span></div>
        </Card>
      </div>
    </div>
  );
}

function Race() {
  const { say } = useKernel();
  const [incs, setIncs] = useState(3);
  const [lock, setLock] = useState(false);
  const [seed, setSeed] = useState(7);
  const [k, setK] = useState(0);
  const run = useMemo(() => raceRun(incs, lock, seed), [incs, lock, seed]);
  const kk = Math.min(k, run.steps.length);
  const cur = kk ? run.steps[kk - 1] : null;
  const done = kk >= run.steps.length;
  const reset = (msg?: string) => {
    setK(0);
    if (msg) say(msg, "menunjuk", "tip");
  };
  const step = () => {
    if (done) return say(run.final === run.expected ? `Selesai. Counter ${run.final}, sesuai harapan.` : `Selesai. Counter ${run.final}, padahal seharusnya ${run.expected}. Itulah race condition.`, run.final === run.expected ? "senang" : "menyemangati");
    const s = run.steps[kk];
    setK(kk + 1);
    say(s.blocked ? `T${s.thread + 1} mencoba LOCK tapi mutex dipegang thread lain, jadi harus menunggu.` : `T${s.thread + 1} menjalankan ${s.op}${s.op === "LOAD" ? `: membaca counter = ${s.counter}` : s.op === "STORE" ? `: menulis ${s.reg[s.thread]} ke counter` : ""}.`, "menunjuk");
  };
  return (
    <div className="grid2">
      <div className="stack">
        <Card title="Pengaturan">
          <label className="fld">Penambahan per thread
            <select value={incs} onChange={(e) => { setIncs(+e.target.value); reset(); }}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select>
          </label>
          <label className="radios" style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input type="checkbox" checked={lock} onChange={(e) => { setLock(e.target.checked); reset(e.target.checked ? "Mutex menyala: satu thread saja yang boleh berada di critical section." : "Mutex mati: kedua thread bebas saling menyela."); }} /> Pakai mutex (lock)
          </label>
          <Stepper onStep={step} onAll={() => { setK(run.steps.length); say(run.final === run.expected ? `Counter ${run.final}, benar.` : `Counter ${run.final}, seharusnya ${run.expected}. Ada penambahan yang hilang.`, run.final === run.expected ? "senang" : "menyemangati"); }} onReset={() => reset()} />
          <div className="row" style={{ marginTop: 8 }}>
            <button type="button" className="btn ghost sm" onClick={() => { setSeed((s) => s * 31 + 17); reset("Urutan penjadwalan diacak ulang. Jalankan lagi dan bandingkan hasilnya."); }}>Acak jadwal baru</button>
          </div>
        </Card>
        <Card title="Hasil akhir">
          {done ? (
            <div className="stat">
              <div><b>{run.final}</b><span>nilai counter</span></div>
              <div><b>{run.expected}</b><span>seharusnya</span></div>
              <div>{run.final === run.expected ? <Pill kind="ok">Benar</Pill> : <Pill kind="bad">Race condition</Pill>}</div>
            </div>
          ) : <span className="muted sm">Hasil muncul setelah semua langkah selesai.</span>}
        </Card>
      </div>
      <div className="stack">
        <Card title="Dual-Core CPU ↔ Mutex ↔ Shared RAM">
          {(() => {
            const t1Hot = cur?.thread === 0;
            const t2Hot = cur?.thread === 1;
            const raceLost = done && run.final !== run.expected;
            return (
              <HwFrame
                device={`DUAL-CORE · MUTEX ${lock ? "ON" : "OFF"}`}
                led={raceLost ? "bad" : cur?.blocked ? "warn" : cur ? "ok" : "idle"}
                pulse={!!cur && !done}
                captionLeft={cur ? `Langkah ${kk}: T${cur.thread + 1} ${cur.blocked ? "menunggu LOCK" : cur.op}` : "Siap dijalankan"}
                captionRight={`RAM counter = ${cur ? cur.counter : 0}`}
                statusText={
                  !cur
                    ? "Tekan Langkah untuk melihat Core 1 dan Core 2 mengakses variabel counter di RAM."
                    : cur.blocked
                      ? `T${cur.thread + 1} tertahan di gerbang Mutex karena dipegang T${(cur.lockedBy ?? 0) + 1}.`
                      : `Core ${cur.thread + 1} (T${cur.thread + 1}) menjalankan ${cur.op} antara register dan RAM.`
                }
              >
                <svg className="hw-svg" viewBox="0 0 520 132" role="img" aria-label="Ilustrasi Dual-Core CPU, Mutex, dan Shared RAM">
                  <rect x="12" y="14" width="142" height="58" rx="10" className={`hw-chip-box${t1Hot ? (cur?.blocked ? " warn" : " active") : ""}`} />
                  <text x="83" y="34" textAnchor="middle" className="hw-lbl">Core 1 (T1)</text>
                  <text x="83" y="54" textAnchor="middle" className="hw-sub">Reg: {cur ? cur.reg[0] : 0}</text>

                  <rect x="366" y="14" width="142" height="58" rx="10" className={`hw-chip-box${t2Hot ? (cur?.blocked ? " warn" : " active") : ""}`} />
                  <text x="437" y="34" textAnchor="middle" className="hw-lbl">Core 2 (T2)</text>
                  <text x="437" y="54" textAnchor="middle" className="hw-sub">Reg: {cur ? cur.reg[1] : 0}</text>

                  <path d="M156 43 H204" className={`hw-bus${t1Hot && !cur?.blocked ? " active" : ""}`} />
                  <path d="M364 43 H316" className={`hw-bus${t2Hot && !cur?.blocked ? " active" : ""}`} />

                  <rect x="206" y="14" width="108" height="58" rx="10" className={`hw-chip-box${!lock ? " bad" : cur?.lockedBy != null ? " warn" : " ok"}`} />
                  <text x="260" y="34" textAnchor="middle" className="hw-lbl">Mutex Gate</text>
                  <text x="260" y="54" textAnchor="middle" className="hw-sub">
                    {!lock ? "NONAKTIF" : cur?.lockedBy != null ? `KUNCI: T${cur.lockedBy + 1}` : "TERBUKA"}
                  </text>

                  <path d="M260 72 V88" className={`hw-bus${cur && (cur.op === "LOAD" || cur.op === "STORE") ? " ok" : ""}`} />

                  <rect x="148" y="88" width="224" height="36" rx="10" className={`hw-chip-box${raceLost ? " bad" : " ok"}`} />
                  <text x="260" y="111" textAnchor="middle" className="hw-lbl">Shared RAM · counter = {cur ? cur.counter : 0}</text>
                </svg>
              </HwFrame>
            );
          })()}
        </Card>
        <Card title="Kondisi saat ini">
          <div className="stat" style={{ marginBottom: 10 }}>
            <div><b>{cur ? cur.counter : 0}</b><span>counter (memori bersama)</span></div>
            <div><b>{cur ? cur.reg[0] : 0}</b><span>register T1</span></div>
            <div><b>{cur ? cur.reg[1] : 0}</b><span>register T2</span></div>
            <div><b>{cur?.lockedBy == null ? "-" : "T" + (cur.lockedBy + 1)}</b><span>pemegang mutex</span></div>
          </div>
          <div className="tblwrap" style={{ maxHeight: 280, overflow: "auto" }}>
            <table className="tbl">
              <thead><tr><th>#</th><th>Thread</th><th>Operasi</th><th className="r">Counter</th></tr></thead>
              <tbody>
                {run.steps.slice(0, kk).map((s, i) => (
                  <tr key={i} style={i === kk - 1 ? { background: "var(--accent-soft)" } : undefined}>
                    <td className="mono">{i + 1}</td>
                    <td><span className="chip" style={{ background: PC(s.thread) }}>T{s.thread + 1}</span></td>
                    <td className="mono">{s.blocked ? "LOCK (menunggu)" : s.op}</td>
                    <td className="r mono">{s.counter}</td>
                  </tr>
                ))}
                {kk === 0 && <tr><td colSpan={4} className="muted">Belum ada langkah.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function ThreadSim({ tab, embedded }: SimProps) {
  const { say, setHints } = useKernel();
  const [sub, setSub] = useState<Sub>(tab === "race" ? "race" : "par");
  useEffect(() => {
    say(INTRO[sub], "menunjuk", "tip");
    setHints(HINTS[sub]);
    return () => setHints(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sub]);
  return (
    <div className={embedded ? "embedded" : ""}>
      <SubTabs items={[["par", "Paralel"], ["race", "Race condition"]]} value={sub} onChange={(id) => setSub(id as Sub)} />
      {sub === "par" ? <Par /> : <Race />}
    </div>
  );
}
