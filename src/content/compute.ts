import {
  allocate,
  diskSchedule,
  ioCost,
  pageReplace,
  pageTranslate,
  runFork,
  schedule,
  threadSchedule,
} from "@/lib/sim/algo";
import type { Compute } from "./types";

/** Hitung jawaban benar untuk soal bertipe calc. */
export function resolveCompute(c: Compute): number {
  switch (c.kind) {
    case "sched": {
      const procs = c.procs.map((p, i) => ({
        pid: "P" + (i + 1),
        arrival: p[0],
        burst: p[1],
        priority: p[2],
      }));
      return schedule(procs, c.algo, c.q ?? 4).avg[c.metric];
    }
    case "disk":
      return diskSchedule(
        c.reqs,
        c.head,
        c.algo,
        c.maxC,
        c.dir ?? "up",
        c.countJump ?? true,
      ).total;
    case "pagefault":
      return pageReplace(c.refs, c.frames, c.algo).faults;
    case "forkcount":
      return runFork(c.prog).procs.length;
    case "forkprints":
      return runFork(c.prog).prints;
    case "paging": {
      const t = pageTranslate(c.addr, c.size, c.table);
      if ("error" in t) throw new Error("alamat di luar ruang alamat");
      const f = c.field ?? "phys";
      if (f === "page") return t.page;
      if (f === "offset") return t.offset;
      if (!("phys" in t)) throw new Error("halaman tidak punya frame");
      return f === "frame" ? t.frame : t.phys;
    }
    case "alloc": {
      const steps = allocate(
        c.blocks,
        c.reqs.map((s, i) => ({ pid: "P" + (i + 1), size: s })),
        c.algo,
        c.mode,
      );
      if (c.metric === "placed") return steps.filter((s) => s.pick >= 0).length;
      const mem = steps.length
        ? steps[steps.length - 1].memAfter
        : c.blocks.map((s) => ({ size: s, pid: null, used: 0 }));
      if (c.metric === "internal")
        return mem
          .filter((m) => m.pid !== null)
          .reduce((a, m) => a + m.size - m.used, 0);
      return mem.filter((m) => m.pid === null).reduce((a, m) => a + m.size, 0);
    }
    case "thread": {
      const r = threadSchedule(c.durations, c.cores);
      return c.metric === "makespan" ? r.makespan : r.speedup;
    }
    case "io": {
      const r = ioCost(c.method, c.words, c.devTime, c.intCost, c.dmaSetup);
      return c.metric === "busy" ? r.busy : c.metric === "total" ? r.total : r.total - r.busy;
    }
    case "const":
      return c.value;
  }
}

export function formatNumber(n: number, decimals = 2) {
  const s = n.toFixed(decimals);
  return s.includes(".") ? s.replace(/0+$/, "").replace(/\.$/, "") : s;
}
