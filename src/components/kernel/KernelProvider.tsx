"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Expr } from "@/content/types";
import { useApp } from "@/components/AppProvider";

/**
 * feedback = reaksi langsung atas tindakan pengguna (selalu tampil)
 * tip      = arahan awal / catatan kartu (tampil di "sering" dan "secukupnya")
 * chatter  = celoteh tambahan (hanya "sering")
 */
export type SayLevel = "feedback" | "tip" | "chatter";

export type KMsg = { text: string; expr: Expr; n: number };

type Ctx = {
  msg: KMsg;
  say: (text: string, expr?: Expr, level?: SayLevel) => void;
  /** Daftarkan petunjuk bertahap untuk konteks sekarang. */
  setHints: (hints: string[] | null, onUse?: (index: number) => void) => void;
  hintCount: number;
  hintShown: number;
  nextHint: () => void;
};

const DEFAULT_MSG: KMsg = { text: "Halo, saya Kernel. Saya akan menemani Anda belajar.", expr: "senang", n: 0 };

const KCtx = createContext<Ctx>({
  msg: DEFAULT_MSG,
  say: () => {},
  setHints: () => {},
  hintCount: 0,
  hintShown: 0,
  nextHint: () => {},
});

const ALLOWED: Record<string, SayLevel[]> = {
  sering: ["feedback", "tip", "chatter"],
  secukupnya: ["feedback", "tip"],
  diminta: ["feedback"],
};

export function KernelProvider({ children, initial }: { children: React.ReactNode; initial?: KMsg }) {
  const { settings } = useApp();
  const [msg, setMsg] = useState<KMsg>(initial ?? DEFAULT_MSG);
  const [hintCount, setHintCount] = useState(0);
  const [hintShown, setHintShown] = useState(0);
  const hints = useRef<string[] | null>(null);
  const onUse = useRef<((i: number) => void) | undefined>(undefined);
  const shown = useRef(0);
  const n = useRef(1);
  const freq = useRef(settings.hintFrequency);
  useEffect(() => {
    freq.current = settings.hintFrequency;
  }, [settings.hintFrequency]);

  const say = useCallback((text: string, expr: Expr = "netral", level: SayLevel = "feedback") => {
    if (!(ALLOWED[freq.current] ?? ALLOWED.secukupnya).includes(level)) return;
    setMsg({ text, expr, n: n.current++ });
  }, []);

  const setHints = useCallback((h: string[] | null, cb?: (i: number) => void) => {
    hints.current = h && h.length ? h : null;
    onUse.current = cb;
    shown.current = 0;
    setHintCount(h?.length ?? 0);
    setHintShown(0);
  }, []);

  const nextHint = useCallback(() => {
    const h = hints.current;
    if (!h) return;
    const i = shown.current % h.length;
    shown.current = i + 1;
    setHintShown(Math.min(shown.current, h.length));
    onUse.current?.(i);
    setMsg({ text: h[i], expr: i ? "berpikir" : "menunjuk", n: n.current++ });
  }, []);

  const value = useMemo(
    () => ({ msg, say, setHints, hintCount, hintShown, nextHint }),
    [msg, say, setHints, hintCount, hintShown, nextHint],
  );
  return <KCtx.Provider value={value}>{children}</KCtx.Provider>;
}

export const useKernel = () => useContext(KCtx);
