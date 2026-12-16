"use client";

import { useEffect, useState } from "react";
import { Kernel } from "@/components/kernel/Kernel";

const TOUR_KEY = "lab-so-tour-complete-v1";
const steps = [
  { selector: ".site-header", title: "Navigasi utama", text: "Dari sini Anda bisa membuka jalur Belajar, mencoba Simulasi, atau melihat Profil." },
  { selector: ".hero", title: "Mulai dari sini", text: "Pilih Mulai belajar untuk masuk ke materi, atau Coba simulasi kalau mau langsung bereksperimen." },
  { selector: "[aria-labelledby=fitur]", title: "Cara belajar", text: "Materi singkat, kuis, dan simulasi dirancang supaya konsep Sistem Operasi lebih gampang dipahami." },
  { selector: "[aria-labelledby=jalur]", title: "Jalur belajar", text: "Materi dibagi menjadi unit dan pelajaran. Mulailah dari unit pertama, lalu lanjutkan sesuai progres Anda." },
  { selector: "[aria-labelledby=sims]", title: "Laboratorium simulasi", text: "Di sini tersedia simulasi algoritma. Anda bisa mengubah masukan dan melihat hasilnya langsung. Selamat belajar!" },
];

export function FirstVisitTour() {
  const [step, setStep] = useState<number | null>(null);

  useEffect(() => {
    if (window.localStorage.getItem(TOUR_KEY) !== "done") setStep(0);
  }, []);

  useEffect(() => {
    if (step === null) return;
    const target = document.querySelector<HTMLElement>(steps[step].selector);
    target?.classList.add("tour-target");
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    return () => target?.classList.remove("tour-target");
  }, [step]);

  function close() {
    window.localStorage.setItem(TOUR_KEY, "done");
    setStep(null);
  }

  if (step === null) return null;
  const current = steps[step];
  return (
    <>
      <div className="tour-shade" aria-hidden="true" />
      <section className="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title">
        <Kernel expr="menunjuk" size={62} decorative />
        <div className="tour-copy">
          <p className="eyebrow">Kenalan dengan Lab SO · {step + 1}/{steps.length}</p>
          <h2 id="tour-title">{current.title}</h2>
          <p>{current.text}</p>
          <div className="tour-actions">
            <button className="btn ghost sm" onClick={close}>Lewati tur</button>
            <button className="btn sm" onClick={() => step === steps.length - 1 ? close() : setStep(step + 1)}>
              {step === steps.length - 1 ? "Mulai belajar" : "Lanjut"}
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
