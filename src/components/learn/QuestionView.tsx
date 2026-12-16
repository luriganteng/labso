"use client";

import { useEffect, useRef, useState } from "react";
import type { Question } from "@/content/types";
import { CodeBlock, DataTable, RichText } from "@/components/RichText";

export type CalcInfo = { value: number; text: string };

export type CheckFn = () => boolean;
export type ReportFn = (ready: boolean, check: CheckFn | null) => void;

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s/.+-]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

/** Teks jawaban benar untuk panel umpan balik. */
export function correctText(q: Question, calc?: CalcInfo): string {
  switch (q.type) {
    case "mcq": return q.options[q.answer];
    case "tf": return q.answer ? "Benar" : "Salah";
    case "short": return q.answers[0];
    case "match": return q.pairs.map((p) => `${p[0]} → ${p[1]}`).join("; ");
    case "order": return q.items.join(" → ");
    case "calc": return `${calc?.text ?? "?"}${q.unit ? " " + q.unit : ""}`;
  }
}

type Props = {
  q: Question;
  calc?: CalcInfo;
  locked: boolean;
  /** Dipanggil tiap kali kesiapan jawaban berubah. */
  report: ReportFn;
  /** Enter pada isian teks. */
  onSubmit: () => void;
};

export function QuestionView({ q, calc, locked, report, onSubmit }: Props) {
  return (
    <div className="qview">
      <h2 className="q-prompt"><RichText text={q.prompt} /></h2>
      {q.table && <DataTable table={q.table} />}
      {q.code && <CodeBlock code={q.code} />}
      {q.type === "mcq" && <Mcq key={q.id} q={q} locked={locked} report={report} />}
      {q.type === "tf" && <Tf key={q.id} q={q} locked={locked} report={report} />}
      {q.type === "short" && <ShortQ key={q.id} q={q} locked={locked} report={report} onSubmit={onSubmit} />}
      {q.type === "calc" && <CalcQ key={q.id} q={q} calc={calc} locked={locked} report={report} onSubmit={onSubmit} />}
      {q.type === "match" && <MatchQ key={q.id} q={q} locked={locked} report={report} />}
      {q.type === "order" && <OrderQ key={q.id} q={q} locked={locked} report={report} />}
    </div>
  );
}

type Sub<T extends Question> = { q: T; locked: boolean; report: ReportFn };

function Mcq({ q, locked, report }: Sub<Extract<Question, { type: "mcq" }>>) {
  const [order, setOrder] = useState<number[] | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setOrder(shuffle(q.options.map((_, i) => i))), [q.options]);
  useEffect(() => {
    report(sel !== null, sel === null ? null : () => sel === q.answer);
  }, [sel, q.answer, report]);
  if (!order) return <div className="opts" aria-busy="true" />;
  return (
    <div className="opts" role="radiogroup" aria-label="Pilihan jawaban">
      {order.map((oi, n) => (
        <button
          key={oi}
          type="button"
          role="radio"
          aria-checked={sel === oi}
          disabled={locked}
          className={`opt${sel === oi ? " sel" : ""}${locked && oi === q.answer ? " right" : ""}${locked && sel === oi && oi !== q.answer ? " wrong" : ""}`}
          onClick={() => setSel(oi)}
        >
          <span className="opt-key">{n + 1}</span>
          <span><RichText text={q.options[oi]} /></span>
        </button>
      ))}
    </div>
  );
}

function Tf({ q, locked, report }: Sub<Extract<Question, { type: "tf" }>>) {
  const [sel, setSel] = useState<boolean | null>(null);
  useEffect(() => {
    report(sel !== null, sel === null ? null : () => sel === q.answer);
  }, [sel, q.answer, report]);
  return (
    <div className="opts tf" role="radiogroup" aria-label="Benar atau salah">
      {[true, false].map((v) => (
        <button
          key={String(v)}
          type="button"
          role="radio"
          aria-checked={sel === v}
          disabled={locked}
          className={`opt${sel === v ? " sel" : ""}${locked && v === q.answer ? " right" : ""}${locked && sel === v && v !== q.answer ? " wrong" : ""}`}
          onClick={() => setSel(v)}
        >
          {v ? "Benar" : "Salah"}
        </button>
      ))}
    </div>
  );
}

function ShortQ({ q, locked, report, onSubmit }: Sub<Extract<Question, { type: "short" }>> & { onSubmit: () => void }) {
  const [v, setV] = useState("");
  useEffect(() => {
    const ok = norm(v) !== "";
    report(ok, ok ? () => q.answers.some((a) => norm(a) === norm(v)) : null);
  }, [v, q.answers, report]);
  return (
    <input
      className="answer-input"
      value={v}
      disabled={locked}
      placeholder={q.placeholder ?? "Ketik jawabanmu"}
      aria-label="Jawaban singkat"
      autoComplete="off"
      autoCapitalize="off"
      spellCheck={false}
      onChange={(e) => setV(e.target.value)}
      onKeyDown={(e) => e.key === "Enter" && onSubmit()}
    />
  );
}

function CalcQ({ q, calc, locked, report, onSubmit }: Sub<Extract<Question, { type: "calc" }>> & { calc?: CalcInfo; onSubmit: () => void }) {
  const [v, setV] = useState("");
  useEffect(() => {
    const n = parseFloat(v.replace(",", "."));
    const ok = Number.isFinite(n) && !!calc;
    report(
      ok,
      ok
        ? () => {
            const tol = Number.isInteger(calc!.value) ? 1e-9 : 0.011;
            return Math.abs(n - calc!.value) <= tol;
          }
        : null,
    );
  }, [v, calc, report]);
  return (
    <div className="row">
      <input
        className="answer-input num"
        inputMode="decimal"
        value={v}
        disabled={locked}
        placeholder="Angka"
        aria-label="Jawaban angka"
        autoComplete="off"
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && onSubmit()}
      />
      {q.unit && <span className="muted">{q.unit}</span>}
    </div>
  );
}

function MatchQ({ q, locked, report }: Sub<Extract<Question, { type: "match" }>>) {
  const n = q.pairs.length;
  const [rightOrder, setRightOrder] = useState<number[]>(() => q.pairs.map((_, i) => i));
  const [mounted, setMounted] = useState(false);
  const [pairs, setPairs] = useState<Record<number, number>>({}); // kiri -> kanan (indeks asli)
  const [leftSel, setLeftSel] = useState<number | null>(null);
  useEffect(() => {
    setRightOrder(shuffle(q.pairs.map((_, i) => i)));
    setMounted(true);
  }, [q.pairs]);
  const done = Object.keys(pairs).length === n;
  useEffect(() => {
    report(done, done ? () => Object.entries(pairs).every(([l, r]) => Number(l) === r) : null);
  }, [pairs, done, report]);
  const usedRight = new Set(Object.values(pairs));
  const color = (l: number) => `var(--p${(l % 8) + 1})`;
  const leftOf = (r: number) => Object.entries(pairs).find(([, rr]) => rr === r)?.[0];

  const tapLeft = (l: number) => {
    if (locked) return;
    if (pairs[l] !== undefined) {
      const { [l]: _drop, ...rest } = pairs;
      void _drop;
      setPairs(rest);
      setLeftSel(l);
    } else setLeftSel(leftSel === l ? null : l);
  };
  const tapRight = (r: number) => {
    if (locked) return;
    const owner = leftOf(r);
    if (owner !== undefined) {
      const { [Number(owner)]: _drop, ...rest } = pairs;
      void _drop;
      setPairs(rest);
      return;
    }
    if (leftSel === null) return;
    setPairs({ ...pairs, [leftSel]: r });
    setLeftSel(null);
  };
  if (!mounted) return <div className="match" aria-busy="true" />;
  return (
    <div>
      <p className="muted sm" style={{ marginBottom: 8 }}>Ketuk satu di kiri, lalu pasangannya di kanan. Ketuk lagi untuk melepas.</p>
      <div className="match">
        <div className="match-col">
          {q.pairs.map((p, l) => {
            const paired = pairs[l] !== undefined;
            const wrong = locked && paired && pairs[l] !== l;
            return (
              <button key={l} type="button" disabled={locked} className={`mchip${leftSel === l ? " sel" : ""}${wrong ? " wrong" : ""}`}
                style={paired ? { borderColor: color(l), background: `color-mix(in srgb, ${color(l)} 14%, var(--surface))` } : undefined}
                onClick={() => tapLeft(l)}>
                <RichText text={p[0]} />
              </button>
            );
          })}
        </div>
        <div className="match-col">
          {rightOrder.map((r) => {
            const owner = leftOf(r);
            const taken = usedRight.has(r);
            const wrong = locked && owner !== undefined && Number(owner) !== r;
            return (
              <button key={r} type="button" disabled={locked} className={`mchip${wrong ? " wrong" : ""}`}
                style={taken && owner !== undefined ? { borderColor: color(Number(owner)), background: `color-mix(in srgb, ${color(Number(owner))} 14%, var(--surface))` } : undefined}
                onClick={() => tapRight(r)}>
                <RichText text={q.pairs[r][1]} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function OrderQ({ q, locked, report }: Sub<Extract<Question, { type: "order" }>>) {
  const [pool, setPool] = useState<number[]>(() => q.items.map((_, i) => i));
  const [mounted, setMounted] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const target = useRef(q.items.map((_, i) => i));
  useEffect(() => {
    let s = shuffle(target.current);
    for (let t = 0; t < 5 && s.every((v, i) => v === i); t++) s = shuffle(target.current);
    setPool(s);
    setMounted(true);
  }, [q.items]);
  const done = picked.length === q.items.length;
  useEffect(() => {
    report(done, done ? () => picked.every((v, i) => v === i) : null);
  }, [picked, done, report]);
  if (!mounted) return <div className="order" aria-busy="true" />;
  return (
    <div className="order">
      <p className="muted sm">Ketuk item sesuai urutan yang benar. Ketuk item di atas untuk membatalkannya.</p>
      <ol className="order-line" aria-label="Urutanmu">
        {picked.map((v, i) => (
          <li key={v}>
            <button type="button" disabled={locked} className={`mchip${locked ? (v === i ? " right" : " wrong") : ""}`} onClick={() => setPicked(picked.filter((x) => x !== v))}>
              <span className="opt-key">{i + 1}</span><RichText text={q.items[v]} />
            </button>
          </li>
        ))}
        {picked.length === 0 && <li className="muted sm order-empty">Belum ada yang dipilih</li>}
      </ol>
      <div className="order-pool">
        {pool.filter((v) => !picked.includes(v)).map((v) => (
          <button key={v} type="button" disabled={locked} className="mchip" onClick={() => setPicked([...picked, v])}>
            <RichText text={q.items[v]} />
          </button>
        ))}
      </div>
    </div>
  );
}
