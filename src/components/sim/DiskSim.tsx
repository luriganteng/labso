"use client";

import { useEffect, useMemo, useState } from "react";
import { diskSchedule, raidLayout, raidStatus, type DiskAlgo, type RaidLevel } from "@/lib/sim/algo";
import { useKernel } from "@/components/kernel/KernelProvider";
import { Card, HwFrame, Pill, SimProps, Stepper, SubTabs, bin4, list, num } from "./common";

type Sub = "sched" | "raid";
const HINTS: Record<Sub, string[]> = {
  sched: [
    "Bandingkan total seek FCFS dengan SSTF pada soal bawaan. Selisihnya besar.",
    "SCAN dan C-SCAN selalu menyentuh ujung silinder. Pada C-SCAN, lompatan balik bisa dihitung atau tidak, ada kotak centang untuk itu.",
  ],
  raid: [
    "Coba matikan satu disk di RAID 0, lalu di RAID 1 dan RAID 5. Bandingkan hasilnya.",
    "Di RAID 5, matikan dua disk sekaligus. Satu parity hanya cukup untuk memulihkan satu blok yang hilang per baris.",
  ],
};
const INTRO: Record<Sub, string> = {
  sched: "Head disk harus bergerak ke tiap silinder yang diminta. Urutan layanan menentukan total jarak tempuh. Tekan Langkah.",
  raid: "Matikan disk satu per satu dan lihat tiap level RAID bertahan atau tidak.",
};
const ALGO_INFO: Record<DiskAlgo, string> = {
  FCFS: "FCFS: layani sesuai urutan datang. Adil, tapi head bolak-balik jauh.",
  SSTF: "SSTF: selalu pilih permintaan terdekat. Total seek kecil, tapi permintaan yang jauh bisa kelaparan.",
  SCAN: "SCAN: head menyapu ke satu arah sampai ujung, lalu berbalik, seperti lift.",
  CSCAN: "C-SCAN: head menyapu satu arah, lalu melompat ke ujung lain tanpa melayani permintaan, jadi waktu tunggu lebih merata.",
};

function Sched() {
  const { say } = useKernel();
  const [reqTxt, setReqTxt] = useState("98, 183, 37, 122, 14, 124, 65, 67");
  const [headTxt, setHeadTxt] = useState("53");
  const [maxTxt, setMaxTxt] = useState("199");
  const [algo, setAlgo] = useState<DiskAlgo>("FCFS");
  const [dir, setDir] = useState<"up" | "down">("down");
  const [cj, setCj] = useState(true);
  const [k, setK] = useState(0);

  const maxC = Math.max(10, Math.round(num(maxTxt, 199)));
  const head = Math.min(maxC, Math.max(0, Math.round(num(headTxt, 0))));
  const reqs = useMemo(
    () => list(reqTxt).map((n) => Math.round(n)).slice(0, 14).filter((r) => r >= 0 && r <= maxC),
    [reqTxt, maxC],
  );
  const r = useMemo(() => diskSchedule(reqs, head, algo, maxC, dir, cj), [reqs, head, algo, maxC, dir, cj]);
  const { path, jump } = r;
  const kk = Math.min(k, path.length - 1);
  const W = 640, m = 24, rowH = 28, H = 48 + path.length * rowH;
  const X = (c: number) => m + (c / maxC) * (W - 2 * m);
  const Y = (i: number) => 46 + i * rowH;
  const ticks = [0, ...Array.from({ length: Math.floor(maxC / 50) }, (_, i) => (i + 1) * 50).filter((t) => t < maxC), maxC];
  let tot = 0;
  for (let i = 1; i <= kk; i++) {
    if (i === jump && !cj) continue;
    tot += Math.abs(path[i] - path[i - 1]);
  }
  const done = kk >= path.length - 1;
  const current = path[kk] ?? head;
  const visited = new Set(path.slice(0, kk + 1));
  const pending = reqs.filter((request) => !visited.has(request));
  const trackR = (c: number) => 100 - (c / maxC) * 62;
  const curR = trackR(current);
  const headX = 278 - curR * 0.92;
  const headY = 140 - curR * 0.35;
  const prevCyl = kk > 0 ? path[kk - 1] : current;
  const stepDist = kk > 0 ? (kk === jump && !cj ? 0 : Math.abs(current - prevCyl)) : 0;
  const changed = (intro: boolean, a: DiskAlgo = algo) => {
    setK(0);
    if (intro) say(ALGO_INFO[a], "menunjuk", "tip");
  };
  const step = () => {
    if (kk >= path.length - 1) return say(`Selesai. Total seek ${r.total} silinder. Ganti algoritma untuk membandingkan.`, "senang");
    const a = path[kk], b = path[kk + 1];
    setK(kk + 1);
    say(kk + 1 === jump ? `Head melompat balik dari ${a} ke ${b}. Pada C-SCAN lompatan ini tidak melayani permintaan.` : `Head bergerak dari ${a} ke ${b}: ${Math.abs(b - a)} silinder.`, "menunjuk");
  };

  return (
    <div className="grid2">
      <div className="stack">
        <Card title="Pengaturan">
          <label className="fld">Antrian permintaan (nomor silinder)<input value={reqTxt} onChange={(e) => { setReqTxt(e.target.value); changed(false); }} /></label>
          <label className="fld">Posisi head awal<input type="number" min={0} value={headTxt} onChange={(e) => { setHeadTxt(e.target.value); changed(false); }} /></label>
          <label className="fld">Silinder terakhir<input type="number" min={10} max={999} value={maxTxt} onChange={(e) => { setMaxTxt(e.target.value); changed(false); }} /></label>
          <label className="fld">
            Algoritma
            <select value={algo} onChange={(e) => { const a = e.target.value as DiskAlgo; setAlgo(a); changed(true, a); }}>
              <option value="FCFS">FCFS</option><option value="SSTF">SSTF</option><option value="SCAN">SCAN (elevator)</option><option value="CSCAN">C-SCAN</option>
            </select>
          </label>
          {(algo === "SCAN" || algo === "CSCAN") && (
            <label className="fld">
              Arah awal head
              <select value={dir} onChange={(e) => { setDir(e.target.value as "up" | "down"); changed(true); }}>
                <option value="down">Menuju silinder 0</option><option value="up">Menuju silinder terakhir</option>
              </select>
            </label>
          )}
          {algo === "CSCAN" && (
            <label className="radios" style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input type="checkbox" checked={cj} onChange={(e) => { setCj(e.target.checked); changed(true); }} /> Hitung lompatan balik C-SCAN
            </label>
          )}
          <Stepper onStep={step} onAll={() => { setK(path.length - 1); say(`Total seek ${r.total} silinder.`, "senang"); }} onReset={() => changed(true)} />
        </Card>
        <Card title="Total seek">
          <div className="stat">
            <div><b>{tot}</b><span>silinder ditempuh</span></div>
            <div><b>{kk}</b><span>langkah dari {path.length - 1}</span></div>
          </div>
          <div className="bars" style={{ marginTop: 12 }}>
            {done && reqs.length ? (() => {
              const all = (["FCFS", "SSTF", "SCAN", "CSCAN"] as DiskAlgo[]).map((a) => [a, diskSchedule(reqs, head, a, maxC, dir, cj).total] as const);
              const mx = Math.max(...all.map((x) => x[1]), 1);
              return all.map(([a, t]) => <div key={a}><span>{a === "CSCAN" ? "C-SCAN" : a}</span><i style={{ width: `${(t / mx) * 100}%` }} /><span>{t}</span></div>);
            })() : <span className="muted sm">Perbandingan keempat algoritma muncul setelah semua langkah selesai.</span>}
          </div>
        </Card>
      </div>
      <div className="stack">
        <Card title="Hard disk (HDD) sedang bekerja">
          <HwFrame
            device={`HDD 3.5" · ${algo} · SILINDER ${current}/${maxC}`}
            led={done ? "ok" : kk > 0 ? "warn" : "idle"}
            pulse={kk > 0 && !done}
            captionLeft={
              <>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, marginRight: 10 }}>
                  <i className="drive-legend-head" style={{ display: "inline-block", width: 9, height: 9, borderRadius: "50%" }} /> Head R/W
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <i className="drive-legend-request" style={{ display: "inline-block", width: 9, height: 9, borderRadius: "50%" }} /> Antrian Track
                </span>
              </>
            }
            captionRight={`${kk} / ${path.length - 1} langkah`}
            statusText={
              kk === 0
                ? `Head baca/tulis siap di silinder ${current}. Tekan Langkah untuk menggerakkan lengan aktuator.`
                : kk === jump
                  ? `C-SCAN: head melompat balik dari silinder ${prevCyl} ke ${current}.`
                  : `Lengan aktuator menggeser head ke silinder ${current} (jarak ${stepDist} silinder).`
            }
          >
            <svg className="hw-svg" viewBox="0 0 460 280" role="img" aria-label={`Ilustrasi Hard Disk Drive: head berada di silinder ${current} dari ${maxC}`}>
              <defs>
                <radialGradient id="hdd-platter" cx="40%" cy="35%">
                  <stop offset="0" stopColor="#647896" />
                  <stop offset=".55" stopColor="#2b3d59" />
                  <stop offset="1" stopColor="#141e30" />
                </radialGradient>
                <linearGradient id="hdd-arm" x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0" stopColor="#9fb0c4" />
                  <stop offset="1" stopColor="#e2eaf3" />
                </linearGradient>
              </defs>

              {/* Casing HDD & Sekrup Sudut */}
              <rect x="8" y="8" width="444" height="264" rx="18" className="drive-shell" />
              {[[24, 24], [436, 24], [24, 256], [436, 256]].map(([sx, sy], i) => (
                <g key={i}>
                  <circle cx={sx} cy={sy} r="5.5" fill="#8b9bb0" stroke="#53647b" strokeWidth="1.2" />
                  <line x1={sx - 3} y1={sy} x2={sx + 3} y2={sy} stroke="#35455b" strokeWidth="1.2" />
                </g>
              ))}

              {/* Panel Info Kiri Atas */}
              <rect x="20" y="38" width="128" height="76" rx="10" className="hw-chip-box active" />
              <text x="84" y="57" textAnchor="middle" className="hw-sub">POSISI HEAD</text>
              <text x="84" y="82" textAnchor="middle" style={{ fill: "var(--ink)", font: "700 20px var(--f-mono)" }}>{current}</text>
              <text x="84" y="102" textAnchor="middle" className="hw-sub">dari 0..{maxC}</text>

              {/* Piringan Platter */}
              <circle cx="278" cy="140" r="114" fill="url(#hdd-platter)" stroke="#94a5ba" strokeWidth="3" />
              {/* Track konsentris */}
              {[100, 84, 68, 52, 38].map((r) => (
                <circle key={r} cx="278" cy="140" r={r} fill="none" stroke="#9db0c7" strokeOpacity=".24" strokeDasharray="4 3" />
              ))}
              {/* Track aktif yang sedang dibaca/tulis */}
              <circle cx="278" cy="140" r={curR} fill="none" stroke="#ffb45e" strokeOpacity=".7" strokeWidth="2" />

              {/* Label Track Luar (0) & Dalam (maxC) */}
              <rect x="230" y="42" width="96" height="16" rx="8" fill="#0f172a" fillOpacity="0.78" />
              <text x="278" y="53" textAnchor="middle" style={{ fill: "#f8fafc", font: "600 9.5px var(--f-mono)" }}>Silinder 0 (luar)</text>
              <rect x="232" y="176" width="92" height="16" rx="8" fill="#0f172a" fillOpacity="0.78" />
              <text x="278" y="187" textAnchor="middle" style={{ fill: "#f8fafc", font: "600 9.5px var(--f-mono)" }}>Sil. {maxC} (dalam)</text>

              {/* Titik Permintaan pada Track Aslinya (tersebar merata tanpa menumpuk) */}
              {pending.slice(0, 10).map((request, i, arr) => {
                const rr = trackR(request);
                const span = arr.length > 1 ? 190 : 0;
                const deg = arr.length > 1 ? -70 + (i / (arr.length - 1)) * span : 15;
                const ang = (deg * Math.PI) / 180;
                const rx = 278 + Math.cos(ang) * rr;
                const ry = 140 + Math.sin(ang) * rr;
                const lx = 278 + Math.cos(ang) * (rr + 13);
                const ly = 140 + Math.sin(ang) * (rr + 13) + 3;
                return (
                  <g key={`${request}-${i}`}>
                    <circle cx={rx} cy={ry} r="5" className="drive-request" />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor={Math.cos(ang) >= 0 ? "start" : "end"}
                      style={{ fill: "#f8fafc", font: "700 9.5px var(--f-mono)", paintOrder: "stroke", stroke: "#0f172a", strokeWidth: 3 }}
                    >
                      {request}
                    </text>
                  </g>
                );
              })}

              {/* Spindle Motor Hub */}
              <circle cx="278" cy="140" r="24" fill="#b8c6d6" stroke="#eef3f8" strokeWidth="2.5" />
              <circle cx="278" cy="140" r="10" fill="#46576e" />
              {Array.from({ length: 6 }, (_, i) => {
                const a = (i * 60 * Math.PI) / 180;
                return <circle key={i} cx={278 + Math.cos(a) * 17} cy={140 + Math.sin(a) * 17} r="1.8" fill="#53647b" />;
              })}

              {/* Voice Coil Motor (VCM) + Actuator Pivot */}
              <path d="M36 238 Q56 184 96 206 L86 244 Q52 252 36 238 Z" fill="#53647b" stroke="#8a9bb0" strokeWidth="2" />
              <text x="64" y="256" textAnchor="middle" className="hw-sub">AKTUATOR</text>

              {/* Lengan Aktuator Meruncing (Tapered Arm) */}
              <polygon
                points={`72,202 88,220 ${headX.toFixed(1)},${(headY + 3).toFixed(1)} ${headX.toFixed(1)},${(headY - 3).toFixed(1)}`}
                fill="url(#hdd-arm)"
                stroke="#4a5b70"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              {/* Poros Pivot */}
              <circle cx="80" cy="211" r="15" fill="#7c8ea4" stroke="#dce5ef" strokeWidth="2.5" />
              <circle cx="80" cy="211" r="6" fill="#28384e" />

              {/* Head Baca/Tulis (Slider) */}
              <rect x={headX - 8} y={headY - 6} width="16" height="12" rx="3" fill="#ffb45e" stroke="#fff3e0" strokeWidth="2" className="drive-head" />
              <circle cx={headX} cy={headY} r="3" fill="#c85f0a" />
            </svg>
          </HwFrame>
        </Card>
        <Card title="Peta perpindahan head">
          <div className="svgbox">
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gerak head disk">
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={X(t)} y1={30} x2={X(t)} y2={H - 8} stroke="var(--line)" />
                  <text x={X(t)} y={22} textAnchor="middle" style={{ fill: "var(--muted)", font: "11px var(--f-mono)" }}>{t}</text>
                </g>
              ))}
              {Array.from({ length: kk }, (_, n) => n + 1).map((i) => {
                const j = i === jump;
                return <line key={"l" + i} x1={X(path[i - 1])} y1={Y(i - 1)} x2={X(path[i])} y2={Y(i)} stroke={j ? "var(--warn)" : "var(--accent)"} strokeWidth={2.5} {...(j ? { strokeDasharray: "6 5" } : {})} />;
              })}
              {Array.from({ length: kk + 1 }, (_, i) => {
                const end = X(path[i]) > W - 50;
                return (
                  <g key={"p" + i}>
                    <circle cx={X(path[i])} cy={Y(i)} r={i === kk ? 6 : 4} style={{ fill: i === 0 ? "var(--warn)" : "var(--accent)" }} />
                    <text x={X(path[i]) + (end ? -8 : 8)} y={Y(i) - 8} textAnchor={end ? "end" : "start"} style={{ fill: "var(--ink)", font: "600 11px var(--f-mono)" }}>{path[i]}</text>
                  </g>
                );
              })}
            </svg>
          </div>
          <p className="muted sm" style={{ marginTop: 8 }}>Garis putus-putus adalah lompatan balik C-SCAN. Sumbu mendatar adalah nomor silinder.</p>
        </Card>
      </div>
    </div>
  );
}

const NAME: Record<number, string> = { 0: "RAID 0 (striping)", 1: "RAID 1 (mirroring)", 5: "RAID 5 (striping + parity)" };
const EXPL: Record<number, string> = {
  0: "RAID 0 membagi data ke semua disk untuk kecepatan, tanpa cadangan. Satu disk mati berarti seluruh data rusak.",
  1: "RAID 1 menyalin setiap blok ke dua disk. Data aman selama salah satu disk hidup, tapi hanya separuh kapasitas yang terpakai.",
  5: "RAID 5 menyimpan parity (XOR) yang posisinya berputar. Satu disk mati masih bisa dipulihkan dari blok lain, dua disk mati tidak.",
};

function Raid() {
  const { say } = useKernel();
  const [level, setLevel] = useState<RaidLevel>(5);
  const [failedAll, setFailed] = useState<Set<number>>(new Set());
  const n = level === 1 ? 2 : 4;
  const failed = useMemo(() => new Set([...failedAll].filter((d) => d < n)), [failedAll, n]);
  const grid = useMemo(() => raidLayout(level, n, 6), [level, n]);
  const st = useMemo(() => raidStatus(level, grid, failed), [level, grid, failed]);
  const cap = { 0: 100, 1: 50, 5: 75 }[level];

  const toggle = (d: number) => {
    const nx = new Set(failed);
    if (nx.has(d)) nx.delete(d);
    else nx.add(d);
    setFailed(nx);
    const s2 = raidStatus(level, grid, nx);
    if (s2.lost) say(level === 0 ? "Data hilang. RAID 0 tidak punya redundansi, satu disk mati sudah cukup untuk menghancurkan array." : "Terlalu banyak disk mati sekaligus. Redundansi tidak cukup lagi, sebagian data hilang.", "menyemangati");
    else if (s2.degraded) say(level === 1 ? "Disk kembarannya masih hidup, jadi data diambil dari salinan. Array berjalan tanpa cadangan sampai disk diganti." : "Blok yang hilang dihitung ulang dengan XOR dari blok lain dalam baris yang sama (kotak hijau putus-putus). Array jalan, tapi lebih lambat.", "senang");
    else say("Semua disk hidup. Array sehat lagi.", "netral");
  };

  return (
    <div className="grid2">
      <div className="stack">
        <Card title="Pengaturan">
          <div className="fld" style={{ marginBottom: 6 }}>Level RAID</div>
          <div className="radios">
            {([0, 1, 5] as RaidLevel[]).map((l) => (
              <label key={l}><input type="radio" name="rd-l" checked={level === l} onChange={() => { setLevel(l); setFailed(new Set()); say(`${NAME[l]}. Matikan satu disk dan lihat apa yang terjadi.`, "menunjuk"); }} /> RAID {l}</label>
            ))}
          </div>
          <p className="sm muted" style={{ marginBottom: 8 }}>Klik tombol disk di bawah untuk mematikan atau menghidupkannya.</p>
          <div className="row">
            {Array.from({ length: n }, (_, d) => (
              <button key={d} className={`btn ${failed.has(d) ? "" : "ghost"} sm`} type="button" onClick={() => toggle(d)}>
                {failed.has(d) ? "Hidupkan" : "Matikan"} disk {d + 1}
              </button>
            ))}
          </div>
        </Card>
        <Card title="Status array">
          <div className="stat" style={{ marginBottom: 10 }}><div><b>{cap}%</b><span>kapasitas terpakai untuk data</span></div></div>
          <div>{st.lost ? <Pill kind="bad">Data hilang</Pill> : st.degraded ? <Pill kind="warn">Degraded, data masih utuh</Pill> : <Pill kind="ok">Sehat</Pill>}</div>
          <p className="sm" style={{ marginTop: 10 }}>{EXPL[level]}</p>
        </Card>
      </div>
      <div className="stack">
        <Card title="RAID Controller &amp; Array Disk">
          <HwFrame
            device={`STORAGE CONTROLLER · RAID ${level}`}
            led={st.lost ? "bad" : st.degraded ? "warn" : "ok"}
            pulse={st.degraded || st.lost}
            captionLeft={`${n - failed.size}/${n} disk menyala`}
            captionRight={st.lost ? "DATA HILANG" : st.degraded ? "DEGRADED (REBUILD)" : "SEHAT"}
            statusText={
              st.lost
                ? "RAID Controller gagal memulihkan data karena terlalu banyak disk yang mati."
                : st.degraded
                  ? level === 1
                    ? "Satu disk mati; RAID Controller membaca salinan dari disk kembarannya."
                    : "Satu disk mati; RAID Controller menghitung ulang blok yang hilang memakai XOR parity."
                  : `RAID Controller mendistribusikan baca/tulis secara normal ke ${n} unit disk.`
            }
          >
            <svg className="hw-svg" viewBox="0 0 520 126" role="img" aria-label={`Ilustrasi RAID ${level} controller dan ${n} disk`}>
              <rect x="148" y="10" width="224" height="36" rx="10" className={`hw-chip-box${st.lost ? " bad" : st.degraded ? " warn" : " active"}`} />
              <text x="260" y="33" textAnchor="middle" className="hw-lbl">RAID {level} Controller</text>
              {Array.from({ length: n }, (_, d) => {
                const dead = failed.has(d);
                const span = n === 2 ? 150 : 112;
                const startX = 260 - ((n - 1) * span) / 2;
                const cx = startX + d * span;
                return (
                  <g key={d}>
                    <path d={`M260 46 V58 H${cx} V70`} className={`hw-bus${dead ? "" : st.degraded ? " warn" : " ok"}`} />
                    <rect x={cx - 46} y="70" width="92" height="46" rx="9" className={`hw-chip-box${dead ? " bad" : st.degraded ? " warn" : " ok"}`} />
                    <circle cx={cx + 32} cy="83" r="4" fill={dead ? "var(--bad)" : "var(--ok)"} />
                    <text x={cx - 6} y="90" textAnchor="middle" className="hw-lbl">Disk {d + 1}</text>
                    <text x={cx} y="106" textAnchor="middle" className="hw-sub">{dead ? "MATI" : st.degraded ? "XOR/MIRROR" : "ONLINE"}</text>
                  </g>
                );
              })}
            </svg>
          </HwFrame>
        </Card>
        <Card title="Isi disk">
          <div className="disks">
            {Array.from({ length: n }, (_, d) => (
              <div key={d} className={`disk${failed.has(d) ? " dead" : ""}`}>
                <h4>Disk {d + 1}{failed.has(d) && <Pill kind="bad">mati</Pill>}</h4>
                {st.cells.map((row, ri) => {
                  const c = row[d];
                  const v = c.state === "recovered" ? bin4(c.recVal ?? 0) : c.state === "lost" ? "????" : bin4(c.val);
                  return (
                    <div key={ri} className={`blk ${c.kind === "data" ? "" : c.kind} ${c.state === "ok" ? "" : c.state}`}>
                      <span>{c.label}</span><span>{v}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <p className="muted sm" style={{ marginTop: 8 }}>Angka biner di tiap blok adalah isi datanya. Parity RAID 5 adalah XOR dari blok data satu baris.</p>
        </Card>
      </div>
    </div>
  );
}

export function DiskSim({ tab, embedded }: SimProps) {
  const { say, setHints } = useKernel();
  const [sub, setSub] = useState<Sub>(tab === "raid" ? "raid" : "sched");
  useEffect(() => {
    say(INTRO[sub], "menunjuk", "tip");
    setHints(HINTS[sub]);
    return () => setHints(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sub]);
  return (
    <div className={embedded ? "embedded" : ""}>
      <SubTabs items={[["sched", "Disk scheduling"], ["raid", "RAID"]]} value={sub} onChange={(id) => setSub(id as Sub)} />
      {sub === "sched" ? <Sched /> : <Raid />}
    </div>
  );
}
