"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type HintFrequency = "sering" | "secukupnya" | "diminta";
export type ThemePref = "system" | "light" | "dark";
export type Settings = { hintFrequency: HintFrequency; soundOn: boolean; theme: ThemePref };

export const DEFAULT_SETTINGS: Settings = { hintFrequency: "secukupnya", soundOn: true, theme: "system" };
const LS_KEY = "so-settings-v1";

type Ctx = {
  settings: Settings;
  loggedIn: boolean;
  update: (patch: Partial<Settings>) => void;
};
const AppCtx = createContext<Ctx>({ settings: DEFAULT_SETTINGS, loggedIn: false, update: () => {} });

function applyTheme(t: ThemePref) {
  const el = document.documentElement;
  if (t === "system") el.removeAttribute("data-theme");
  else el.setAttribute("data-theme", t);
}

export function AppProvider({
  initial,
  loggedIn,
  children,
}: {
  initial: Settings | null;
  loggedIn: boolean;
  children: React.ReactNode;
}) {
  const [settings, setSettings] = useState<Settings>(initial ?? DEFAULT_SETTINGS);

  // Tamu: ambil dari localStorage setelah mount.
  useEffect(() => {
    if (initial) return;
    try {
      const raw = localStorage.getItem(LS_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(raw) });
    } catch {
      /* abaikan */
    }
  }, [initial]);

  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme]);

  const update = useCallback(
    (patch: Partial<Settings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        try {
          localStorage.setItem(LS_KEY, JSON.stringify(next));
        } catch {
          /* abaikan */
        }
        return next;
      });
      if (loggedIn) {
        void fetch("/api/settings", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(patch),
        }).catch(() => {});
      }
    },
    [loggedIn],
  );

  const value = useMemo(() => ({ settings, loggedIn, update }), [settings, loggedIn, update]);
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export const useApp = () => useContext(AppCtx);
