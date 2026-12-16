/**
 * Logika algoritma untuk semua simulasi dan soal hitung.
 * Murni TypeScript tanpa DOM, jadi bisa diuji dan dipakai ulang di kuis.
 */

/* ===================== Penjadwalan CPU ===================== */

export type SchedAlgo = "FCFS" | "SJF" | "SRTF" | "PRIO" | "PRIOP" | "RR";

export type SchedProc = {
  pid: string;
  arrival: number;
  burst: number;
  priority: number;
};

export type Tick = { t: number; run: string | null; queue: string[] };
export type Segment = { run: string | null; start: number; end: number };
export type ProcStat = {
  pid: string;
  arrival: number;
  burst: number;
  finish: number;
  tat: number;
  wt: number;
  rt: number;
};
export type SchedResult = {
  ticks: Tick[];
  segments: Segment[];
  stats: ProcStat[];
  total: number;
  avg: { wt: number; tat: number; rt: number };
  switches: number;
};

export function schedule(
  procs: SchedProc[],
  algo: SchedAlgo,
  quantum = 4,
): SchedResult {
  const q = Math.max(1, Math.floor(quantum));
  const rem: Record<string, number> = {};
  const finish: Record<string, number> = {};
  const first: Record<string, number> = {};
  const idx: Record<string, number> = {};
  const pr: Record<string, SchedProc> = {};
  procs.forEach((p, i) => {
    rem[p.pid] = p.burst;
    idx[p.pid] = i;
    pr[p.pid] = p;
  });
  const byArr = (a: string, b: string) =>
    pr[a].arrival - pr[b].arrival || idx[a] - idx[b];

  const ticks: Tick[] = [];
  const rq: string[] = [];
  const added = new Set<string>();
  let t = 0;
  let done = 0;
  let cur: string | null = null;
  let used = 0;
  let guard = 0;

  while (done < procs.length && guard++ < 5000) {
    procs
      .filter((p) => p.arrival <= t && !added.has(p.pid))
      .map((p) => p.pid)
      .sort(byArr)
      .forEach((id) => {
        added.add(id);
        rq.push(id);
      });
    const ready = procs
      .filter((p) => p.arrival <= t && rem[p.pid] > 0)
      .map((p) => p.pid);
    let pick: string | null = null;

    if (algo === "RR") {
      if (cur !== null && rem[cur] === 0) cur = null;
      if (cur !== null && used >= q) {
        rq.push(cur);
        cur = null;
      }
      if (cur === null && rq.length) {
        cur = rq.shift() as string;
        used = 0;
      }
      pick = cur;
    } else if (algo === "FCFS" || algo === "SJF" || algo === "PRIO") {
      if (cur !== null && rem[cur] === 0) cur = null;
      if (cur === null && ready.length) {
        const key =
          algo === "FCFS"
            ? byArr
            : algo === "SJF"
              ? (a: string, b: string) =>
                  pr[a].burst - pr[b].burst || byArr(a, b)
              : (a: string, b: string) =>
                  pr[a].priority - pr[b].priority || byArr(a, b);
        cur = [...ready].sort(key)[0];
      }
      pick = cur;
    } else if (ready.length) {
      const m = (a: string) => (algo === "SRTF" ? rem[a] : pr[a].priority);
      let best = [...ready].sort((a, b) => m(a) - m(b) || byArr(a, b))[0];
      if (cur !== null && ready.includes(cur) && m(cur) === m(best)) best = cur;
      cur = best;
      pick = best;
    }

    if (pick === null) {
      ticks.push({ t, run: null, queue: [] });
      t++;
      continue;
    }
    const queue =
      algo === "RR"
        ? [...rq]
        : ready.filter((x) => x !== pick).sort(byArr);
    if (first[pick] === undefined) first[pick] = t;
    rem[pick]--;
    used++;
    if (rem[pick] === 0) {
      finish[pick] = t + 1;
      done++;
    }
    ticks.push({ t, run: pick, queue });
    t++;
  }

  const segments: Segment[] = [];
  ticks.forEach((k) => {
    const l = segments[segments.length - 1];
    if (l && l.run === k.run) l.end = k.t + 1;
    else segments.push({ run: k.run, start: k.t, end: k.t + 1 });
  });
  const stats: ProcStat[] = procs.map((p) => {
    const tat = finish[p.pid] - p.arrival;
    return {
      pid: p.pid,
      arrival: p.arrival,
      burst: p.burst,
      finish: finish[p.pid],
      tat,
      wt: tat - p.burst,
      rt: first[p.pid] - p.arrival,
    };
  });
  const avg = (k: "wt" | "tat" | "rt") =>
    stats.length ? stats.reduce((a, s) => a + s[k], 0) / stats.length : 0;
  let switches = 0;
  for (let i = 1; i < segments.length; i++) {
    if (segments[i].run && segments[i - 1].run) switches++;
  }
  return {
    ticks,
    segments,
    stats,
    total: ticks.length,
    avg: { wt: avg("wt"), tat: avg("tat"), rt: avg("rt") },
    switches,
  };
}

/* ===================== fork() ===================== */

export type ForkStmt =
  | { t: "fork"; id: number; guard?: { fork: number; as: "child" | "parent" } }
  | { t: "print"; guard?: { fork: number; as: "child" | "parent" } };

export type ForkProc = { pid: number; ppid: number; prints: number };

export function runFork(prog: ForkStmt[]): { procs: ForkProc[]; prints: number } {
  type Internal = ForkProc & { rets: Record<number, "child" | "parent"> };
  const procs: Internal[] = [{ pid: 100, ppid: 0, prints: 0, rets: {} }];
  let next = 101;
  let prints = 0;
  const work: { p: Internal; i: number }[] = [{ p: procs[0], i: 0 }];
  while (work.length) {
    const { p, i: start } = work.shift() as { p: Internal; i: number };
    for (let i = start; i < prog.length; i++) {
      const s = prog[i];
      if (s.guard && p.rets[s.guard.fork] !== s.guard.as) continue;
      if (s.t === "fork") {
        const c: Internal = {
          pid: next++,
          ppid: p.pid,
          prints: 0,
          rets: { ...p.rets, [s.id]: "child" },
        };
        procs.push(c);
        p.rets[s.id] = "parent";
        work.push({ p: c, i: i + 1 });
      } else {
        p.prints++;
        prints++;
      }
    }
  }
  return {
    procs: procs.map(({ pid, ppid, prints: pp }) => ({ pid, ppid, prints: pp })),
    prints,
  };
}

/* ===================== Memori ===================== */

export type FitAlgo = "first" | "best" | "worst";
export type MemSeg = { size: number; pid: string | null; used: number };
export type AllocStep = {
  pid: string;
  size: number;
  pick: number;
  cand: number[];
  memBefore: MemSeg[];
  memAfter: MemSeg[];
};

export function allocate(
  blocks: number[],
  reqs: { pid: string; size: number }[],
  algo: FitAlgo,
  mode: "static" | "dynamic",
): AllocStep[] {
  const mem: MemSeg[] = blocks.map((s) => ({ size: s, pid: null, used: 0 }));
  const steps: AllocStep[] = [];
  for (const r of reqs) {
    const memBefore = mem.map((x) => ({ ...x }));
    const cand: number[] = [];
    mem.forEach((m, i) => {
      if (m.pid === null && m.size >= r.size) cand.push(i);
    });
    let pick = -1;
    if (cand.length) {
      if (algo === "first") pick = cand[0];
      else if (algo === "best")
        pick = cand.reduce((a, b) => (mem[b].size < mem[a].size ? b : a));
      else pick = cand.reduce((a, b) => (mem[b].size > mem[a].size ? b : a));
    }
    if (pick >= 0) {
      const m = mem[pick];
      if (mode === "dynamic" && m.size > r.size) {
        mem.splice(
          pick,
          1,
          { size: r.size, pid: r.pid, used: r.size },
          { size: m.size - r.size, pid: null, used: 0 },
        );
      } else {
        m.pid = r.pid;
        m.used = r.size;
      }
    }
    steps.push({
      pid: r.pid,
      size: r.size,
      pick,
      cand,
      memBefore,
      memAfter: mem.map((x) => ({ ...x })),
    });
  }
  return steps;
}

export type PageTable = (number | null)[];
export type Translation =
  | { error: "range"; total: number }
  | { page: number; offset: number; fault: true; total: number }
  | {
      page: number;
      offset: number;
      frame: number;
      phys: number;
      fault: false;
      total: number;
    };

export function pageTranslate(
  addr: number,
  size: number,
  table: PageTable,
): Translation {
  const total = table.length * size;
  if (!(addr >= 0) || addr >= total) return { error: "range", total };
  const page = Math.floor(addr / size);
  const offset = addr % size;
  const frame = table[page];
  if (frame === null) return { page, offset, fault: true, total };
  return { page, offset, frame, phys: frame * size + offset, fault: false, total };
}

export type ReplAlgo = "FIFO" | "LRU" | "OPT";
export type ReplStep = {
  ref: number;
  slots: (number | null)[];
  fault: boolean;
  evicted: number | null;
  slot: number;
};

export function pageReplace(refs: number[], nf: number, algo: ReplAlgo) {
  const slots: (number | null)[] = Array(nf).fill(null);
  const load: number[] = Array(nf).fill(0);
  const last: number[] = Array(nf).fill(0);
  const steps: ReplStep[] = [];
  const argmin = (a: number[]) => a.reduce((b, v, i) => (v < a[b] ? i : b), 0);
  let faults = 0;
  refs.forEach((r, i) => {
    let s = slots.indexOf(r);
    const fault = s < 0;
    let evicted: number | null = null;
    if (fault) {
      faults++;
      s = slots.indexOf(null);
      if (s < 0) {
        if (algo === "FIFO") s = argmin(load);
        else if (algo === "LRU") s = argmin(last);
        else {
          const nxt = slots.map((p) => {
            const k = refs.indexOf(p as number, i + 1);
            return k < 0 ? Infinity : k;
          });
          const mx = Math.max(...nxt);
          s = slots
            .map((_, j) => j)
            .filter((j) => nxt[j] === mx)
            .reduce((a, b) => (load[b] < load[a] ? b : a));
        }
        evicted = slots[s];
      }
      slots[s] = r;
      load[s] = i;
    }
    last[s] = i;
    steps.push({ ref: r, slots: [...slots], fault, evicted, slot: s });
  });
  return { steps, faults };
}

/* ===================== Disk dan RAID ===================== */

export type DiskAlgo = "FCFS" | "SSTF" | "SCAN" | "CSCAN";

export function diskSchedule(
  reqs: number[],
  head: number,
  algo: DiskAlgo,
  maxC: number,
  dir: "up" | "down",
  countJump: boolean,
) {
  const path: number[] = [head];
  let jump = -1;
  const push = (v: number) => {
    if (path[path.length - 1] !== v) path.push(v);
  };
  const up = reqs.filter((r) => r >= head).sort((a, b) => a - b);
  const down = reqs.filter((r) => r < head).sort((a, b) => b - a);
  if (algo === "FCFS") reqs.forEach(push);
  else if (algo === "SSTF") {
    const left = [...reqs];
    let cur = head;
    while (left.length) {
      let bi = 0;
      left.forEach((r, i) => {
        if (Math.abs(r - cur) < Math.abs(left[bi] - cur)) bi = i;
      });
      cur = left.splice(bi, 1)[0];
      push(cur);
    }
  } else if (algo === "SCAN") {
    if (dir === "up") {
      up.forEach(push);
      push(maxC);
      down.forEach(push);
    } else {
      down.forEach(push);
      push(0);
      up.forEach(push);
    }
  } else if (dir === "up") {
    up.forEach(push);
    push(maxC);
    jump = path.length;
    path.push(0);
    [...down].reverse().forEach(push);
  } else {
    down.forEach(push);
    push(0);
    jump = path.length;
    path.push(maxC);
    [...up].reverse().forEach(push);
  }
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    if (i === jump && !countJump) continue;
    total += Math.abs(path[i] - path[i - 1]);
  }
  return { path, jump, total };
}

export type RaidLevel = 0 | 1 | 5;
export type RaidCell = {
  kind: "data" | "mirror" | "parity";
  label: string;
  val: number;
};
export type RaidCellState = RaidCell & {
  state: "ok" | "recovered" | "lost";
  recVal?: number;
};

export function raidLayout(
  level: RaidLevel,
  nDisks: number,
  stripes: number,
): RaidCell[][] {
  const grid: RaidCell[][] = [];
  let k = 0;
  const val = (i: number) => ((i * 7 + 5) % 15) + 1;
  if (level === 0) {
    for (let s = 0; s < stripes; s++) {
      const row: RaidCell[] = [];
      for (let d = 0; d < nDisks; d++) {
        row.push({ kind: "data", label: "A" + k, val: val(k) });
        k++;
      }
      grid.push(row);
    }
  } else if (level === 1) {
    for (let s = 0; s < stripes; s++) {
      const v = val(s);
      grid.push([
        { kind: "data", label: "A" + s, val: v },
        { kind: "mirror", label: "A" + s + "'", val: v },
      ]);
    }
  } else {
    for (let s = 0; s < stripes; s++) {
      const pd = nDisks - 1 - (s % nDisks);
      const row: RaidCell[] = [];
      const datas: number[] = [];
      for (let d = 0; d < nDisks; d++) {
        if (d === pd) row.push({ kind: "parity", label: "P" + s, val: 0 });
        else {
          const v = val(k);
          row.push({ kind: "data", label: "A" + k, val: v });
          datas.push(v);
          k++;
        }
      }
      row[pd].val = datas.reduce((a, b) => a ^ b, 0);
      grid.push(row);
    }
  }
  return grid;
}

export function raidStatus(
  level: RaidLevel,
  grid: RaidCell[][],
  failed: Set<number>,
) {
  const cells: RaidCellState[][] = grid.map((row) =>
    row.map((c, d): RaidCellState => {
      if (!failed.has(d)) return { ...c, state: "ok" };
      if (level === 0) return { ...c, state: "lost" };
      if (level === 1) {
        const other = d === 0 ? 1 : 0;
        return failed.has(other)
          ? { ...c, state: "lost" }
          : { ...c, state: "recovered", recVal: row[other].val };
      }
      const nFail = row.filter((_, i) => failed.has(i)).length;
      if (nFail >= 2) return { ...c, state: "lost" };
      const rec = row.reduce((a, x, i) => (i === d ? a : a ^ x.val), 0);
      return { ...c, state: "recovered", recVal: rec };
    }),
  );
  const lost = cells.flat().some((c) => c.state === "lost");
  return { cells, lost, degraded: failed.size > 0 && !lost };
}

/* ===================== Thread ===================== */

export type ThreadSeg = { task: number; start: number; end: number };

/** Bagi tugas ke core: tiap tugas masuk ke core yang paling cepat bebas. */
export function threadSchedule(durations: number[], cores: number) {
  const n = Math.max(1, Math.floor(cores));
  const free = Array<number>(n).fill(0);
  const lanes: ThreadSeg[][] = Array.from({ length: n }, () => []);
  durations.forEach((d, task) => {
    let c = 0;
    for (let i = 1; i < n; i++) if (free[i] < free[c]) c = i;
    lanes[c].push({ task, start: free[c], end: free[c] + d });
    free[c] += d;
  });
  const makespan = Math.max(0, ...free);
  const serial = durations.reduce((a, b) => a + b, 0);
  return { lanes, makespan, serial, speedup: makespan ? serial / makespan : 1 };
}

export type RaceOp = "LOCK" | "LOAD" | "ADD" | "STORE" | "UNLOCK";
export type RaceStep = {
  thread: number;
  op: RaceOp;
  reg: [number, number];
  counter: number;
  lockedBy: number | null;
  /** Thread yang mencoba mengambil lock tetapi harus menunggu. */
  blocked: boolean;
};

function lcg(seed: number) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Dua thread masing-masing menjalankan `counter++` sebanyak `incs` kali.
 * Tiap ++ adalah LOAD, ADD, STORE. Penjadwal memilih thread acak (berdasarkan seed).
 */
export function raceRun(incs: number, useLock: boolean, seed: number) {
  const rnd = lcg(seed);
  const ops: RaceOp[] = useLock ? ["LOCK", "LOAD", "ADD", "STORE", "UNLOCK"] : ["LOAD", "ADD", "STORE"];
  const pc = [0, 0];
  const reg: [number, number] = [0, 0];
  let counter = 0;
  let lockedBy: number | null = null;
  const steps: RaceStep[] = [];
  const total = incs * ops.length;
  let guard = 0;
  while ((pc[0] < total || pc[1] < total) && guard++ < 10000) {
    const live = [0, 1].filter((t) => pc[t] < total);
    const t = live[Math.floor(rnd() * live.length)];
    const op = ops[pc[t] % ops.length];
    if (op === "LOCK" && lockedBy !== null && lockedBy !== t) {
      steps.push({ thread: t, op, reg: [...reg], counter, lockedBy, blocked: true });
      // thread lain pasti bisa jalan (ia pemegang lock)
      continue;
    }
    if (op === "LOCK") lockedBy = t;
    else if (op === "LOAD") reg[t] = counter;
    else if (op === "ADD") reg[t] += 1;
    else if (op === "STORE") counter = reg[t];
    else if (op === "UNLOCK") lockedBy = null;
    pc[t]++;
    steps.push({ thread: t, op, reg: [...reg], counter, lockedBy, blocked: false });
  }
  return { steps, final: counter, expected: incs * 2 };
}

/* ===================== I/O ===================== */

export type IoMethod = "polling" | "interrupt" | "dma";

/**
 * Biaya CPU untuk memindahkan `words` kata dari perangkat.
 * devTime = waktu perangkat per kata, intCost = biaya satu interrupt, dmaSetup = biaya menyiapkan DMA.
 */
export function ioCost(
  method: IoMethod,
  words: number,
  devTime: number,
  intCost: number,
  dmaSetup: number,
) {
  if (method === "polling") {
    const total = words * devTime;
    return { total, busy: total, interrupts: 0 };
  }
  if (method === "interrupt") {
    return { total: words * (devTime + intCost), busy: words * intCost, interrupts: words };
  }
  return { total: dmaSetup + words * devTime + intCost, busy: dmaSetup + intCost, interrupts: 1 };
}
