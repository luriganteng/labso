"use client";

import Link from "next/link";
import type { SimId } from "@/content/types";
import { KernelGuide } from "@/components/kernel/KernelGuide";
import { Sim } from "./index";
import { SIM_META } from "./meta";
import { GuidedTour } from "@/components/site/GuidedTour";

const simulationTour = [
  { selector: ".tabs", title: "Pilih laboratorium", text: "Tab ini berpindah di antara simulasi CPU, proses, thread, memori, disk, I/O, dan berkas." },
  { selector: ".guide", title: "Kernel siap membantu", text: "Baca arahan singkat Kernel di sini. Jika tersedia, petunjuk bisa diminta saat Anda mencoba simulasi." },
  { selector: ".sim-content", title: "Coba dan amati hasilnya", text: "Ubah nilai atau pilihan pada panel simulasi, lalu jalankan langkahnya. Diagram dan hasil akan mengikuti masukan Anda." },
];

export function SimStage({ id }: { id: SimId }) {
  return (
    <>
      <GuidedTour id="simulations" steps={simulationTour} />
      <nav className="tabs" aria-label="Pilih simulasi">
        {SIM_META.map((s) => (
          <Link key={s.id} href={`/simulasi/${s.id}`} className={`tabs-link${s.id === id ? " on" : ""}`} aria-current={s.id === id ? "page" : undefined}>
            {s.title}
          </Link>
        ))}
      </nav>
      <KernelGuide />
      <div className="sim-content"><Sim key={id} sim={{ id }} /></div>
    </>
  );
}
