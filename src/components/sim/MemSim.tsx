"use client";

import { useEffect, useMemo, useState } from "react";
import { allocate, pageReplace, pageTranslate, type FitAlgo, type PageTable, type ReplAlgo } from "@/lib/sim/algo";
import { useKernel } from "@/components/kernel/KernelProvider";
import { Card, HwFrame, PC, Pill, SimProps, Stepper, SubTabs, list, num, pidIndex } from "./common";

type Sub = "part" | "paging" | "repl";
const HINTS: Record<Sub, string[]> = {
  part: [
    "Best-fit memilih lubang terkecil yang cukup. Worst-fit memilih yang terbesar. First-fit memilih yang pertama.",
    "Pada soal bawaan, coba tiap algoritma. Satu proses (426 KB) gagal ditempatkan oleh first-fit dan worst-fit, padahal best-fit berhasil.",
  ],
  paging: [
    "Bagi alamat logis dengan ukuran halaman untuk mendapat nomor halaman. Sisanya adalah offset.",
    "Setelah dapat nomor halaman, lihat framenya di tabel, lalu hitung frame × ukuran halaman + offset.",
  ],
  repl: [
    "FIFO mengganti yang paling lama berada di memori. LRU mengganti yang paling lama tidak dipakai.",
    "Optimal mengganti halaman yang baru dipakai lagi paling lama di masa depan. Ia tidak bisa dibuat di dunia nyata, tapi jadi patokan.",
  ],
};
const INTRO: Record<Sub, string> = {
  part: "Bandingkan First-fit, Best-fit, dan Worst-fit pada soal yang sama. Satu algoritma biasanya gagal menempatkan satu proses.",
  paging: "Alamat logis dipecah jadi nomor halaman dan offset. Tabel halaman menerjemahkannya ke frame fisik. Coba Soal acak.",
  repl: "Saat frame penuh, OS harus memilih halaman yang diganti. Bandingkan jumlah page fault tiap algoritma.",
};

/* ---------------- Partisi ---------------- */
function Partisi() {
  const { say } = useKernel();
  const [blocksTxt, setBlocksTxt] = useState("100, 500, 200, 300, 600");
  const [reqsTxt, setReqsTxt] = useState("212, 417, 112, 426");
  const [algo, setAlgo] = useState<FitAlgo>("first");
  const [mode, setMode] = useState<"static" | "dynamic">("static");
  const [k, setK] = useState(0);

  const blocks = useMemo(() => list(blocksTxt).filter((n) => n > 0).slice(0, 8), [blocksTxt]);
  const reqs = useMemo(() => list(reqsTxt).filter((n) => n > 0).slice(0, 8).map((s, i) => ({ pid: "P" + (i + 1), size: s })), [reqsTxt]);
  const steps = useMemo(() => allocate(blocks, reqs, algo, mode), [blocks, reqs, algo, mode]);
  const kk = Math.min(k, steps.length);
  const segs = kk ? steps[kk - 1].memAfter : blocks.map((s) => ({ size: s, pid: null as string | null, used: 0 }));
  const total = segs.reduce((a, s) => a + s.size, 0) || 1;
  const last = kk ? steps[kk - 1] : null;
  const free = segs.filter((s) => s.pid === null).reduce((a, s) => a + s.size, 0);
  const internal = segs.filter((s) => s.pid !== null).reduce((a, s) => a + s.size - s.used, 0);
  const big = Math.max(0, ...segs.filter((s) => s.pid === null).map((s) => s.size));
  const starts = segs.reduce<number[]>((acc, s, i) => [...acc, i === 0 ? 0 : acc[i - 1] + segs[i - 1].size], []);

  const step = () => {
    if (kk >= steps.length) return say("Semua permintaan sudah diproses. Ganti algoritma atau jenis partisi untuk membandingkan.", "senang");
    const st = steps[kk];
    setK(kk + 1);
    const before = st.memBefore;
    if (st.pick < 0) {
      const fr = before.filter((b) => b.pid === null).reduce((a, b) => a + b.size, 0);
      return say(`${st.pid} (${st.size} KB) tidak muat di blok mana pun, jadi harus menunggu.${fr >= st.size ? ` Padahal total memori kosong ${fr} KB. Ini fragmentasi ${mode === "dynamic" ? "eksternal: ruang kosong cukup tapi terpecah-pecah" : "karena ukuran blok tidak cocok"}.` : ""}`, "menyemangati");
    }
    const cands = st.cand.map((i) => before[i].size);
    const chosen = before[st.pick].size;
    const why = { first: "blok pertama yang cukup", best: "yang paling kecil", worst: "yang paling besar" }[algo];
    say(`${st.pid} (${st.size} KB). Blok yang cukup: ${cands.join(", ")} KB. ${algo}-fit memilih ${chosen} KB (${why}).${mode === "static" ? ` Sisa ${chosen - st.size} KB di dalam blok terbuang sebagai fragmentasi internal.` : chosen > st.size ? ` Sisa ${chosen - st.size} KB menjadi lubang baru.` : ""}`, "menunjuk");
  };
  const changed = (intro: boolean) => {
    setK(0);
    if (intro) say("Konfigurasi berubah. Tekan Langkah untuk melihat tiap permintaan ditempatkan.", "menunjuk", "tip");
  };

  return (
    <div className="grid2">
      <div className="stack">
        <Card title="Pengaturan">
          <label className="fld">Blok memori kosong (KB)<input value={blocksTxt} onChange={(e) => { setBlocksTxt(e.target.value); changed(false); }} /></label>
          <label className="fld">Permintaan proses (KB), berurutan<input value={reqsTxt} onChange={(e) => { setReqsTxt(e.target.value); changed(false); }} /></label>
          <div className="fld" style={{ marginBottom: 6 }}>Algoritma</div>
          <div className="radios">
            {(["first", "best", "worst"] as FitAlgo[]).map((a) => (
              <label key={a}><input type="radio" name="pm-a" checked={algo === a} onChange={() => { setAlgo(a); changed(true); }} /> {a === "first" ? "First-fit" : a === "best" ? "Best-fit" : "Worst-fit"}</label>
            ))}
          </div>
          <div className="fld" style={{ marginBottom: 6 }}>Jenis partisi</div>
          <div className="radios">
            <label><input type="radio" name="pm-m" checked={mode === "static"} onChange={() => { setMode("static"); changed(true); }} /> Statis</label>
            <label><input type="radio" name="pm-m" checked={mode === "dynamic"} onChange={() => { setMode("dynamic"); changed(true); }} /> Dinamis</label>
          </div>
          <Stepper
            onStep={step}
            onAll={() => { setK(steps.length); const f = steps.filter((s) => s.pick < 0).length; say(f ? `${f} permintaan gagal ditempatkan. Coba algoritma lain, hasilnya bisa berbeda.` : "Semua permintaan berhasil ditempatkan.", f ? "menyemangati" : "senang"); }}
            onReset={() => changed(true)}
          />
        </Card>
        <Card title="Permintaan">
          <div className="reqs">
            {reqs.map((r, i) => {
              const st = i < kk ? steps[i] : null;
              const cls = st ? (st.pick >= 0 ? "done" : "fail") : "";
              return (
                <span key={i} className={`req ${cls}`} style={st && st.pick >= 0 ? { background: PC(i) } : undefined}>
                  {r.pid} · {r.size} KB{st ? (st.pick >= 0 ? " ✓" : " ✕") : ""}
                </span>
              );
            })}
          </div>
          <div className="stat" style={{ marginTop: 12 }}>
            <div><b>{internal}</b><span>KB fragmentasi internal</span></div>
            <div><b>{free}</b><span>KB kosong</span></div>
            <div><b>{big}</b><span>KB lubang terbesar</span></div>
          </div>
        </Card>
      </div>
      <div className="stack">
        <Card title="Modul RAM &amp; MMU bekerja">
          {(() => {
            const usedTotal = segs.filter((s) => s.pid !== null).reduce((a, s) => a + s.used, 0);
            const pct = Math.round((usedTotal / total) * 100);
            const failed = !!(last && last.pick < 0);
            return (
              <HwFrame
                device={`RAM · ${algo.toUpperCase()}-FIT · ${mode.toUpperCase()}`}
                led={failed ? "bad" : last ? "ok" : "idle"}
                pulse={!!last && !failed}
                captionLeft={last ? (failed ? `${last.pid} (${last.size} KB) gagal masuk RAM` : `${last.pid} (${last.size} KB) masuk ke blok`) : "RAM siap menerima proses"}
                captionRight={`${pct}% terpakai`}
                statusText={
                  !last
                    ? "Tekan Langkah untuk melihat MMU menempatkan proses ke modul RAM."
                    : failed
                      ? `MMU tidak menemukan blok kosong yang cukup untuk ${last.pid} (${last.size} KB).`
                      : `MMU mengalokasikan ${last.pid} (${last.size} KB) ke dalam modul RAM fisik.`
                }
              >
                <svg className="hw-svg" viewBox="0 0 520 128" role="img" aria-label="Ilustrasi CPU, MMU, dan modul RAM">
                  <rect x="8" y="24" width="110" height="76" rx="10" className={`hw-chip-box${last ? " active" : ""}`} />
                  <text x="63" y="50" textAnchor="middle" className="hw-lbl">CPU / Proses</text>
                  <text x="63" y="68" textAnchor="middle" className="hw-sub">{last ? `${last.pid} · ${last.size} KB` : "menunggu"}</text>

                  <path d="M120 62 H154" className={`hw-bus${last ? (failed ? " warn" : " active") : ""}`} />

                  <rect x="156" y="24" width="96" height="76" rx="10" className={`hw-chip-box${failed ? " bad" : last ? " ok" : ""}`} />
                  <text x="204" y="50" textAnchor="middle" className="hw-lbl">MMU</text>
                  <text x="204" y="68" textAnchor="middle" className="hw-sub">{failed ? "GAGAL" : `${algo}-fit`}</text>

                  <path d="M254 62 H288" className={`hw-bus${last && !failed ? " ok" : ""}`} />

                  {/* RAM DIMM Stick */}
                  <rect x="290" y="18" width="222" height="84" rx="10" className="hw-chip-box" />
                  <text x="401" y="36" textAnchor="middle" className="hw-lbl">Modul RAM Fisik ({total} KB)</text>
                  <g transform="translate(302, 46)">
                    {(() => {
                      let xAcc = 0;
                      const barW = 198;
                      return segs.map((s, i) => {
                        const w = Math.max(4, (s.size / total) * barW);
                        const x = xAcc;
                        xAcc += w;
                        const hot = !!(last && s.pid && s.pid === last.pid);
                        return (
                          <g key={i}>
                            <rect x={x} y={0} width={Math.max(2, w - 2)} height={36} rx={4} fill={s.pid ? PC(pidIndex(s.pid)) : "var(--surface2)"} stroke={hot ? "var(--warn)" : "var(--line)"} strokeWidth={hot ? 2.5 : 1} />
                            {w >= 26 && s.pid && (
                              <text x={x + w / 2 - 1} y={22} textAnchor="middle" fill="#fff" style={{ font: "600 10px var(--f-mono)" }}>{s.pid}</text>
                            )}
                          </g>
                        );
                      });
                    })()}
                  </g>
                  {/* Gold pins at bottom of RAM */}
                  {Array.from({ length: 14 }, (_, i) => (
                    <rect key={i} x={306 + i * 14} y="102" width="8" height="7" rx="1" fill="var(--warn)" opacity="0.7" />
                  ))}
                </svg>
              </HwFrame>
            );
          })()}
        </Card>
        <Card title="Peta memori">
        <div className="mem">
          {segs.length === 0 && <p className="muted">Isi blok memori dulu.</p>}
          {segs.map((s, i) => {
            const h = Math.max(36, Math.round((s.size / total) * 360));
            const a = starts[i];
            const used = s.pid !== null;
            const hot = !!(last && used && s.pid === last.pid);
            return (
              <div className="mrow" key={i} style={{ minHeight: h }}>
                <div className="maddr">{a}</div>
                <div className={`mbox${hot ? " hot" : ""}`}>
                  {used && <div className="fill" style={{ height: `${(s.used / s.size) * 100}%`, background: PC(pidIndex(s.pid!)) }} />}
                </div>
                <div className="mlbl">
                  {used ? (
                    <>
                      <b>{s.pid}</b> memakai {s.used} KB{s.size > s.used && <> <Pill kind="bad">sisa {s.size - s.used} KB terbuang</Pill></>}
                    </>
                  ) : (
                    <span className="muted">kosong, {s.size} KB</span>
                  )}
                  <span className="muted mono sm"> · blok {s.size}</span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
      </div>
    </div>
  );
}

/* ---------------- Paging ---------------- */
function Paging() {
  const { say } = useKernel();
  const [size, setSize] = useState(1024);
  const [table, setTable] = useState<PageTable>([5, 2, 7, null, 0, 3]);
  const [addr, setAddr] = useState(2500);
  const [addrTxt, setAddrTxt] = useState("2500");
  const [rev, setRev] = useState(true);
  const [quiz, setQuiz] = useState(false);
  const [guess, setGuess] = useState("");
  const [verdict, setVerdict] = useState<null | "ok" | "bad" | "empty">(null);
  const r = pageTranslate(addr, size, table);

  return (
    <div className="grid2">
      <div className="stack">
        <Card title="Pengaturan">
          <label className="fld">
            Ukuran halaman (byte)
            <select value={size} onChange={(e) => { const s = +e.target.value; setSize(s); setRev(true); setQuiz(false); say(`Ukuran halaman ${s} byte. Alamat dibagi sebesar itu untuk mendapat nomor halaman.`, "menunjuk"); }}>
              <option>256</option><option>512</option><option>1024</option>
            </select>
          </label>
          <label className="fld">
            Alamat logis (desimal)
            <input type="number" min={0} value={addrTxt} onChange={(e) => { setAddrTxt(e.target.value); setAddr(Math.floor(num(e.target.value, 0))); }} />
          </label>
          <div className="row">
            <button className="btn" type="button" onClick={() => {
              const a = Math.floor(num(addrTxt, 0));
              setAddr(a); setRev(true); setQuiz(false);
              const t = pageTranslate(a, size, table);
              say("error" in t ? "Alamat itu di luar ruang alamat proses." : t.fault ? `Halaman ${t.page} tidak punya frame. Itu page fault.` : `Alamat ${a} ada di halaman ${t.page}, offset ${t.offset}, dipetakan ke frame ${t.frame}. Alamat fisiknya ${t.phys}.`, "error" in t || t.fault ? "menyemangati" : "senang");
            }}>Terjemahkan</button>
            <button className="btn ghost" type="button" onClick={() => {
              const valid = table.map((f, i) => (f === null ? -1 : i)).filter((i) => i >= 0);
              const pg = valid[Math.floor(Math.random() * valid.length)];
              const a = pg * size + Math.floor(Math.random() * size);
              setAddr(a); setAddrTxt(String(a)); setRev(false); setQuiz(true); setGuess(""); setVerdict(null);
              say(`Berapa alamat fisik untuk alamat logis ${a}? Cari halamannya, lihat framenya, lalu hitung.`, "berpikir");
            }}>Soal acak</button>
            <button className="btn ghost" type="button" onClick={() => {
              const fr = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5);
              const hole = Math.floor(Math.random() * 6);
              setTable(fr.slice(0, 6).map((f, i) => (i === hole ? null : f)));
              setRev(true);
              say("Tabel halaman diacak. Satu halaman sengaja tidak punya frame, jadi mengaksesnya memicu page fault.", "menunjuk");
            }}>Acak tabel</button>
          </div>
        </Card>
        {quiz && (
          <Card title="Tebak alamat fisik">
            <div className="row">
              <input type="number" style={{ width: 140 }} placeholder="alamat fisik" value={guess} onChange={(e) => setGuess(e.target.value)} aria-label="Alamat fisik" />
              <button className="btn sm" type="button" onClick={() => {
                const v = parseInt(guess, 10);
                if (Number.isNaN(v)) return setVerdict("empty");
                setRev(true);
                if (!("error" in r) && !r.fault && v === r.phys) { setVerdict("ok"); say("Benar! Nomor frame dikali ukuran halaman, lalu tambah offset.", "semangat"); }
                else { setVerdict("bad"); say(`Jawaban yang benar ${!("error" in r) && !r.fault ? r.phys : "-"}. Pastikan kamu memakai nomor frame dari tabel halaman, bukan nomor halamannya.`, "menyemangati"); }
              }}>Cek</button>
            </div>
            <div className="res" style={{ marginTop: 6 }}>
              {verdict === "ok" && <Pill kind="ok">Benar</Pill>}
              {verdict === "bad" && <Pill kind="bad">Belum tepat</Pill>}
              {verdict === "empty" && <Pill kind="warn">Isi jawabannya dulu</Pill>}
            </div>
          </Card>
        )}
        <Card title="Rumus">
          <p className="sm">halaman = alamat logis ÷ ukuran halaman (dibulatkan ke bawah)<br />offset = alamat logis mod ukuran halaman<br />alamat fisik = nomor frame × ukuran halaman + offset</p>
        </Card>
      </div>
      <div className="stack">
        <Card title="Alur perangkat keras: CPU → MMU → RAM">
          {(() => {
            const err = "error" in r;
            const fault = !err && r.fault;
            const hit = !err && !r.fault ? r : null;
            const ok = rev && !!hit;
            return (
              <HwFrame
                device={`MMU · PAGE SIZE ${size} B`}
                led={!rev ? "idle" : err || fault ? "bad" : "ok"}
                pulse={ok || (rev && fault)}
                captionLeft={
                  !rev
                    ? `Alamat logis: ${addr}`
                    : !hit
                      ? err
                        ? "Di luar ruang alamat (Segfault)"
                        : `Page ${r.page} tidak ada di RAM (Page Fault)`
                      : `Page ${hit.page} → Frame ${hit.frame} (Fisik: ${hit.phys})`
                }
                captionRight={ok ? "RAM HIT" : rev && fault ? "SWAP DISK" : "PAGING"}
                statusText={
                  !rev
                    ? "Mode tebak aktif: hitung dulu terjemahan MMU sebelum menekan Cek."
                    : !hit
                      ? err
                        ? "MMU menolak alamat karena melebihi batas ruang alamat proses."
                        : "MMU mendeteksi bit tidak valid: halaman harus diambil dari Disk (Swap) ke RAM."
                      : `CPU mengirim alamat logis ${addr}, MMU menerjemahkannya ke frame ${hit.frame} di RAM.`
                }
              >
                <svg className="hw-svg" viewBox="0 0 520 128" role="img" aria-label="Ilustrasi CPU menuju MMU dan RAM">
                  <rect x="8" y="24" width="112" height="76" rx="10" className="hw-chip-box active" />
                  <text x="64" y="48" textAnchor="middle" className="hw-lbl">CPU</text>
                  <text x="64" y="66" textAnchor="middle" className="hw-sub">Logis: {addr}</text>
                  <text x="64" y="82" textAnchor="middle" className="hw-sub">{!err ? `p:${r.page} d:${r.offset}` : "invalid"}</text>

                  <path d="M122 62 H154" className={`hw-bus${rev ? (err || fault ? " warn" : " active") : ""}`} />

                  <rect x="156" y="24" width="120" height="76" rx="10" className={`hw-chip-box${!rev ? "" : err || fault ? " bad" : " active"}`} />
                  <text x="216" y="48" textAnchor="middle" className="hw-lbl">MMU (Page Table)</text>
                  <text x="216" y="66" textAnchor="middle" className="hw-sub">
                    {!rev ? "menunggu cek" : !hit ? (err ? "SEGFAULT" : `P${r.page} → NULL`) : `P${hit.page} → F${hit.frame}`}
                  </text>
                  <text x="216" y="82" textAnchor="middle" className="hw-sub">{ok && hit ? `+ offset ${hit.offset}` : ""}</text>

                  <path d="M278 62 H310" className={`hw-bus${ok ? " ok" : rev && fault ? " warn" : ""}`} />

                  <rect x="312" y="14" width="96" height="96" rx="10" className={`hw-chip-box${ok ? " ok" : ""}`} />
                  <text x="360" y="38" textAnchor="middle" className="hw-lbl">RAM Fisik</text>
                  <text x="360" y="62" textAnchor="middle" style={{ fill: ok ? "var(--ok)" : "var(--muted)", font: "700 13px var(--f-mono)" }}>
                    {ok && hit ? `Frame ${hit.frame}` : "8 Frame"}
                  </text>
                  <text x="360" y="82" textAnchor="middle" className="hw-sub">{ok && hit ? `Addr ${hit.phys}` : "menunggu"}</text>

                  <rect x="424" y="24" width="88" height="76" rx="10" className={`hw-chip-box${rev && fault ? " warn" : ""}`} />
                  <text x="468" y="52" textAnchor="middle" className="hw-lbl">Disk Swap</text>
                  <text x="468" y="70" textAnchor="middle" className="hw-sub">{rev && fault ? "MUAT PAGE" : "cadangan"}</text>
                </svg>
              </HwFrame>
            );
          })()}
        </Card>
        <Card title="Terjemahan alamat">
        <div>
          {!rev ? (
            <p className="sm">Alamat logis <b className="mono">{addr}</b>. Coba hitung halaman, offset, dan alamat fisiknya.</p>
          ) : "error" in r ? (
            <><Pill kind="bad">Di luar ruang alamat</Pill><p className="sm" style={{ marginTop: 6 }}>Ruang alamat logis hanya 0 sampai {r.total - 1}. Di sistem nyata ini memicu segmentation fault.</p></>
          ) : r.fault ? (
            <><p className="sm"><b className="mono">{addr}</b> = halaman <b className="mono">{r.page}</b>, offset <b className="mono">{r.offset}</b></p><Pill kind="bad">Page fault</Pill><p className="sm" style={{ marginTop: 6 }}>Halaman {r.page} belum ada di frame mana pun. OS harus memuatnya dari disk dulu.</p></>
          ) : (
            <>
              <p className="sm"><b className="mono">{addr}</b> = halaman <b className="mono">{r.page}</b> × {size} + offset <b className="mono">{r.offset}</b></p>
              <p className="sm" style={{ marginTop: 4 }}>Tabel halaman: halaman {r.page} → frame <b className="mono">{r.frame}</b></p>
              <p style={{ marginTop: 4 }}>Alamat fisik = {r.frame} × {size} + {r.offset} = <b className="mono" style={{ fontSize: 18 }}>{r.phys}</b></p>
            </>
          )}
        </div>
        <div className="split" style={{ marginTop: 12 }}>
          <div className="tblwrap">
            <table className="tbl ptable">
              <thead><tr><th>Halaman</th><th>Frame</th></tr></thead>
              <tbody>
                {table.map((f, i) => (
                  <tr key={i} className={rev && !("error" in r) && r.page === i ? "hit" : ""}>
                    <td className="mono">{i}</td><td className="mono">{f === null ? "tidak ada" : f}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <div className="sm muted" style={{ marginBottom: 6 }}>Memori fisik (frame)</div>
            <div className="frames">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className={`frame${rev && !("error" in r) && !r.fault && r.frame === i ? " hit" : ""}`}><span>frame {i}</span><span>{i * size}</span></div>
              ))}
            </div>
          </div>
        </div>
      </Card>
      </div>
    </div>
  );
}

/* ---------------- Page replacement ---------------- */
function Repl() {
  const { say } = useKernel();
  const [pre, setPre] = useState("1");
  const [refTxt, setRefTxt] = useState("7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1");
  const [nf, setNf] = useState(3);
  const [algo, setAlgo] = useState<ReplAlgo>("FIFO");
  const [k, setK] = useState(0);
  const refs = useMemo(() => list(refTxt).map((n) => Math.round(n)).slice(0, 30), [refTxt]);
  const r = useMemo(() => pageReplace(refs, nf, algo), [refs, nf, algo]);
  const kk = Math.min(k, refs.length);
  const st = r.steps;
  const changed = (intro: boolean) => {
    setK(0);
    if (intro) say("Pengaturan berubah. Tekan Langkah untuk melihat frame terisi.", "menunjuk", "tip");
  };
  const step = () => {
    if (kk >= refs.length) return say(`Selesai: ${r.faults} page fault dari ${refs.length} referensi. Ganti algoritma atau jumlah frame untuk membandingkan.`, "senang");
    const s = st[kk];
    setK(kk + 1);
    say(s.fault ? `Halaman ${s.ref} belum ada di frame: page fault.${s.evicted !== null ? ` ${algo === "FIFO" ? "Yang paling lama berada di memori" : algo === "LRU" ? "Yang paling lama tidak dipakai" : "Yang paling lama baru dipakai lagi (atau tidak pernah)"} adalah ${s.evicted}, jadi ${s.evicted} diganti.` : " Masih ada frame kosong."}` : `Halaman ${s.ref} sudah ada di memori: hit.`, s.fault ? "berpikir" : "senang");
  };
  const done = kk >= refs.length && refs.length > 0;

  return (
    <div className="grid2">
      <div className="stack">
        <Card title="Pengaturan">
          <label className="fld">
            Contoh
            <select value={pre} onChange={(e) => {
              const v = e.target.value;
              setPre(v);
              if (v === "1") { setRefTxt("7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1"); setNf(3); changed(true); }
              else if (v === "2") { setRefTxt("1 2 3 4 1 2 5 1 2 3 4 5"); setNf(3); setAlgo("FIFO"); changed(false); say("Anomali Belady: dengan FIFO, menambah frame dari 3 ke 4 justru menambah page fault (9 jadi 10). Coba sendiri.", "berpikir"); }
            }}>
              <option value="1">Buku Silberschatz (20 referensi)</option>
              <option value="2">Anomali Belady</option>
              <option value="">Atur sendiri</option>
            </select>
          </label>
          <label className="fld">Reference string<input value={refTxt} onChange={(e) => { setRefTxt(e.target.value); setPre(""); changed(false); }} /></label>
          <label className="fld">
            Jumlah frame
            <select value={nf} onChange={(e) => { setNf(+e.target.value); changed(true); }}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
          <div className="fld" style={{ marginBottom: 6 }}>Algoritma</div>
          <div className="radios">
            {(["FIFO", "LRU", "OPT"] as ReplAlgo[]).map((a) => (
              <label key={a}><input type="radio" name="rp-a" checked={algo === a} onChange={() => { setAlgo(a); changed(true); }} /> {a === "OPT" ? "Optimal" : a}</label>
            ))}
          </div>
          <Stepper
            onStep={step}
            onAll={() => { setK(refs.length); say(`${r.faults} page fault dari ${refs.length} referensi. Lihat perbandingan ketiga algoritma di kartu skor.`, "senang"); }}
            onReset={() => changed(true)}
          />
        </Card>
        <Card title="Skor">
          <div className="stat">
            <div><b>{st.slice(0, kk).filter((s) => s.fault).length}</b><span>page fault</span></div>
            <div><b>{kk}</b><span>langkah dari {refs.length}</span></div>
          </div>
          <div className="bars" style={{ marginTop: 12 }}>
            {done ? (["FIFO", "LRU", "OPT"] as ReplAlgo[]).map((a) => {
              const f = pageReplace(refs, nf, a).faults;
              return <div key={a}><span>{a}</span><i style={{ width: `${(f / refs.length) * 100}%` }} /><span>{f}</span></div>;
            }) : <span className="muted sm">Perbandingan FIFO, LRU, dan Optimal muncul setelah semua langkah selesai.</span>}
          </div>
        </Card>
      </div>
      <div className="stack">
        <Card title="Perangkat RAM &amp; Disk Swap bekerja">
          {(() => {
            const cur = kk > 0 ? st[kk - 1] : null;
            const slots = cur ? cur.slots : Array.from({ length: nf }, () => null as number | null);
            return (
              <HwFrame
                device={`RAM (${nf} FRAME) ↔ SWAP DISK · ${algo}`}
                led={!cur ? "idle" : cur.fault ? "warn" : "ok"}
                pulse={!!cur}
                captionLeft={cur ? `Referensi halaman ${cur.ref}: ${cur.fault ? "PAGE FAULT" : "RAM HIT"}` : "RAM siap"}
                captionRight={`${st.slice(0, kk).filter((s) => s.fault).length} fault`}
                statusText={
                  !cur
                    ? "Tekan Langkah untuk melihat halaman dimuat dari Disk ke Frame RAM."
                    : cur.fault
                      ? cur.evicted !== null
                        ? `Halaman ${cur.evicted} dikeluarkan dari RAM; halaman ${cur.ref} dimuat dari Disk Swap.`
                        : `Halaman ${cur.ref} dimuat dari Disk Swap ke frame RAM yang masih kosong.`
                      : `Halaman ${cur.ref} sudah ada di RAM (Hit), tidak perlu mengakses Disk.`
                }
              >
                <svg className="hw-svg" viewBox="0 0 520 128" role="img" aria-label="Ilustrasi RAM Frames dan Disk Swap">
                  <rect x="10" y="14" width="276" height="100" rx="12" className={`hw-chip-box${cur && !cur.fault ? " ok" : ""}`} />
                  <text x="148" y="34" textAnchor="middle" className="hw-lbl">RAM Fisik ({nf} Frame)</text>
                  {slots.slice(0, 7).map((val, idx) => {
                    const w = Math.min(34, Math.floor(244 / Math.max(nf, 1)) - 4);
                    const totalW = nf * (w + 4) - 4;
                    const startX = 148 - totalW / 2;
                    const isNew = !!(cur && cur.fault && cur.slot === idx);
                    const isHit = !!(cur && !cur.fault && val === cur.ref);
                    return (
                      <g key={idx} transform={`translate(${startX + idx * (w + 4)}, 46)`}>
                        <rect width={w} height={46} rx={6} fill={isNew ? "var(--warn)" : isHit ? "var(--ok)" : val !== null ? "var(--accent)" : "var(--surface2)"} stroke={val === null ? "var(--line)" : "none"} />
                        <text x={w / 2} y={28} textAnchor="middle" fill={val !== null ? "#fff" : "var(--muted)"} style={{ font: "700 13px var(--f-mono)" }}>
                          {val ?? "·"}
                        </text>
                      </g>
                    );
                  })}
                  <text x="148" y="106" textAnchor="middle" className="hw-sub">
                    {cur ? (cur.fault ? `muat P${cur.ref} ke F${cur.slot + 1}` : `hit P${cur.ref} di RAM`) : "menunggu referensi"}
                  </text>

                  <path d="M288 64 H352" className={`hw-bus${cur?.fault ? " warn" : ""}`} />
                  <text x="320" y="54" textAnchor="middle" className="hw-sub">{cur?.fault ? "swap I/O" : "diam"}</text>

                  <rect x="354" y="20" width="156" height="88" rx="12" className={`hw-chip-box${cur?.fault ? " warn" : ""}`} />
                  <text x="432" y="44" textAnchor="middle" className="hw-lbl">Disk (Swap)</text>
                  <text x="432" y="66" textAnchor="middle" className="hw-sub">
                    {cur?.fault ? `kirim P${cur.ref}` : "siaga"}
                  </text>
                  <text x="432" y="86" textAnchor="middle" className="hw-sub">
                    {cur?.fault && cur.evicted !== null ? `keluar: P${cur.evicted}` : "tidak ada eviksi"}
                  </text>
                </svg>
              </HwFrame>
            );
          })()}
        </Card>
        <Card title="Isi frame per langkah">
        <div className="tblwrap">
          <table className="prt">
            <tbody>
              <tr>
                <th className="lbl">Referensi</th>
                {refs.map((x, i) => <th key={i} className={i === kk - 1 ? "cur" : ""}>{i < kk ? x : ""}</th>)}
              </tr>
              {Array.from({ length: nf }, (_, j) => (
                <tr key={j}>
                  <th className="lbl">Frame {j + 1}</th>
                  {refs.map((_, i) => {
                    if (i >= kk) return <td key={i} />;
                    const s = st[i];
                    return <td key={i} className={`${i === kk - 1 ? "cur " : ""}${s.fault && s.slot === j ? "new" : ""}`}>{s.slots[j] ?? ""}</td>;
                  })}
                </tr>
              ))}
              <tr>
                <th className="lbl">Hasil</th>
                {refs.map((_, i) => i < kk ? <td key={i} className={st[i].fault ? "f" : "h"}>{st[i].fault ? "F" : "✓"}</td> : <td key={i} />)}
              </tr>
            </tbody>
          </table>
        </div>
        <p className="muted sm" style={{ marginTop: 8 }}>F = page fault, ✓ = hit. Sel berlatar oranye adalah halaman yang baru dimuat.</p>
      </Card>
      </div>
    </div>
  );
}

export function MemSim({ tab, embedded }: SimProps) {
  const { say, setHints } = useKernel();
  const [sub, setSub] = useState<Sub>(tab === "paging" || tab === "repl" || tab === "part" ? tab : "part");
  useEffect(() => {
    say(INTRO[sub], "menunjuk", "tip");
    setHints(HINTS[sub]);
    return () => setHints(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sub]);
  return (
    <div className={embedded ? "embedded" : ""}>
      <SubTabs items={[["part", "Partisi memori"], ["paging", "Paging"], ["repl", "Page replacement"]]} value={sub} onChange={(id) => setSub(id as Sub)} />
      {sub === "part" && <Partisi />}
      {sub === "paging" && <Paging />}
      {sub === "repl" && <Repl />}
    </div>
  );
}
