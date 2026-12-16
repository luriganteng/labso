import type {
  DiskAlgo,
  FitAlgo,
  ForkStmt,
  IoMethod,
  PageTable,
  ReplAlgo,
  SchedAlgo,
} from "@/lib/sim/algo";

export type Expr =
  | "netral"
  | "senang"
  | "berpikir"
  | "semangat"
  | "menyemangati"
  | "menunjuk";

export type Table = { headers: string[]; rows: (string | number)[][] };

export type SimId = "cpu" | "fork" | "memori" | "disk" | "berkas" | "thread" | "io";

/** Simulasi yang ditanam di dalam kartu pelajaran. */
export type SimRef = {
  id: SimId;
  /** Contoh soal awal (khusus CPU). */
  preset?: "fcfs" | "sjf" | "srtf" | "prio" | "rr";
  /** Sub-tab awal untuk simulasi yang punya beberapa tab. */
  tab?: string;
};

export type Card = {
  title: string;
  /** Paragraf. Mendukung **tebal** dan `kode`. */
  body: string[];
  analogy?: string;
  terms?: string[];
  table?: Table;
  code?: string;
  sim?: SimRef;
  kernel?: { text: string; expr?: Expr };
};

/** Soal hitung yang jawabannya dihitung langsung oleh algoritma simulasi. */
export type Compute =
  | {
      kind: "sched";
      algo: SchedAlgo;
      q?: number;
      /** [datang, burst, prioritas] */
      procs: [number, number, number][];
      metric: "wt" | "tat" | "rt";
    }
  | {
      kind: "disk";
      algo: DiskAlgo;
      head: number;
      reqs: number[];
      maxC: number;
      dir?: "up" | "down";
      countJump?: boolean;
    }
  | { kind: "pagefault"; algo: ReplAlgo; frames: number; refs: number[] }
  | { kind: "forkcount"; prog: ForkStmt[] }
  | { kind: "forkprints"; prog: ForkStmt[] }
  | {
      kind: "paging";
      size: number;
      table: PageTable;
      addr: number;
      field?: "phys" | "page" | "offset" | "frame";
    }
  | {
      kind: "alloc";
      blocks: number[];
      reqs: number[];
      algo: FitAlgo;
      mode: "static" | "dynamic";
      metric: "placed" | "internal" | "external";
    }
  | {
      kind: "thread";
      durations: number[];
      cores: number;
      metric: "makespan" | "speedup";
    }
  | {
      kind: "io";
      method: IoMethod;
      words: number;
      devTime: number;
      intCost: number;
      dmaSetup: number;
      metric: "busy" | "total" | "free";
    }
  | { kind: "const"; value: number };

type Base = {
  id: string;
  prompt: string;
  table?: Table;
  code?: string;
  /** Penjelasan setelah menjawab. Soal hitung boleh memakai {ans}. */
  explanation: string;
  /** Petunjuk bertahap: pertama samar, kedua lebih jelas. */
  hints: [string, string];
};

export type Mcq = Base & { type: "mcq"; options: string[]; answer: number };
export type TrueFalse = Base & { type: "tf"; answer: boolean };
export type Short = Base & {
  type: "short";
  answers: string[];
  placeholder?: string;
};
export type Match = Base & { type: "match"; pairs: [string, string][] };
export type Order = Base & { type: "order"; items: string[] };
export type Calc = Base & {
  type: "calc";
  compute: Compute;
  unit?: string;
  decimals?: number;
};

export type Question = Mcq | TrueFalse | Short | Match | Order | Calc;

export type Lesson = {
  id: string;
  title: string;
  blurb: string;
  /** Pelajaran yang intinya simulasi. Ditandai di jalur belajar. */
  kind: "materi" | "simulasi";
  cards: Card[];
  questions: Question[];
};

export type Unit = {
  id: string;
  title: string;
  blurb: string;
  cpmk: string;
  minggu: string;
  /** Nomor warna 1-8 dari palet proses. */
  accent: number;
  lessons: Lesson[];
};
