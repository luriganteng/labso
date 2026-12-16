"use client";

import { useEffect, useMemo, useState } from "react";
import { runFork, type ForkProc, type ForkStmt } from "@/lib/sim/algo";
import { useKernel } from "@/components/kernel/KernelProvider";
import { Card, HwFrame, PC, Pill, SimProps, Stepper, SubTabs } from "./common";

const f = (id: number, guard?: { fork: number; as: "child" | "parent" }): ForkStmt => ({ t: "fork", id, guard });
const pr = (guard?: { fork: number; as: "child" | "parent" }): ForkStmt => ({ t: "print", guard });
const PROGS: { n: string; code: string[]; printText: string; prog: ForkStmt[] }[] = [
  { n: "Dua fork() berurutan", code: ["fork();", "fork();", 'printf("Hi");'], printText: "Hi", prog: [f(1), f(2), pr()] },
  { n: "Tiga fork() berurutan", code: ["fork();", "fork();", "fork();", 'printf("Hi");'], printText: "Hi", prog: [f(1), f(2), f(3), pr()] },
  { n: "fork() di dalam if (anak)", code: ["if (fork() == 0) {", "    fork();", "}", 'printf("Hi");'], printText: "Hi", prog: [f(1), f(2, { fork: 1, as: "child" }), pr()] },
  { n: "fork() lalu if (anak)", code: ["fork();", "if (fork() == 0) {", '    printf("Anak");', "}"], printText: "Anak", prog: [f(1), f(2), pr({ fork: 2, as: "child" })] },
  { n: "Dua fork() di dalam if (anak)", code: ["if (fork() == 0) {", "    fork();", "    fork();", "}"], printText: "", prog: [f(1), f(2, { fork: 1, as: "child" }), f(3, { fork: 1, as: "child" })] },
];

type StateId = "new" | "ready" | "running" | "waiting" | "terminated";
const ST: Record<StateId, { x: number; y: number; l: string }> = {
  new: { x: 90, y: 70, l: "New" },
  ready: { x: 275, y: 70, l: "Ready" },
  running: { x: 470, y: 70, l: "Running" },
  waiting: { x: 372, y: 210, l: "Waiting" },
  terminated: { x: 655, y: 70, l: "Terminated" },
};
const TR: { id: string; from: StateId; to: StateId; n: string; d: string; p: string; lx: number; ly: number }[] = [
  { id: "admit", from: "new", to: "ready", n: "admitted", d: "admitted: OS menerima proses baru dan memasukkannya ke antrian siap (ready queue).", p: "M147 70H218", lx: 182, ly: 60 },
  { id: "dispatch", from: "ready", to: "running", n: "dispatch", d: "scheduler dispatch: scheduler memilih proses ini, lalu CPU diberikan kepadanya.", p: "M330 58Q372 36 413 58", lx: 372, ly: 34 },
  { id: "timeout", from: "running", to: "ready", n: "interrupt", d: "interrupt: jatah waktu habis atau ada proses lain yang menyela. Proses kembali ke ready queue.", p: "M413 84Q372 106 330 84", lx: 372, ly: 116 },
  { id: "wait", from: "running", to: "waiting", n: "I/O atau event wait", d: "I/O atau event wait: proses meminta I/O dan harus menunggu, jadi tidak memakai CPU.", p: "M482 94Q492 204 428 210", lx: 500, ly: 158 },
  { id: "iodone", from: "waiting", to: "ready", n: "I/O selesai", d: "I/O atau event completion: yang ditunggu sudah selesai. Proses kembali antri di ready queue, bukan langsung ke CPU.", p: "M316 210Q250 204 250 94", lx: 226, ly: 166 },
  { id: "exit", from: "running", to: "terminated", n: "exit", d: "exit: proses selesai dan sumber dayanya dibebaskan.", p: "M527 70H598", lx: 562, ly: 60 },
];

type PNode = { pid: number; ppid: number };

function layoutTree(procs: PNode[]) {
  const kids: Record<number, PNode[]> = {};
  procs.forEach((p) => (kids[p.ppid] = [...(kids[p.ppid] ?? []), p]));
  const root = procs.find((p) => !procs.some((x) => x.pid === p.ppid))!;
  let leaf = 0;
  const pos: Record<number, { x: number; y: number }> = {};
  (function walk(p: PNode, d: number) {
    const ch = kids[p.pid] ?? [];
    if (!ch.length) pos[p.pid] = { x: leaf++, y: d };
    else {
      ch.forEach((c) => walk(c, d + 1));
      const xs = ch.map((c) => pos[c.pid].x);
      pos[p.pid] = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: d };
    }
  })(root, 0);
  return { pos, w: leaf, h: Math.max(...Object.values(pos).map((v) => v.y)) + 1 };
}

function Tree({ procs, sel, onPick }: { procs: PNode[]; sel: number | null; onPick?: (pid: number) => void }) {
  if (!procs.length) return null;
  const { pos, w, h } = layoutTree(procs);
  const CW = 72, CH = 76, PX = 36, PY = 34;
  const W = Math.max(PX * 2 + (w - 1) * CW, 150);
  const H = PY * 2 + (h - 1) * CH;
  const X = (p: PNode) => (W - (w - 1) * CW) / 2 + pos[p.pid].x * CW;
  const Y = (p: PNode) => PY + pos[p.pid].y * CH;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Pohon proses">
      {procs.filter((p) => pos[p.ppid]).map((p) => {
        const par = procs.find((x) => x.pid === p.ppid)!;
        return <path key={"e" + p.pid} className="edge" d={`M${X(par)} ${Y(par)}C${X(par)} ${Y(par) + 34} ${X(p)} ${Y(p) - 34} ${X(p)} ${Y(p)}`} />;
      })}
      {procs.map((p, i) => (
        <g
          key={p.pid}
          className="node"
          tabIndex={onPick ? 0 : undefined}
          role={onPick ? "button" : undefined}
          aria-label={`Proses ${p.pid}`}
          onClick={() => onPick?.(p.pid)}
          onKeyDown={(e) => {
            if (onPick && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              onPick(p.pid);
            }
          }}
        >
          <circle cx={X(p)} cy={Y(p)} r={23} fill={PC(i)} {...(sel === p.pid ? { stroke: "var(--warn)", strokeWidth: 5 } : {})} />
          <text x={X(p)} y={Y(p) + 4}>{p.pid}</text>
        </g>
      ))}
    </svg>
  );
}

const HINTS = {
  tree: [
    "Setiap fork() membuat satu proses baru, dan proses baru itu menjalankan sisa kode dari titik yang sama.",
    "Dua fork() berurutan menghasilkan 2 x 2 = 4 proses. Kalau fork() ada di dalam if untuk anak, hanya anaknya yang menjalankan fork() itu.",
  ],
  state: [
    "Cari tahu event mana yang membawa Running ke Waiting, dan mana yang membawa Waiting kembali.",
    "Dari Waiting hanya ada satu jalan keluar: I/O selesai, lalu proses masuk Ready. Scheduler baru memilihnya jadi Running.",
  ],
};

export function ForkSim({ tab, embedded }: SimProps) {
  const { say, setHints } = useKernel();
  const [sub, setSub] = useState<"tree" | "state">(tab === "state" ? "state" : "tree");
  const [mode, setMode] = useState<"bebas" | "tantangan">("bebas");
  const [pids, setPids] = useState<PNode[]>([{ pid: 100, ppid: 0 }]);
  const [sel, setSel] = useState(100);
  const [pi, setPi] = useState(0);
  const [k, setK] = useState(1);
  const [done, setDone] = useState(false);
  const [guess, setGuess] = useState("");
  const [verdict, setVerdict] = useState<null | "ok" | "bad" | "empty">(null);
  const [state, setState] = useState<StateId>("new");
  const [hot, setHot] = useState<string | null>(null);
  const [hist, setHist] = useState<StateId[]>(["new"]);

  const chal = useMemo(() => runFork(PROGS[pi].prog), [pi]);
  const procs: PNode[] = mode === "bebas" ? pids : chal.procs.slice(0, k);
  const showPrints = mode === "tantangan" && (done || k >= chal.procs.length);

  const intro = (s = sub, m = mode): [string, "menunjuk" | "berpikir"] =>
    s === "state"
      ? ["Proses berpindah state karena event. Perhatikan: dari Waiting, proses selalu kembali ke Ready dulu, tidak langsung ke Running.", "menunjuk"]
      : m === "bebas"
        ? ["Setiap fork() membuat satu proses baru yang melanjutkan kode dari titik yang sama. Klik proses lalu tekan fork().", "menunjuk"]
        : ["Baca kodenya, tebak jumlah proses, lalu tekan Langkah untuk melihat pohonnya tumbuh.", "berpikir"];

  useEffect(() => {
    const [t, e] = intro();
    say(t, e, "tip");
    setHints(HINTS[sub]);
    return () => setHints(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sub, mode]);

  const revealNext = () => {
    if (k < chal.procs.length) {
      const c = chal.procs[k];
      setK(k + 1);
      say(`fork() membuat PID ${c.pid} sebagai anak dari ${c.ppid}. Anak itu melanjutkan kode dari titik yang sama.`, "menunjuk");
    } else say(`Semua proses sudah muncul: ${chal.procs.length} proses.`, "senang");
  };
  const loadProg = (i: number) => {
    setPi(i);
    setK(1);
    setDone(false);
    setVerdict(null);
    setGuess("");
  };
  const doFork = () => {
    if (pids.length >= 16) return;
    const next = Math.max(...pids.map((p) => p.pid)) + 1;
    const c = { pid: next, ppid: sel };
    const n = pids.length + 1;
    setPids([...pids, c]);
    say(`fork() dari PID ${c.ppid} membuat anak PID ${c.pid}. Sekarang ada ${n} proses.${n >= 16 ? " Cukup sampai 16 proses supaya gambarnya tetap terbaca." : ""}`, n >= 8 ? "semangat" : "menunjuk");
  };
  const check = () => {
    const v = parseInt(guess, 10);
    const n = chal.procs.length;
    if (!(v > 0)) return setVerdict("empty");
    if (v === n) {
      setK(n);
      setDone(true);
      setVerdict("ok");
      say(`Benar, ${n} proses. printf dijalankan ${chal.prints} kali karena tiap proses yang melewati baris itu mencetaknya sendiri.`, "semangat");
    } else {
      setVerdict("bad");
      say(v < n ? "Terlalu sedikit. Ingat, anak ikut menjalankan sisa kode dan bisa memanggil fork() lagi." : "Terlalu banyak. Periksa apakah fork() ada di dalam if yang hanya dijalankan anak atau induk.", "menyemangati");
    }
  };
  const go = (t: (typeof TR)[number]) => {
    setState(t.to);
    setHot(t.id);
    setHist([...hist, t.to]);
    say(t.d.charAt(0).toUpperCase() + t.d.slice(1), t.to === "terminated" ? "senang" : t.to === "waiting" ? "berpikir" : "menunjuk");
  };
  const opts = TR.filter((t) => t.from === state);

  return (
    <div className={embedded ? "embedded" : ""}>
      <SubTabs items={[["tree", "Pohon fork()"], ["state", "State proses"]]} value={sub} onChange={(id) => setSub(id as "tree" | "state")} />
      {sub === "tree" ? (
        <div className="grid2">
          <div className="stack">
            <Card title="Mode">
              <div className="radios">
                <label><input type="radio" name="fk-mode" checked={mode === "bebas"} onChange={() => setMode("bebas")} /> Coba bebas</label>
                <label><input type="radio" name="fk-mode" checked={mode === "tantangan"} onChange={() => setMode("tantangan")} /> Tantangan</label>
              </div>
              {mode === "bebas" ? (
                <div>
                  <p className="sm" style={{ marginBottom: 8 }}>Klik sebuah proses di pohon, lalu panggil <span className="mono">fork()</span>. Induk mendapat PID anak; anak mendapat <span className="mono">0</span>.</p>
                  <div className="row" style={{ marginBottom: 10 }}>
                    <span className="sm muted">Proses terpilih:</span>
                    <span className="chip" style={{ background: PC(Math.max(0, pids.findIndex((p) => p.pid === sel))) }}>PID {sel}</span>
                  </div>
                  <div className="row">
                    <button className="btn" type="button" disabled={pids.length >= 16} onClick={doFork}>fork() dari PID {sel}</button>
                    <button className="btn ghost" type="button" onClick={() => { setPids([{ pid: 100, ppid: 0 }]); setSel(100); say("Mulai lagi dari satu proses. Coba fork() dua kali dari proses yang sama, lalu dari anaknya.", "netral"); }}>Ulangi</button>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="fld">
                    Program
                    <select value={pi} onChange={(e) => { loadProg(+e.target.value); say("Baca kodenya pelan-pelan: siapa yang menjalankan baris berikutnya setelah fork()?", "berpikir"); }}>
                      {PROGS.map((p, i) => <option key={i} value={i}>{p.n}</option>)}
                    </select>
                  </label>
                  <pre className="code">
                    {PROGS[pi].code.map((line, li) => {
                      const isForkLine = line.includes("fork(");
                      const activeFork = k > 1 && k < chal.procs.length && isForkLine;
                      return (
                        <div key={li} style={activeFork ? { background: "rgba(123, 167, 255, 0.18)", margin: "0 -12px", padding: "0 12px" } : undefined}>
                          <span style={{ opacity: 0.45, marginRight: 8 }}>{li + 1}</span>
                          {line}
                        </div>
                      );
                    })}
                  </pre>
                  {showPrints && chal.prints > 0 && (
                    <div style={{ marginBottom: 12 }}>
                      <div className="sm muted" style={{ marginBottom: 4 }}>Output terminal (stdout)</div>
                      <pre className="code" style={{ marginBottom: 0, maxHeight: 110 }}>
                        {chal.procs
                          .filter((p) => p.prints > 0)
                          .flatMap((p) => Array.from({ length: p.prints }, (_, idx) => `[PID ${p.pid}] ${PROGS[pi].printText || "ok"}${idx > 0 ? ` (#${idx + 1})` : ""}`))
                          .join("\n")}
                      </pre>
                    </div>
                  )}
                  <div style={{ marginBottom: 12 }}>
                    <Stepper
                      onStep={revealNext}
                      onAll={() => { setK(chal.procs.length); setDone(true); say(`Total ${chal.procs.length} proses, dan printf dijalankan ${chal.prints} kali.`, "senang"); }}
                      onReset={() => { setK(1); setDone(false); say("Dimulai lagi dari satu proses. Tebak dulu sebelum menekan Langkah.", "netral"); }}
                    />
                  </div>
                  <div className="fld" style={{ margin: 0 }}>
                    <label htmlFor="fk-guess">Berapa proses yang terbentuk (termasuk proses awal)?</label>
                    <div className="row">
                      <input id="fk-guess" type="number" min={1} style={{ width: 100 }} value={guess} onChange={(e) => setGuess(e.target.value)} />
                      <button className="btn sm" type="button" onClick={check}>Cek</button>
                    </div>
                  </div>
                  <div className="res" style={{ marginTop: 6 }}>
                    {verdict === "ok" && <Pill kind="ok">Benar</Pill>}
                    {verdict === "bad" && <Pill kind="bad">Belum tepat</Pill>}
                    {verdict === "empty" && <Pill kind="warn">Isi angkanya dulu</Pill>}
                  </div>
                </div>
              )}
            </Card>
          </div>
          <div className="stack">
            <Card title="Perangkat CPU & RAM saat fork()">
              {(() => {
                const newest = procs[procs.length - 1];
                const parentPid = mode === "bebas" ? sel : newest?.ppid || 100;
                const hasChild = procs.length > 1;
                const shown = procs.slice(-4);
                const hiddenCount = procs.length - shown.length;
                return (
                  <HwFrame
                    device="CPU · KERNEL · RAM (PCB)"
                    led={hasChild ? "ok" : "idle"}
                    pulse={hasChild}
                    captionLeft={hasChild ? `ret induk (${newest.ppid})=${newest.pid} · ret anak (${newest.pid})=0` : `Induk aktif: PID ${parentPid}`}
                    captionRight={`${procs.length} proses di RAM`}
                    statusText={
                      hasChild
                        ? `fork() menyalin memori PID ${newest.ppid} → anak PID ${newest.pid}. Induk menerima return ${newest.pid}, anak menerima return 0.`
                        : "Satu proses awal berada di RAM. Panggil fork() untuk menggandakan ruang memorinya."
                    }
                  >
                    <svg className="hw-svg" viewBox="0 0 520 132" role="img" aria-label="Ilustrasi CPU dan RAM saat fork">
                      <rect x="8" y="16" width="146" height="100" rx="12" className="hw-chip-box active" />
                      <text x="81" y="38" textAnchor="middle" className="hw-lbl">CPU (Syscall)</text>
                      <rect x="16" y="48" width="130" height="36" rx="8" fill="var(--accent)" />
                      <text x="81" y="70" textAnchor="middle" fill="#fff" style={{ font: "600 10.5px var(--f-mono)" }}>fork() · PID {parentPid}</text>
                      <text x="81" y="102" textAnchor="middle" className="hw-sub">mode kernel</text>

                      <path d="M156 66 H196" className={`hw-bus${hasChild ? " active" : ""}`} />
                      <text x="176" y="58" textAnchor="middle" className="hw-sub">salin</text>

                      <rect x="198" y="14" width="312" height="104" rx="12" className="hw-chip-box" />
                      <text x="354" y="34" textAnchor="middle" className="hw-lbl">
                        {hiddenCount > 0 ? `RAM (4 terbaru · +${hiddenCount} lainnya)` : "RAM (Ruang Alamat & PCB Proses)"}
                      </text>
                      {shown.map((p, idx) => {
                        const retLabel = !hasChild
                          ? "root"
                          : p.pid === newest.pid
                            ? "ret = 0"
                            : p.pid === newest.ppid
                              ? `ret = ${newest.pid}`
                              : p.ppid
                                ? `ppid:${p.ppid}`
                                : "root";
                        return (
                          <g key={p.pid} transform={`translate(${212 + idx * 72}, 44)`}>
                            <rect width="64" height="60" rx="8" fill={PC(procs.indexOf(p))} opacity={p.pid === newest.pid && hasChild ? 1 : 0.85} stroke={p.pid === parentPid ? "var(--warn)" : "none"} strokeWidth={3} />
                            <text x="32" y="22" textAnchor="middle" fill="#fff" style={{ font: "700 12px var(--f-mono)" }}>PID {p.pid}</text>
                            <text x="32" y="38" textAnchor="middle" fill="#fff" opacity="0.92" style={{ font: "600 9.5px var(--f-mono)" }}>{retLabel}</text>
                            <text x="32" y="52" textAnchor="middle" fill="#fff" opacity="0.78" style={{ font: "500 8.5px var(--f-mono)" }}>PCB+Stack</text>
                          </g>
                        );
                      })}
                    </svg>
                  </HwFrame>
                );
              })()}
            </Card>
            <Card title="Pohon proses">
              <div className="stat" style={{ marginBottom: 10 }}>
                <div><b>{procs.length}</b><span>proses</span></div>
                {showPrints && <div><b>{chal.prints}</b><span>cetakan printf</span></div>}
              </div>
              <div className="svgbox">
                <Tree
                  procs={procs}
                  sel={mode === "bebas" ? sel : null}
                  onPick={mode === "bebas" ? (pid) => { setSel(pid); say(`PID ${pid} terpilih. Tekan fork() untuk membuatkan anak.`, "menunjuk"); } : undefined}
                />
              </div>
              <p className="muted sm" style={{ marginTop: 8 }}>PID dimulai dari 100 sebagai contoh. Garis menunjukkan siapa induk dan anaknya.</p>
            </Card>
          </div>
        </div>
      ) : (
        <div className="grid2">
          <div className="stack">
            <Card title="Proses ini sedang">
              <div className="stat" style={{ marginBottom: 10 }}><div><b>{ST[state].l}</b><span>state sekarang</span></div></div>
              <div className="sm muted" style={{ marginBottom: 6 }}>Event yang mungkin terjadi</div>
              <div className="acts">
                {opts.length ? opts.map((t) => (
                  <div className="act" key={t.id}>
                    <button className="btn sm" type="button" onClick={() => go(t)}>{ST[t.to].l}</button>
                    <span className="sm">{t.n}</span>
                  </div>
                )) : <p className="sm">Proses sudah terminated. Tidak ada transisi lagi.</p>}
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn ghost sm" type="button" onClick={() => { setState("new"); setHot(null); setHist(["new"]); say("Proses baru dibuat. Pilih event yang terjadi berikutnya.", "netral"); }}>Mulai lagi</button>
              </div>
            </Card>
            <Card title="Riwayat">
              <div className="queue">
                {hist.map((s, i) => (
                  <span key={i} style={{ display: "contents" }}>
                    {i > 0 && <span className="muted">→</span>}
                    <Pill kind={s === "terminated" ? "bad" : s === "running" ? "ok" : "warn"}>{ST[s].l}</Pill>
                  </span>
                ))}
              </div>
            </Card>
          </div>
          <div className="stack">
            <Card title="Lokasi proses di perangkat keras">
              <HwFrame
                device={`SISTEM · STATE: ${ST[state].l.toUpperCase()}`}
                led={state === "running" ? "ok" : state === "waiting" ? "warn" : state === "terminated" ? "bad" : "idle"}
                pulse={state === "running" || state === "waiting"}
                captionLeft={
                  state === "new"
                    ? "Perangkat aktif: Disk / Loader"
                    : state === "ready"
                      ? "Perangkat aktif: RAM (Ready Queue)"
                      : state === "running"
                        ? "Perangkat aktif: CPU"
                        : state === "waiting"
                          ? "Perangkat aktif: Perangkat I/O"
                          : "Perangkat: Memori dibebaskan"
                }
                captionRight={`State: ${ST[state].l}`}
                statusText={
                  state === "new"
                    ? "Program sedang dimuat dari Storage ke RAM."
                    : state === "ready"
                      ? "Proses menunggu di RAM (Ready Queue) agar dipilih scheduler ke CPU."
                      : state === "running"
                        ? "Proses sedang dieksekusi langsung oleh inti CPU."
                        : state === "waiting"
                          ? "CPU dilepas; proses menunggu perangkat I/O (disk/jaringan/keyboard) selesai."
                          : "Proses selesai; seluruh memori di RAM dan register CPU dibebaskan."
                }
              >
                <svg className="hw-svg" viewBox="0 0 520 124" role="img" aria-label={`Perangkat aktif pada state ${ST[state].l}`}>
                  <rect x="8" y="24" width="106" height="76" rx="10" className={`hw-chip-box${state === "new" ? " active" : ""}`} />
                  <text x="61" y="54" textAnchor="middle" className="hw-lbl">Disk / Loader</text>
                  <text x="61" y="72" textAnchor="middle" className="hw-sub">{state === "new" ? "MEMUAT" : "program"}</text>

                  <path d="M116 62 H148" className={`hw-bus${state === "new" ? " active" : ""}`} />

                  <rect x="150" y="24" width="114" height="76" rx="10" className={`hw-chip-box${state === "ready" ? " active" : ""}`} />
                  <text x="207" y="54" textAnchor="middle" className="hw-lbl">RAM (Queue)</text>
                  <text x="207" y="72" textAnchor="middle" className="hw-sub">{state === "ready" ? "ANTRI DI SINI" : "memori"}</text>

                  <path d="M266 62 H298" className={`hw-bus${state === "running" ? " ok" : ""}`} />

                  <rect x="300" y="24" width="100" height="76" rx="10" className={`hw-chip-box${state === "running" ? " ok" : ""}`} />
                  <text x="350" y="54" textAnchor="middle" className="hw-lbl">CPU</text>
                  <text x="350" y="72" textAnchor="middle" className="hw-sub">{state === "running" ? "EKSEKUSI" : state === "terminated" ? "bebas" : "idle"}</text>

                  <path d="M402 62 H426" className={`hw-bus${state === "waiting" ? " warn" : ""}`} />

                  <rect x="428" y="24" width="84" height="76" rx="10" className={`hw-chip-box${state === "waiting" ? " warn" : ""}`} />
                  <text x="470" y="54" textAnchor="middle" className="hw-lbl">I/O</text>
                  <text x="470" y="72" textAnchor="middle" className="hw-sub">{state === "waiting" ? "MENUNGGU" : "perangkat"}</text>
                </svg>
              </HwFrame>
            </Card>
            <Card title="Diagram state proses">
              <div className="svgbox">
                <svg viewBox="0 0 740 260" width={740} height={260} role="img" aria-label="Diagram state proses">
                  <defs>
                    <marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style={{ fill: "var(--muted)" }} /></marker>
                    <marker id="ah2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style={{ fill: "var(--warn)" }} /></marker>
                  </defs>
                  {TR.map((t) => (
                    <g key={t.id}>
                      <path className={`sm-arr${hot === t.id ? " hot" : ""}`} d={t.p} />
                      <text className="sm-lbl" x={t.lx} y={t.ly}>{t.n}</text>
                    </g>
                  ))}
                  {(Object.entries(ST) as [StateId, (typeof ST)[StateId]][]).map(([key, v]) => (
                    <g key={key} className={`sm-node${key === state ? " cur" : ""}`}>
                      <rect x={v.x - 58} y={v.y - 24} width={116} height={48} rx={12} />
                      <text x={v.x} y={v.y + 5}>{v.l}</text>
                    </g>
                  ))}
                </svg>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

export type { ForkProc };
