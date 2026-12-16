"use client";

import type { ReactNode } from "react";

export const PC = (i: number) => `var(--p${((i % 8) + 8) % 8 + 1})`;
export const num = (v: string | number, d = 0) => {
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : d;
};
export const fmt = (n: number) =>
  Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
export const bin4 = (n: number) => n.toString(2).padStart(4, "0");
export const list = (s: string) =>
  String(s)
    .split(/[,\s]+/)
    .map(Number)
    .filter((n) => Number.isFinite(n) && String(n) !== "");
export const pidIndex = (pid: string) => Number(pid.slice(1)) - 1;

export type SimProps = {
  preset?: string;
  tab?: string;
  embedded?: boolean;
};

export function SubTabs({
  items,
  value,
  onChange,
}: {
  items: [string, string][];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="subtabs" role="tablist">
      {items.map(([id, label]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          className={value === id ? "on" : ""}
          onClick={() => onChange(id)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function Stepper({
  onStep,
  onAll,
  onReset,
  onPlay,
  playing,
}: {
  onStep: () => void;
  onAll: () => void;
  onReset: () => void;
  onPlay?: () => void;
  playing?: boolean;
}) {
  return (
    <div className="row">
      <button className="btn" type="button" onClick={onStep}>
        Langkah
      </button>
      {onPlay && (
        <button className="btn ghost" type="button" onClick={onPlay}>
          {playing ? "Jeda" : "Putar"}
        </button>
      )}
      <button className="btn ghost" type="button" onClick={onAll}>
        Langsung selesai
      </button>
      <button className="btn ghost" type="button" onClick={onReset}>
        Ulangi
      </button>
    </div>
  );
}

export function Pill({ kind, children }: { kind: "ok" | "bad" | "warn"; children: ReactNode }) {
  return <span className={`pill ${kind}`}>{children}</span>;
}

export function Chip({ i, children }: { i: number; children: ReactNode }) {
  return (
    <span className="chip" style={{ background: PC(i) }}>
      {children}
    </span>
  );
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="card">
      {title && <h3>{title}</h3>}
      {children}
    </div>
  );
}

export function HwFrame({
  device,
  statusText,
  led = "ok",
  pulse = false,
  captionLeft,
  captionRight,
  children,
}: {
  device: string;
  statusText?: string;
  led?: "ok" | "warn" | "bad" | "idle";
  pulse?: boolean;
  captionLeft?: ReactNode;
  captionRight?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div className="hw-panel">
        <div className="hw-top">
          <span>{device}</span>
          <span className="hw-badge">
            <span className={`hw-led ${led}${pulse ? " pulse" : ""}`} aria-hidden="true" />
          </span>
        </div>
        {children}
        {(captionLeft || captionRight) && (
          <div className="hw-caption">
            <span>{captionLeft}</span>
            {captionRight && <b>{captionRight}</b>}
          </div>
        )}
      </div>
      {statusText && <div className="hw-status">{statusText}</div>}
    </>
  );
}
