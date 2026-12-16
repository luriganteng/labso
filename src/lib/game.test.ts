import assert from "node:assert/strict";
import { test } from "node:test";
import {
  HEART_REGEN_MS,
  MAX_HEARTS,
  dateKey,
  earnedBadges,
  gainHeart,
  levelFromXp,
  loseHeart,
  nextStreak,
  regenHearts,
  scoreLesson,
  visibleStreak,
} from "./game";

test("nyawa pulih satu per 5 menit sampai penuh", () => {
  const t0 = 1_000_000;
  const h = { hearts: 2, heartsUpdatedAt: t0 };
  assert.equal(regenHearts(h, t0 + HEART_REGEN_MS - 1).hearts, 2);
  assert.equal(regenHearts(h, t0 + HEART_REGEN_MS).hearts, 3);
  assert.equal(regenHearts(h, t0 + 10 * HEART_REGEN_MS).hearts, MAX_HEARTS);
  const part = regenHearts(h, t0 + 1.5 * HEART_REGEN_MS);
  assert.equal(part.hearts, 3);
  assert.equal(part.nextHeartInMs, HEART_REGEN_MS / 2);
});

test("kehilangan dan menambah nyawa", () => {
  const now = 5_000_000;
  const full = { hearts: MAX_HEARTS, heartsUpdatedAt: 0 };
  const a = loseHeart(full, now);
  assert.equal(a.hearts, 4);
  assert.equal(a.heartsUpdatedAt, now);
  assert.equal(loseHeart({ hearts: 0, heartsUpdatedAt: now }, now).hearts, 0);
  assert.equal(gainHeart({ hearts: 4, heartsUpdatedAt: now }, now).hearts, 5);
  assert.equal(gainHeart({ hearts: 5, heartsUpdatedAt: now }, now).hearts, 5);
});

test("skor pelajaran, bintang, dan bonus XP", () => {
  assert.deepEqual(scoreLesson({ total: 6, correctFirst: 6, hintsUsed: 0, practice: false }), {
    accuracy: 100,
    stars: 3,
    xp: 27,
  });
  assert.equal(scoreLesson({ total: 6, correctFirst: 6, hintsUsed: 1, practice: false }).xp, 22);
  assert.equal(scoreLesson({ total: 6, correctFirst: 5, hintsUsed: 0, practice: false }).stars, 2);
  assert.equal(scoreLesson({ total: 6, correctFirst: 3, hintsUsed: 0, practice: false }).stars, 1);
  assert.equal(scoreLesson({ total: 6, correctFirst: 6, hintsUsed: 0, practice: true }).xp, 14);
});

test("level dari XP", () => {
  assert.deepEqual(levelFromXp(0), { level: 1, into: 0, need: 100 });
  assert.deepEqual(levelFromXp(250), { level: 3, into: 50, need: 100 });
});

test("streak harian di zona Asia/Jakarta", () => {
  assert.equal(dateKey(Date.UTC(2026, 9, 21, 17, 30)), "2026-10-22");
  assert.equal(dateKey(Date.UTC(2026, 9, 21, 16, 30)), "2026-10-21");
  const s = { streak: 3, lastActiveDate: "2026-10-21" };
  assert.deepEqual(nextStreak(s, "2026-10-21"), { streak: 3, changed: false });
  assert.deepEqual(nextStreak(s, "2026-10-22"), { streak: 4, changed: true });
  assert.deepEqual(nextStreak(s, "2026-10-24"), { streak: 1, changed: true });
  assert.deepEqual(nextStreak({ streak: 0, lastActiveDate: null }, "2026-10-22"), {
    streak: 1,
    changed: true,
  });
  assert.equal(visibleStreak(s, "2026-10-22"), 3);
  assert.equal(visibleStreak(s, "2026-10-23"), 0);
});

test("lencana", () => {
  const units = [
    { id: "proses", lessons: [{ id: "a" }, { id: "b" }] },
    { id: "thread", lessons: [{ id: "c" }] },
  ];
  const base = { completed: new Set<string>(), streak: 0, lastAccuracy: null, lastWasPractice: false };
  assert.deepEqual(earnedBadges(base, units), []);
  const one = earnedBadges({ ...base, completed: new Set(["a"]), lastAccuracy: 100 }, units);
  assert.ok(one.includes("langkah-pertama") && one.includes("sempurna"));
  assert.ok(!one.includes("ahli-fork"));
  const all = earnedBadges({ ...base, completed: new Set(["a", "b", "c"]), streak: 7 }, units);
  for (const id of ["ahli-fork", "penjahit-thread", "lulusan-so", "rajin-3", "rajin-7"]) {
    assert.ok(all.includes(id), id);
  }
  const practice = earnedBadges({ ...base, completed: new Set(["a"]), lastAccuracy: 100, lastWasPractice: true }, units);
  assert.ok(!practice.includes("sempurna"));
});
