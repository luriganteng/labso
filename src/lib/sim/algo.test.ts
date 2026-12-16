import assert from "node:assert/strict";
import { test } from "node:test";
import {
  allocate,
  ioCost,
  raceRun,
  threadSchedule,
  diskSchedule,
  pageReplace,
  pageTranslate,
  raidLayout,
  raidStatus,
  runFork,
  schedule,
  type ForkStmt,
  type RaidLevel,
  type SchedAlgo,
} from "./algo";

const P = (rows: [number, number, number][]) =>
  rows.map((r, i) => ({
    pid: "P" + (i + 1),
    arrival: r[0],
    burst: r[1],
    priority: r[2],
  }));
const wt = (rows: [number, number, number][], a: SchedAlgo, q = 4) =>
  schedule(P(rows), a, q).avg.wt;
const near = (got: number, exp: number) =>
  assert.ok(Math.abs(got - exp) < 0.01, `got ${got}, expected ${exp}`);

test("penjadwalan CPU cocok dengan contoh buku", () => {
  const a: [number, number, number][] = [[0, 24, 1], [0, 3, 2], [0, 3, 3]];
  near(wt(a, "FCFS"), 17);
  near(wt(a, "SJF"), 3);
  near(wt(a, "RR", 4), 17 / 3);
  near(wt([[0, 6, 1], [0, 8, 2], [0, 7, 3], [0, 3, 4]], "SJF"), 7);
  const b: [number, number, number][] = [[0, 8, 1], [1, 4, 2], [2, 9, 3], [3, 5, 4]];
  near(wt(b, "SRTF"), 6.5);
  near(wt(b, "SJF"), 7.75);
  near(wt([[0, 10, 3], [0, 1, 1], [0, 2, 4], [0, 1, 5], [0, 5, 2]], "PRIO"), 8.2);
});

test("CPU menganggur sebelum proses pertama datang", () => {
  const r = schedule(P([[2, 3, 1]]), "FCFS");
  assert.equal(r.total, 5);
  assert.equal(r.segments[0].run, null);
});

const f = (id: number, guard?: { fork: number; as: "child" | "parent" }): ForkStmt => ({
  t: "fork",
  id,
  guard,
});

test("jumlah proses fork()", () => {
  const n = (p: ForkStmt[]) => runFork(p).procs.length;
  assert.equal(n([f(1), f(2)]), 4);
  assert.equal(n([f(1), f(2), f(3)]), 8);
  assert.equal(n([f(1), f(2, { fork: 1, as: "child" })]), 3);
  assert.equal(
    n([f(1), f(2, { fork: 1, as: "child" }), f(3, { fork: 1, as: "child" })]),
    5,
  );
  assert.equal(
    runFork([f(1), f(2), { t: "print", guard: { fork: 2, as: "child" } }]).prints,
    2,
  );
});

test("alokasi memori: first, best, worst fit", () => {
  const blocks = [100, 500, 200, 300, 600];
  const reqs = [212, 417, 112, 426].map((s, i) => ({ pid: "P" + (i + 1), size: s }));
  const placed = (a: "first" | "best" | "worst") =>
    allocate(blocks, reqs, a, "static").filter((s) => s.pick >= 0).length;
  assert.equal(placed("first"), 3);
  assert.equal(placed("best"), 4);
  assert.equal(placed("worst"), 3);
  const dyn = allocate(blocks, reqs, "first", "dynamic");
  assert.ok(dyn[2].memAfter.some((x) => x.pid === null && x.size === 176));
  assert.equal(dyn[3].pick, -1);
});

test("terjemahan alamat paging", () => {
  const table = [5, 2, 7, null, 0, 3];
  const t = pageTranslate(2500, 1024, table);
  assert.ok("phys" in t);
  if ("phys" in t) {
    assert.equal(t.page, 2);
    assert.equal(t.offset, 452);
    assert.equal(t.phys, 7 * 1024 + 452);
  }
  assert.ok("fault" in pageTranslate(3100, 1024, table));
  assert.ok("error" in pageTranslate(99999, 1024, table));
});

test("page replacement dan anomali Belady", () => {
  const refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
  assert.equal(pageReplace(refs, 3, "FIFO").faults, 15);
  assert.equal(pageReplace(refs, 3, "LRU").faults, 12);
  assert.equal(pageReplace(refs, 3, "OPT").faults, 9);
  const b = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
  assert.equal(pageReplace(b, 3, "FIFO").faults, 9);
  assert.equal(pageReplace(b, 4, "FIFO").faults, 10);
});

test("disk scheduling", () => {
  const R = [98, 183, 37, 122, 14, 124, 65, 67];
  const d = (a: "FCFS" | "SSTF" | "SCAN" | "CSCAN", dir: "up" | "down", j = true) =>
    diskSchedule(R, 53, a, 199, dir, j).total;
  assert.equal(d("FCFS", "down"), 640);
  assert.equal(d("SSTF", "down"), 236);
  assert.equal(d("SCAN", "down"), 236);
  assert.equal(d("CSCAN", "up", true), 382);
  assert.equal(d("CSCAN", "up", false), 183);
});

test("RAID: pemulihan XOR benar dan toleransi kegagalan", () => {
  for (const lv of [0, 1, 5] as RaidLevel[]) {
    const n = lv === 1 ? 2 : 4;
    const g = raidLayout(lv, n, 6);
    for (let d = 0; d < n; d++) {
      const st = raidStatus(lv, g, new Set([d]));
      for (const c of st.cells.flat()) {
        if (c.state === "recovered") assert.equal(c.recVal, c.val);
      }
      assert.equal(st.lost, lv === 0);
    }
    assert.ok(raidStatus(lv, g, new Set([0, 1])).lost);
  }
});

test("thread: pembagian ke core dan speedup", () => {
  const r = threadSchedule([4, 4, 4, 4], 2);
  assert.equal(r.makespan, 8);
  assert.equal(r.speedup, 2);
  assert.equal(threadSchedule([4, 4, 4, 4], 1).makespan, 16);
  assert.equal(threadSchedule([9, 1, 1, 1], 4).makespan, 9);
});

test("race condition: tanpa lock bisa salah, dengan lock selalu benar", () => {
  let wrong = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const a = raceRun(3, false, seed);
    if (a.final !== a.expected) wrong++;
    assert.ok(a.final <= a.expected);
    const b = raceRun(3, true, seed);
    assert.equal(b.final, b.expected);
  }
  assert.ok(wrong > 0, "harus ada seed yang menampilkan race");
  const a = raceRun(3, false, 7), b = raceRun(3, false, 7);
  assert.deepEqual(a.steps, b.steps);
});

test("I/O: polling, interrupt, DMA", () => {
  const p = ioCost("polling", 1000, 0.01, 0.005, 0.1);
  assert.equal(p.busy, p.total);
  const i = ioCost("interrupt", 1000, 0.01, 0.005, 0.1);
  assert.ok(Math.abs(i.busy - 5) < 1e-9);
  const d = ioCost("dma", 1000, 0.01, 0.005, 0.1);
  assert.ok(Math.abs(d.busy - 0.105) < 1e-9);
  assert.ok(d.busy < i.busy && i.busy < p.busy);
});
