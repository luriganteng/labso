import type { Metadata } from "next";
import Link from "next/link";
import { SIM_META } from "@/components/sim/meta";
import { Kernel } from "@/components/kernel/Kernel";
import { GuidedTour } from "@/components/site/GuidedTour";

const simulationHubTour = [
  { selector: ".hub-head", title: "Laboratorium bebas akun", text: "Semua simulasi bisa dicoba tanpa membuat akun. Kernel akan menemani Anda memahami konsepnya." },
  { selector: ".sim-hub-list", title: "Pilih topik", text: "Setiap kartu membuka simulasi berbeda. Pilih topik yang ingin Anda eksplorasi." },
];

export const metadata: Metadata = { title: "Simulasi" };

export default function SimHub() {
  return (
    <main className="wrap">
      <GuidedTour id="simulation-hub" steps={simulationHubTour} />
      <div className="hub-head">
        <Kernel expr="menunjuk" size={90} />
        <div>
          <h1>Lab simulasi</h1>
          <p className="muted">Coba sendiri cara kerja penjadwalan, proses, memori, disk, dan berkas. Bebas dipakai tanpa akun.</p>
        </div>
      </div>
      <div className="feat-grid sim-hub-list">
        {SIM_META.map((s) => (
          <Link key={s.id} href={`/simulasi/${s.id}`} className="card linkcard">
            <h3>{s.title}</h3>
            <p className="sm muted">{s.blurb}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
