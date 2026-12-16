"use client";

import { useEffect, useState } from "react";
import { ioCost, type IoMethod } from "@/lib/sim/algo";
import { useKernel } from "@/components/kernel/KernelProvider";
import { Card, HwFrame, SimProps, fmt, num } from "./common";

const NAMES: Record<IoMethod, string> = { polling: "Polling", interrupt: "Interrupt", dma: "DMA" };
const INFO: Record<IoMethod, string> = {
  polling: "Polling: CPU terus-menerus menanyakan status perangkat. Sederhana, tapi CPU sibuk menunggu sepanjang transfer.",
  interrupt: "Interrupt: CPU mengerjakan hal lain, perangkat memanggil CPU tiap kali satu kata siap. Tapi tiap interrupt ada biayanya.",
  dma: "DMA: pengendali khusus memindahkan blok data langsung ke memori. CPU hanya menyiapkan transfer dan diberi satu interrupt di akhir.",
};

export function IoSim({ embedded }: SimProps) {
  const { say, setHints } = useKernel();
  const [words, setWords] = useState(1000);
  const [devTime, setDevTime] = useState(0.01);
  const [intCost, setIntCost] = useState(0.005);
  const [dmaSetup, setDmaSetup] = useState(0.1);
  const [sel, setSel] = useState<IoMethod>("polling");

  useEffect(() => {
    say("Memindahkan data dari perangkat ke memori bisa dengan tiga cara. Ubah angkanya dan lihat siapa yang paling hemat CPU.", "menunjuk", "tip");
    setHints([
      "Lihat bagian oranye (CPU sibuk). Cara mana yang membuatnya paling kecil?",
      "Pada interrupt, biaya CPU naik seiring jumlah kata. Pada DMA hanya dua kali: menyiapkan dan menerima interrupt akhir. Coba kecilkan jumlah kata menjadi 5 dan lihat apakah DMA masih menang.",
    ]);
    return () => setHints(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const methods: IoMethod[] = ["polling", "interrupt", "dma"];
  const res = methods.map((m) => ({ m, ...ioCost(m, words, devTime, intCost, dmaSetup) }));
  const maxTotal = Math.max(...res.map((r) => r.total), 1e-9);
  const best = res.reduce((a, b) => (b.busy < a.busy ? b : a));

  return (
    <div className={`grid2${embedded ? " embedded" : ""}`}>
      <div className="stack">
        <Card title="Pengaturan">
          <label className="fld">Jumlah kata yang dipindahkan<input type="number" min={1} max={100000} value={words} onChange={(e) => setWords(Math.max(1, Math.round(num(e.target.value, 1))))} /></label>
          <label className="fld">Waktu perangkat per kata (ms)<input type="number" step="0.001" min={0.001} value={devTime} onChange={(e) => setDevTime(Math.max(0.001, num(e.target.value, 0.01)))} /></label>
          <label className="fld">Biaya satu interrupt (ms)<input type="number" step="0.001" min={0} value={intCost} onChange={(e) => setIntCost(Math.max(0, num(e.target.value, 0)))} /></label>
          <label className="fld">Biaya menyiapkan DMA (ms)<input type="number" step="0.01" min={0} value={dmaSetup} onChange={(e) => setDmaSetup(Math.max(0, num(e.target.value, 0)))} /></label>
        </Card>
        <Card title="Penjelasan">
          <div className="radios">
            {methods.map((m) => (
              <label key={m}><input type="radio" name="io-m" checked={sel === m} onChange={() => { setSel(m); say(INFO[m], "menunjuk"); }} /> {NAMES[m]}</label>
            ))}
          </div>
          <p className="sm">{INFO[sel]}</p>
        </Card>
      </div>
      <div className="stack">
        <Card title="Perangkat yang bekerja saat transfer I/O">
          {(() => {
            const selRes = res.find((x) => x.m === sel)!;
            return (
              <HwFrame
                device={`ARSITEKTUR I/O · ${NAMES[sel].toUpperCase()}`}
                led={sel === "dma" ? "ok" : sel === "interrupt" ? "warn" : "bad"}
                pulse
                captionLeft={`Metode: ${NAMES[sel]} · ${selRes.interrupts} interrupt`}
                captionRight={`CPU sibuk ${fmt(+selRes.busy.toFixed(3))} ms`}
                statusText={
                  sel === "polling"
                    ? "CPU terus menanyakan status Perangkat I/O dan memindahkan tiap kata ke RAM sendiri."
                    : sel === "interrupt"
                      ? "Perangkat I/O mengirim sinyal IRQ ke CPU setiap kali 1 kata siap dipindahkan ke RAM."
                      : "DMA Controller memindahkan blok data langsung dari Perangkat I/O ke RAM; CPU bebas mengerjakan tugas lain."
                }
              >
                <svg className="hw-svg" viewBox="0 0 520 138" role="img" aria-label={`Ilustrasi transfer I/O dengan ${NAMES[sel]}`}>
                  {/* CPU */}
                  <rect x="12" y="14" width="122" height="52" rx="10" className={`hw-chip-box${sel === "polling" ? " warn" : sel === "interrupt" ? " active" : " ok"}`} />
                  <text x="73" y="36" textAnchor="middle" className="hw-lbl">CPU</text>
                  <text x="73" y="54" textAnchor="middle" className="hw-sub">{sel === "polling" ? "SIBUK POLLING" : sel === "interrupt" ? "LAYANI IRQ" : "BEBAS"}</text>

                  {/* RAM */}
                  <rect x="199" y="14" width="122" height="52" rx="10" className="hw-chip-box active" />
                  <text x="260" y="36" textAnchor="middle" className="hw-lbl">RAM</text>
                  <text x="260" y="54" textAnchor="middle" className="hw-sub">tujuan data</text>

                  {/* Perangkat I/O */}
                  <rect x="386" y="14" width="122" height="52" rx="10" className="hw-chip-box active" />
                  <text x="447" y="36" textAnchor="middle" className="hw-lbl">Perangkat I/O</text>
                  <text x="447" y="54" textAnchor="middle" className="hw-sub">{words} kata</text>

                  {/* DMA Controller */}
                  <rect x="199" y="84" width="122" height="44" rx="10" className={`hw-chip-box${sel === "dma" ? " ok" : ""}`} />
                  <text x="260" y="104" textAnchor="middle" className="hw-lbl">DMA Controller</text>
                  <text x="260" y="119" textAnchor="middle" className="hw-sub">{sel === "dma" ? "AKTIF TRANSFER" : "tidak dipakai"}</text>

                  {/* Buses */}
                  <path d="M136 40 H197" className={`hw-bus${sel !== "dma" ? " active" : ""}`} />
                  <path d="M323 40 H384" className={`hw-bus${sel !== "dma" ? " warn" : ""}`} />
                  <path d="M447 68 V106 H323" className={`hw-bus${sel === "dma" ? " ok" : ""}`} />
                  <path d="M260 82 V68" className={`hw-bus${sel === "dma" ? " ok" : ""}`} />
                  <path d="M197 106 H73 V68" className={`hw-bus${sel === "dma" ? " active" : ""}`} />
                </svg>
              </HwFrame>
            );
          })()}
        </Card>
        <Card title="Beban CPU">
          <div className="bars" style={{ gap: 12 }}>
            {res.map((r) => (
              <div key={r.m} style={{ gridTemplateColumns: "76px 1fr", alignItems: "start" }}>
                <b>{NAMES[r.m]}</b>
                <div>
                  <div className="gantt" style={{ height: 30, width: `${(r.total / maxTotal) * 100}%`, minWidth: 40 }}>
                    <div className="bar" style={{ left: 0, width: `${(r.busy / r.total) * 100}%`, background: "var(--warn)" }} />
                    <div className="bar" style={{ left: `${(r.busy / r.total) * 100}%`, width: `${100 - (r.busy / r.total) * 100}%`, background: "var(--ok)" }} />
                  </div>
                  <div className="sm muted mono" style={{ marginTop: 2 }}>
                    total {fmt(+r.total.toFixed(3))} ms · CPU sibuk {fmt(+r.busy.toFixed(3))} ms · bebas {fmt(+(r.total - r.busy).toFixed(3))} ms · {r.interrupts} interrupt
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="sm" style={{ marginTop: 12 }}>
            <span className="pill warn">oranye</span> CPU terpakai untuk I/O · <span className="pill ok">hijau</span> CPU bebas mengerjakan proses lain.
          </p>
          <p className="sm" style={{ marginTop: 8 }}>Paling hemat CPU pada angka ini: <b>{NAMES[best.m]}</b>.</p>
        </Card>
      </div>
    </div>
  );
}
