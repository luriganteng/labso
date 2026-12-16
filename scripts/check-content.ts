import { UNITS } from "../src/content/index";
import { resolveCompute, formatNumber } from "../src/content/compute";

const errs: string[] = [];
const warn: string[] = [];
const ids = new Set<string>();
const err = (m: string) => errs.push(m);
let nQ = 0;

for (const u of UNITS) {
  if (u.accent < 1 || u.accent > 8) err(`${u.id}: accent`);
  for (const l of u.lessons) {
    if (ids.has(l.id)) err(`dup lesson ${l.id}`);
    ids.add(l.id);
    if (l.cards.length < 3) err(`${l.id}: kartu < 3`);
    if (l.questions.length < 4) err(`${l.id}: soal < 4`);
    for (const c of l.cards) {
      if (!c.body.length) err(`${l.id}/${c.title}: body kosong`);
      if (c.sim && !["cpu", "fork", "memori", "disk", "berkas", "thread", "io"].includes(c.sim.id)) err(`${l.id}: sim`);
    }
    for (const q of l.questions) {
      nQ++;
      if (ids.has(q.id)) err(`dup id ${q.id}`);
      ids.add(q.id);
      if (!q.id.startsWith(l.id)) warn.push(`${q.id}: prefix bukan ${l.id}`);
      if (q.hints.length !== 2 || q.hints.some((h) => !h.trim())) err(`${q.id}: hints`);
      if (!q.explanation.trim()) err(`${q.id}: explanation`);
      switch (q.type) {
        case "mcq":
          if (q.options.length < 2 || q.answer < 0 || q.answer >= q.options.length) err(`${q.id}: answer range`);
          if (new Set(q.options).size !== q.options.length) err(`${q.id}: opsi duplikat`);
          break;
        case "short":
          if (!q.answers.length) err(`${q.id}: answers`);
          break;
        case "match":
          if (q.pairs.length < 2) err(`${q.id}: pairs`);
          if (new Set(q.pairs.map((p) => p[1])).size !== q.pairs.length) err(`${q.id}: kanan duplikat`);
          break;
        case "order":
          if (q.items.length < 3 || new Set(q.items).size !== q.items.length) err(`${q.id}: order`);
          break;
        case "calc":
          try {
            const v = resolveCompute(q.compute);
            if (!Number.isFinite(v)) err(`${q.id}: calc tidak finite`);
            else console.log(`calc ${q.id} = ${formatNumber(v, q.decimals ?? 2)}`);
          } catch (e) {
            err(`${q.id}: calc error ${(e as Error).message}`);
          }
          break;
      }
    }
  }
}
console.log(`\n${UNITS.length} unit, ${ids.size - nQ} pelajaran, ${nQ} soal`);
warn.forEach((w) => console.log("WARN", w));
if (errs.length) {
  errs.forEach((e) => console.log("ERR", e));
  process.exit(1);
}
console.log("OK");
