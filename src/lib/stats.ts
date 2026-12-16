import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { UNITS } from "@/content";
import {
  dateKey,
  earnedBadges,
  gainHeart,
  type HeartState,
  levelFromXp,
  loseHeart,
  nextStreak,
  regenHearts,
  scoreLesson,
  visibleStreak,
} from "@/lib/game";

const { userStats, progress, attempts, userBadges, userSettings } = schema;

export type PublicState = {
  xp: number;
  level: number;
  levelInto: number;
  levelNeed: number;
  streak: number;
  longestStreak: number;
  hearts: number;
  nextHeartInMs: number;
  completed: Record<string, { stars: number; runs: number }>;
  badges: string[];
};

/** Ambil bagian nyawa dari satu baris user_stats. */
const heartsOf = (row: { hearts: number; heartsUpdatedAt: number }): HeartState => ({
  hearts: row.hearts,
  heartsUpdatedAt: row.heartsUpdatedAt,
});

async function ensureStats(userId: string) {
  await db.insert(userStats).values({ userId }).onConflictDoNothing();
  const [row] = await db.select().from(userStats).where(eq(userStats.userId, userId));
  return row;
}

/** Ambil kondisi pengguna, termasuk pemulihan nyawa terkini. */
export async function getUserState(userId: string): Promise<PublicState> {
  const now = Date.now();
  const row = await ensureStats(userId);
  const hr = regenHearts(heartsOf(row), now);
  if (hr.hearts !== row.hearts || hr.heartsUpdatedAt !== row.heartsUpdatedAt) {
    await db.update(userStats).set({ hearts: hr.hearts, heartsUpdatedAt: hr.heartsUpdatedAt }).where(eq(userStats.userId, userId));
  }
  const prog = await db.select().from(progress).where(eq(progress.userId, userId));
  const bs = await db.select().from(userBadges).where(eq(userBadges.userId, userId));
  const lv = levelFromXp(row.xp);
  return {
    xp: row.xp,
    level: lv.level,
    levelInto: lv.into,
    levelNeed: lv.need,
    streak: visibleStreak({ streak: row.streak, lastActiveDate: row.lastActiveDate }, dateKey(now)),
    longestStreak: row.longestStreak,
    hearts: hr.hearts,
    nextHeartInMs: hr.nextHeartInMs,
    completed: Object.fromEntries(prog.map((p) => [p.lessonId, { stars: p.stars, runs: p.runs }])),
    badges: bs.map((b) => b.badgeId),
  };
}

/** Catat satu jawaban. Jawaban salah di mode biasa mengurangi satu nyawa. */
export async function recordAnswer(input: {
  userId: string;
  lessonId: string;
  questionId: string;
  correct: boolean;
  /** Jawaban pertama pada soal tersebut dalam sesi ini. */
  first: boolean;
  practice: boolean;
}) {
  const now = Date.now();
  const row = await ensureStats(input.userId);
  if (input.first) {
    await db.insert(attempts).values({
      userId: input.userId,
      lessonId: input.lessonId,
      questionId: input.questionId,
      correct: input.correct,
    });
  }
  let hearts = heartsOf(row);
  if (!input.correct && !input.practice) {
    hearts = loseHeart(hearts, now);
    await db.update(userStats).set(hearts).where(eq(userStats.userId, input.userId));
  }
  const { hearts: count, nextHeartInMs } = regenHearts(hearts, now);
  return { hearts: count, nextHeartInMs };
}

/** Selesaikan pelajaran: hitung XP, bintang, streak, lencana. */
export async function completeLesson(input: {
  userId: string;
  lessonId: string;
  total: number;
  correctFirst: number;
  hintsUsed: number;
  wantPractice: boolean;
}) {
  const now = Date.now();
  const today = dateKey(now);
  const row = await ensureStats(input.userId);
  const [prev] = await db
    .select()
    .from(progress)
    .where(and(eq(progress.userId, input.userId), eq(progress.lessonId, input.lessonId)));
  const practice = !!prev; // ulang pelajaran yang sudah selesai selalu dianggap latihan
  // Nyawa habis tidak menghalangi belajar, tetapi XP-nya separuh.
  const noHearts = regenHearts(heartsOf(row), now).hearts <= 0;
  const sc = scoreLesson({
    total: input.total,
    correctFirst: input.correctFirst,
    hintsUsed: input.hintsUsed,
    practice: practice || noHearts,
  });

  if (prev) {
    await db
      .update(progress)
      .set({ stars: Math.max(prev.stars, sc.stars), bestScore: Math.max(prev.bestScore, sc.accuracy), runs: prev.runs + 1 })
      .where(and(eq(progress.userId, input.userId), eq(progress.lessonId, input.lessonId)));
  } else {
    await db.insert(progress).values({
      userId: input.userId,
      lessonId: input.lessonId,
      stars: sc.stars,
      bestScore: sc.accuracy,
    });
  }

  const st = nextStreak({ streak: row.streak, lastActiveDate: row.lastActiveDate }, today);
  // Latihan ulang memberi satu nyawa sebagai hadiah.
  const hs = practice ? gainHeart(heartsOf(row), now) : heartsOf(row);
  await db
    .update(userStats)
    .set({
      xp: row.xp + sc.xp,
      streak: st.streak,
      longestStreak: Math.max(row.longestStreak, st.streak),
      lastActiveDate: today,
      ...hs,
    })
    .where(eq(userStats.userId, input.userId));

  const prog = await db.select().from(progress).where(eq(progress.userId, input.userId));
  const have = new Set(
    (await db.select().from(userBadges).where(eq(userBadges.userId, input.userId))).map((b) => b.badgeId),
  );
  const earned = earnedBadges(
    {
      completed: new Set(prog.map((p) => p.lessonId)),
      streak: st.streak,
      lastAccuracy: sc.accuracy,
      lastWasPractice: practice,
    },
    UNITS,
  );
  const fresh = earned.filter((b) => !have.has(b));
  if (fresh.length) {
    await db.insert(userBadges).values(fresh.map((badgeId) => ({ userId: input.userId, badgeId }))).onConflictDoNothing();
  }
  const lv = levelFromXp(row.xp + sc.xp);
  return {
    practice,
    xpGained: sc.xp,
    accuracy: sc.accuracy,
    stars: sc.stars,
    xp: row.xp + sc.xp,
    level: lv.level,
    leveledUp: lv.level > levelFromXp(row.xp).level,
    streak: st.streak,
    streakChanged: st.changed,
    hearts: regenHearts(hs, now).hearts,
    newBadges: fresh,
  };
}

export async function getSettings(userId: string) {
  const [s] = await db.select().from(userSettings).where(eq(userSettings.userId, userId));
  return s
    ? {
        hintFrequency: s.hintFrequency as "sering" | "secukupnya" | "diminta",
        soundOn: s.soundOn,
        theme: s.theme as "system" | "light" | "dark",
      }
    : null;
}

export async function saveSettings(
  userId: string,
  patch: Partial<{ hintFrequency: string; soundOn: boolean; theme: string }>,
) {
  await db.insert(userSettings).values({ userId, ...patch }).onConflictDoUpdate({ target: userSettings.userId, set: patch });
}

/** Statistik soal untuk admin: jumlah percobaan pertama dan persen salah. */
export async function questionStats() {
  const rows = await db
    .select({
      questionId: attempts.questionId,
      total: sql<number>`count(*)`,
      wrong: sql<number>`sum(case when ${attempts.correct} then 0 else 1 end)`,
    })
    .from(attempts)
    .groupBy(attempts.questionId);
  return rows.map((r) => ({ questionId: r.questionId, total: Number(r.total), wrong: Number(r.wrong ?? 0) }));
}

export async function userCount() {
  const [r] = await db.select({ n: sql<number>`count(*)` }).from(schema.user);
  return Number(r?.n ?? 0);
}
