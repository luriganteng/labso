/**
 * Aturan gamifikasi: nyawa, XP, level, streak, bintang, dan lencana.
 * Semua fungsi di sini murni (tanpa database) supaya mudah diuji.
 */

export const MAX_HEARTS = 5;
/** Satu nyawa pulih tiap 5 menit. */
export const HEART_REGEN_MS = 5 * 60 * 1000;
export const XP_PER_LEVEL = 100;
export const TIMEZONE = "Asia/Jakarta";

/* ---------- Nyawa ---------- */

export type HeartState = { hearts: number; heartsUpdatedAt: number };

export function regenHearts(h: HeartState, now: number) {
  if (h.hearts >= MAX_HEARTS) {
    return { hearts: MAX_HEARTS, heartsUpdatedAt: now, nextHeartInMs: 0 };
  }
  const gained = Math.floor(Math.max(0, now - h.heartsUpdatedAt) / HEART_REGEN_MS);
  const hearts = Math.min(MAX_HEARTS, h.hearts + gained);
  if (hearts >= MAX_HEARTS) {
    return { hearts, heartsUpdatedAt: now, nextHeartInMs: 0 };
  }
  // Waktu pemulihan maju sebanyak nyawa yang sudah pulih, sisanya tetap berjalan.
  const heartsUpdatedAt = h.heartsUpdatedAt + gained * HEART_REGEN_MS;
  return { hearts, heartsUpdatedAt, nextHeartInMs: HEART_REGEN_MS - Math.max(0, now - heartsUpdatedAt) };
}

/** Kurangi satu nyawa. Penghitung waktu pemulihan mulai saat nyawa penuh berkurang. */
export function loseHeart(h: HeartState, now: number): HeartState {
  const cur = regenHearts(h, now);
  const wasFull = cur.hearts >= MAX_HEARTS;
  return {
    hearts: Math.max(0, cur.hearts - 1),
    heartsUpdatedAt: wasFull ? now : cur.heartsUpdatedAt,
  };
}

/** Tambah satu nyawa (hadiah latihan ulang). */
export function gainHeart(h: HeartState, now: number): HeartState {
  const cur = regenHearts(h, now);
  const hearts = Math.min(MAX_HEARTS, cur.hearts + 1);
  return {
    hearts,
    heartsUpdatedAt: hearts >= MAX_HEARTS ? now : cur.heartsUpdatedAt,
  };
}

/* ---------- XP dan level ---------- */

export function levelFromXp(xp: number) {
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const into = xp % XP_PER_LEVEL;
  return { level, into, need: XP_PER_LEVEL };
}

export function scoreLesson(input: {
  total: number;
  correctFirst: number;
  hintsUsed: number;
  practice: boolean;
}) {
  const { total, correctFirst, hintsUsed, practice } = input;
  const accuracy = total > 0 ? Math.round((correctFirst / total) * 100) : 100;
  const stars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;
  let xp = 10 + correctFirst * 2;
  if (accuracy >= 90 && hintsUsed === 0) xp += 5;
  if (practice) xp = Math.ceil(xp / 2);
  return { accuracy, stars, xp };
}

/* ---------- Streak ---------- */

export function dateKey(now: number | Date = Date.now(), tz = TIMEZONE) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function dayNumber(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function daysBetween(a: string, b: string) {
  return dayNumber(b) - dayNumber(a);
}

export type StreakState = { streak: number; lastActiveDate: string | null };

/** Streak setelah menyelesaikan pelajaran pada hari `today`. */
export function nextStreak(prev: StreakState, today: string) {
  if (prev.lastActiveDate === today) {
    return { streak: Math.max(1, prev.streak), changed: false };
  }
  if (prev.lastActiveDate && daysBetween(prev.lastActiveDate, today) === 1) {
    return { streak: prev.streak + 1, changed: true };
  }
  return { streak: 1, changed: true };
}

/** Streak yang ditampilkan: putus jika kemarin dan hari ini tidak ada aktivitas. */
export function visibleStreak(prev: StreakState, today: string) {
  if (!prev.lastActiveDate) return 0;
  return daysBetween(prev.lastActiveDate, today) <= 1 ? prev.streak : 0;
}

/* ---------- Lencana ---------- */

export type UnitLike = { id: string; lessons: { id: string }[] };

export type BadgeContext = {
  completed: Set<string>;
  streak: number;
  /** Akurasi pelajaran yang baru selesai, atau null jika tidak relevan. */
  lastAccuracy: number | null;
  lastWasPractice: boolean;
};

const UNIT_BADGES: Record<string, string> = {
  proses: "ahli-fork",
  thread: "penjahit-thread",
  penjadwalan: "penjadwal-handal",
  memori: "pemburu-page-fault",
  berkas: "penjaga-berkas",
  penyimpanan: "penjaga-data",
  io: "master-io",
};

/** Semua lencana yang syaratnya terpenuhi saat ini. */
export function earnedBadges(ctx: BadgeContext, units: UnitLike[]) {
  const out = new Set<string>();
  if (ctx.completed.size >= 1) out.add("langkah-pertama");
  if (ctx.streak >= 3) out.add("rajin-3");
  if (ctx.streak >= 7) out.add("rajin-7");
  if (ctx.lastAccuracy === 100 && !ctx.lastWasPractice) out.add("sempurna");
  let all = units.length > 0;
  for (const u of units) {
    const done = u.lessons.every((l) => ctx.completed.has(l.id));
    if (done && UNIT_BADGES[u.id]) out.add(UNIT_BADGES[u.id]);
    if (!done) all = false;
  }
  if (all) out.add("lulusan-so");
  return [...out];
}

/* ---------- Format waktu ---------- */

export function formatCountdown(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
