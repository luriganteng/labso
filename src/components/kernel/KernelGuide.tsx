"use client";

import { Kernel } from "./Kernel";
import { useKernel } from "./KernelProvider";

/** Maskot + gelembung bicara + tombol petunjuk. */
export function KernelGuide({ compact = false }: { compact?: boolean }) {
  const { msg, hintCount, hintShown, nextHint } = useKernel();
  return (
    <section className={`guide${compact ? " compact" : ""}`} aria-live="polite" aria-label="Kernel, pemandu">
      <div key={msg.n} className="kmascot pop">
        <Kernel expr={msg.expr} size={compact ? 56 : 72} />
      </div>
      <div className="bubble">
        <div id="ktext">{msg.text}</div>
        {hintCount > 0 && (
          <div className="bubble-actions">
            <button type="button" className="btn ghost sm" onClick={nextHint}>
              Minta petunjuk
            </button>
            {hintShown > 0 && (
              <span className="muted sm">
                Petunjuk {hintShown} dari {hintCount}
              </span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
