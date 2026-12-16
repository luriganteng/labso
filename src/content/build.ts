import type {
  Calc,
  Card,
  Compute,
  Lesson,
  Match,
  Mcq,
  Order,
  Short,
  Table,
  TrueFalse,
} from "./types";
import type { ForkStmt } from "@/lib/sim/algo";

type Extra = { table?: Table; code?: string };

export const mcq = (
  id: string,
  prompt: string,
  options: string[],
  answer: number,
  explanation: string,
  h1: string,
  h2: string,
  extra: Extra = {},
): Mcq => ({ id, type: "mcq", prompt, options, answer, explanation, hints: [h1, h2], ...extra });

export const tf = (
  id: string,
  prompt: string,
  answer: boolean,
  explanation: string,
  h1: string,
  h2: string,
  extra: Extra = {},
): TrueFalse => ({ id, type: "tf", prompt, answer, explanation, hints: [h1, h2], ...extra });

export const short = (
  id: string,
  prompt: string,
  answers: string[],
  explanation: string,
  h1: string,
  h2: string,
  extra: Extra & { placeholder?: string } = {},
): Short => ({ id, type: "short", prompt, answers, explanation, hints: [h1, h2], ...extra });

export const match = (
  id: string,
  prompt: string,
  pairs: [string, string][],
  explanation: string,
  h1: string,
  h2: string,
): Match => ({ id, type: "match", prompt, pairs, explanation, hints: [h1, h2] });

export const order = (
  id: string,
  prompt: string,
  items: string[],
  explanation: string,
  h1: string,
  h2: string,
): Order => ({ id, type: "order", prompt, items, explanation, hints: [h1, h2] });

export const calc = (
  id: string,
  prompt: string,
  compute: Compute,
  explanation: string,
  h1: string,
  h2: string,
  extra: Extra & { unit?: string; decimals?: number } = {},
): Calc => ({ id, type: "calc", prompt, compute, explanation, hints: [h1, h2], ...extra });

export const card = (c: Card): Card => c;

export const lesson = (l: Lesson): Lesson => l;

/* Pembantu untuk soal fork(). */
export const fk = (
  id: number,
  guard?: { fork: number; as: "child" | "parent" },
): ForkStmt => ({ t: "fork", id, guard });
export const pr = (guard?: { fork: number; as: "child" | "parent" }): ForkStmt => ({
  t: "print",
  guard,
});
