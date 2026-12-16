"use client";

import { useEffect, useState } from "react";
import { Kernel } from "@/components/kernel/Kernel";

export type TourStep = { selector: string; title: string; text: string };

export function GuidedTour({ id, steps }: { id: string; steps: TourStep[] }) {
  const [step, setStep] = useState<number | null>(null);
  const key = `lab-so-tour-${id}-v1`;

  useEffect(() => {
    if (window.localStorage.getItem(key) !== "done") setStep(0);
  }, [key]);

  useEffect(() => {
    if (step === null) return;
    const target = document.querySelector<HTMLElement>(steps[step]?.selector);
    target?.classList.add("tour-target");
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    return () => target?.classList.remove("tour-target");
  }, [step, steps]);

  function close() {
    window.localStorage.setItem(key, "done");
    setStep(null);
  }

  if (step === null || !steps[step]) return null;
  const current = steps[step];
  return (
    <>
      <div className="tour-shade" aria-hidden="true" />
      <section className="tour-card" role="dialog" aria-modal="true" aria-labelledby={`tour-title-${id}`}>
        <Kernel expr="menunjuk" size={62} decorative />
        <div className="tour-copy">
          <p className="eyebrow">Panduan Kernel · {step + 1}/{steps.length}</p>
          <h2 id={`tour-title-${id}`}>{current.title}</h2>
          <p>{current.text}</p>
          <div className="tour-actions">
            <button className="btn ghost sm" onClick={close}>Lewati</button>
            <button className="btn sm" onClick={() => step === steps.length - 1 ? close() : setStep(step + 1)}>
              {step === steps.length - 1 ? "Selesai" : "Lanjut"}
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
