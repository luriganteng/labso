"use client";

import { useEffect, useState } from "react";
import { useKernel } from "@/components/kernel/KernelProvider";
import { Card, HwFrame, Pill, SimProps } from "./common";

type N = { id: number; name: string; type: "d" | "f"; owner: string; group: string; mode: number; parent: number | null; win: string };
const ORIG: N[] = [
  { id: 0, name: "/", type: "d", owner: "root", group: "root", mode: 0o755, parent: null, win: "C:\\" },
  { id: 1, name: "home", type: "d", owner: "root", group: "root", mode: 0o755, parent: 0, win: "C:\\Users" },
  { id: 2, name: "mahasiswa", type: "d", owner: "mahasiswa", group: "kuliah", mode: 0o750, parent: 1, win: "C:\\Users\\mahasiswa" },
  { id: 3, name: "tugas.txt", type: "f", owner: "mahasiswa", group: "kuliah", mode: 0o640, parent: 2, win: "C:\\Users\\mahasiswa\\tugas.txt" },
  { id: 4, name: "jalankan.sh", type: "f", owner: "mahasiswa", group: "kuliah", mode: 0o750, parent: 2, win: "C:\\Users\\mahasiswa\\jalankan.bat" },
  { id: 5, name: "etc", type: "d", owner: "root", group: "root", mode: 0o755, parent: 0, win: "C:\\Windows\\System32\\drivers\\etc" },
  { id: 6, name: "hosts", type: "f", owner: "root", group: "root", mode: 0o644, parent: 5, win: "C:\\Windows\\System32\\drivers\\etc\\hosts" },
];
type U = { n: string; g: string[]; l: string };
const USERS: U[] = [
  { n: "mahasiswa", g: ["kuliah"], l: "mahasiswa (pemilik berkas)" },
  { n: "dosen", g: ["kuliah"], l: "dosen (anggota grup kuliah)" },
  { n: "tamu", g: [], l: "tamu (bukan pemilik, bukan anggota grup)" },
  { n: "root", g: ["root"], l: "root (superuser)" },
];

const oct = (m: number) => m.toString(8).padStart(3, "0");
const ls = (n: N) => (n.type === "d" ? "d" : "-") + [6, 3, 0].map((s) => ["r", "w", "x"].map((ch, i) => ((n.mode >> s) & (4 >> i) ? ch : "-")).join("")).join("");
const cls = (u: U, n: N) => (u.n === n.owner ? 6 : u.g.includes(n.group) ? 3 : 0);
const can = (u: U, n: N, bit: number) => {
  if (u.n === "root") return bit === 1 && n.type === "f" ? (n.mode & 0o111) !== 0 : true;
  return ((n.mode >> cls(u, n)) & bit) !== 0;
};
const who = (u: U, n: N) => (u.n === "root" ? "root" : ({ 6: "pemilik (u)", 3: "grup (g)", 0: "lainnya (o)" } as Record<number, string>)[cls(u, n)]);

export function FileSim({ embedded }: SimProps) {
  const { say, setHints } = useKernel();
  const [nodes, setNodes] = useState<N[]>(() => ORIG.map((x) => ({ ...x })));
  const [sel, setSel] = useState(3);
  const [user, setUser] = useState(0);
  const [octIn, setOctIn] = useState<string | null>(null);

  useEffect(() => {
    say("Tiga angka oktal mewakili pemilik, grup, dan lainnya. Pilih berkas, ubah izinnya, lalu coba akses sebagai pengguna berbeda.", "menunjuk", "tip");
    setHints([
      "Baca mode oktal per angka: pemilik, grup, lainnya. r bernilai 4, w bernilai 2, x bernilai 1.",
      "Untuk membuka sebuah berkas kamu juga butuh izin x di setiap direktori di atasnya. Coba cabut x dari /home/mahasiswa untuk pengguna dosen.",
    ]);
    return () => setHints(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const byId = (id: number) => nodes.find((x) => x.id === id)!;
  const chain = (n: N) => {
    const a: N[] = [];
    let c: N | null = n;
    while (c) {
      a.unshift(c);
      c = c.parent === null ? null : byId(c.parent);
    }
    return a;
  };
  const path = (n: N) => {
    const c = chain(n);
    return c.length === 1 ? "/" : "/" + c.slice(1).map((x) => x.name).join("/");
  };
  const access = (u: U, n: N, bit: number | "wx", need: string) => {
    for (const a of chain(n).slice(0, -1))
      if (!can(u, a, 1)) return { ok: false, why: `ditolak di ${path(a)}: direktori itu butuh izin x untuk dilewati` };
    const ok = bit === "wx" ? can(u, n, 2) && can(u, n, 1) : can(u, n, bit);
    return ok ? { ok: true, why: `diizinkan sebagai ${who(u, n)}` } : { ok: false, why: `ditolak: ${who(u, n)} tidak punya izin ${need}` };
  };

  const n = byId(sel);
  const u = USERS[user];
  const setMode = (mode: number) => setNodes((ns) => ns.map((x) => (x.id === sel ? { ...x, mode } : x)));
  const rows: [number | "wx", string, string][] =
    n.type === "f"
      ? [[4, "r (baca)", `cat ${n.name}`], [2, "w (tulis)", `nano ${n.name}`], [1, "x (jalankan)", `./${n.name}`]]
      : [[4, "r (lihat isi)", `ls ${n.name}`], [1, "x (masuk)", `cd ${n.name}`], ["wx", "w dan x (buat atau hapus berkas)", `touch ${n.name === "/" ? "" : n.name + "/"}baru.txt`]];

  const walk = (id: number, d: number): React.ReactNode[] => {
    const x = byId(id);
    return [
      <button key={id} className={`trow${x.id === sel ? " on" : ""}`} type="button" style={{ paddingLeft: 8 + d * 18 }}
        onClick={() => { setSel(x.id); setOctIn(null); say(`${path(x)}: ${x.type === "d" ? "direktori" : "berkas"} milik ${x.owner}:${x.group} dengan izin ${ls(x)}. Ganti pengguna untuk melihat siapa yang boleh apa.`, "menunjuk"); }}>
        <span className="mono">{x.type === "d" ? (x.name === "/" ? "/" : x.name + "/") : x.name}</span>
        <span className="ls">{ls(x)}</span>
      </button>,
      ...nodes.filter((c) => c.parent === id).flatMap((c) => walk(c.id, d + 1)),
    ];
  };

  return (
    <div className={`grid2${embedded ? " embedded" : ""}`}>
      <div className="stack">
        <Card title="Pohon direktori">
          <div>{walk(0, 0)}</div>
          <p className="muted sm" style={{ marginTop: 8 }}>Klik berkas atau direktori untuk memilihnya.</p>
        </Card>
        <Card title="Linux dan Windows">
          <p className="sm">Linux <b className="mono">{path(n)}</b><br />Windows <b className="mono" style={{ wordBreak: "break-all" }}>{n.win}</b></p>
          <p className="muted sm" style={{ marginTop: 8 }}>Windows tidak memakai tiga kelompok rwx. Izinnya berupa ACL: daftar aturan per pengguna atau grup (klik kanan, Properties, Security).</p>
        </Card>
      </div>
      <div className="stack">
        <Card title="Kernel VFS &amp; Storage Disk">
          {(() => {
            const anyOk = rows.some(([bit, need]) => access(u, n, bit, need).ok);
            return (
              <HwFrame
                device={`KERNEL VFS · DISK · ${oct(n.mode)}`}
                led={anyOk ? "ok" : "bad"}
                pulse={anyOk}
                captionLeft={`Pengguna: ${u.n} (${who(u, n)})`}
                captionRight={anyOk ? "AKSES DIIZINKAN" : "AKSES DITOLAK"}
                statusText={
                  anyOk
                    ? `Kernel VFS mengizinkan ${u.n} mengakses ${path(n)} di Storage Disk.`
                    : `Kernel VFS memblokir ${u.n} sebelum menyentuh blok ${path(n)} di Storage Disk.`
                }
              >
                <svg className="hw-svg" viewBox="0 0 520 116" role="img" aria-label={`Ilustrasi Kernel VFS memeriksa izin ${u.n} ke ${path(n)}`}>
                  <rect x="10" y="20" width="124" height="76" rx="10" className="hw-chip-box active" />
                  <text x="72" y="48" textAnchor="middle" className="hw-lbl">Proses ({u.n})</text>
                  <text x="72" y="68" textAnchor="middle" className="hw-sub">{who(u, n)}</text>

                  <path d="M136 58 H182" className="hw-bus active" />

                  <rect x="184" y="20" width="152" height="76" rx="10" className={`hw-chip-box${anyOk ? " ok" : " bad"}`} />
                  <text x="260" y="46" textAnchor="middle" className="hw-lbl">Kernel VFS Gate</text>
                  <text x="260" y="64" textAnchor="middle" className="hw-sub">{ls(n)} ({oct(n.mode)})</text>
                  <text x="260" y="80" textAnchor="middle" className="hw-sub">{anyOk ? "LOLOS CEK" : "BLOKIR"}</text>

                  <path d="M338 58 H384" className={`hw-bus${anyOk ? " ok" : ""}`} />

                  <rect x="386" y="20" width="124" height="76" rx="10" className={`hw-chip-box${anyOk ? " ok" : ""}`} />
                  <text x="448" y="48" textAnchor="middle" className="hw-lbl">Storage Disk</text>
                  <text x="448" y="68" textAnchor="middle" className="hw-sub">{n.name}</text>
                </svg>
              </HwFrame>
            );
          })()}
        </Card>
        <Card title="Izin akses">
          <div className="row" style={{ marginBottom: 8 }}><span className="mono" style={{ wordBreak: "break-all" }}>{path(n)}</span></div>
          <div className="stat" style={{ marginBottom: 10 }}>
            <div><b>{ls(n)}</b><span>ls -l</span></div>
            <div><b>{oct(n.mode)}</b><span>mode oktal</span></div>
          </div>
          <div className="sm" style={{ marginBottom: 8 }}>Pemilik <b>{n.owner}</b>, grup <b>{n.group}</b></div>
          <div className="pgrid">
            <span />
            <span className="h">r (baca)</span><span className="h">w (tulis)</span><span className="h">x (jalan)</span>
            {([["u", "Pemilik", 6], ["g", "Grup", 3], ["o", "Lainnya", 0]] as const).map(([c, l, s]) => (
              <span key={c} style={{ display: "contents" }}>
                <span>{l}</span>
                {(["r", "w", "x"] as const).map((b, i) => (
                  <label key={b}>
                    <input type="checkbox" aria-label={`${l} ${b}`} checked={!!((n.mode >> s) & (4 >> i))}
                      onChange={(e) => {
                        const bit = 4 >> i;
                        const mode = e.target.checked ? n.mode | (bit << s) : n.mode & ~(bit << s);
                        setMode(mode);
                        setOctIn(null);
                        say(`chmod ${oct(mode)} ${n.name}. Lihat hasilnya di daftar akses.`, "menunjuk");
                      }} />
                  </label>
                ))}
              </span>
            ))}
          </div>
          <label className="fld">
            Atau ketik mode oktal (mis. 754)
            <input className="mono" style={{ width: 100 }} maxLength={3} inputMode="numeric" value={octIn ?? oct(n.mode)}
              onChange={(e) => { setOctIn(e.target.value); if (/^[0-7]{3}$/.test(e.target.value)) setMode(parseInt(e.target.value, 8)); }}
              onBlur={() => setOctIn(null)} />
          </label>
          <div className="sm mono">chmod {oct(n.mode)} {n.name === "/" ? "/" : n.name}</div>
        </Card>
        <Card title="Coba akses sebagai">
          <label className="fld">
            Pengguna
            <select value={user} onChange={(e) => { const i = +e.target.value; setUser(i); say(`Sebagai ${USERS[i].n}, kamu termasuk kelompok ${who(USERS[i], n)} untuk ${n.name}.`, "menunjuk"); }}>
              {USERS.map((x, i) => <option key={i} value={i}>{x.l}</option>)}
            </select>
          </label>
          <div className="acts">
            {rows.map(([bit, need, cmd]) => {
              const r = access(u, n, bit, need);
              return (
                <div className="act" key={cmd}>
                  <Pill kind={r.ok ? "ok" : "bad"}>{r.ok ? "Boleh" : "Ditolak"}</Pill>
                  <div><code>{cmd}</code><div className="sm muted">{r.why}</div></div>
                </div>
              );
            })}
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn ghost sm" type="button" onClick={() => { setNodes(ORIG.map((x) => ({ ...x }))); setOctIn(null); say("Izin dikembalikan seperti semula.", "netral"); }}>Kembalikan izin awal</button>
          </div>
        </Card>
      </div>
    </div>
  );
}
