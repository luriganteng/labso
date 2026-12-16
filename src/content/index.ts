import type { Lesson, Question, Unit } from "./types";
import { proses } from "./units/proses";
import { thread } from "./units/thread";
import { penjadwalan } from "./units/penjadwalan";
import { memori } from "./units/memori";
import { berkas } from "./units/berkas";
import { penyimpanan } from "./units/penyimpanan";
import { io } from "./units/io";

export const UNITS: Unit[] = [proses, thread, penjadwalan, memori, berkas, penyimpanan, io];

export const ALL_LESSONS: { unit: Unit; lesson: Lesson }[] = UNITS.flatMap((unit) =>
  unit.lessons.map((lesson) => ({ unit, lesson })),
);

export const FIRST_LESSON_ID = ALL_LESSONS[0].lesson.id;

export function findLesson(id: string) {
  const i = ALL_LESSONS.findIndex((x) => x.lesson.id === id);
  if (i < 0) return null;
  return {
    ...ALL_LESSONS[i],
    index: i,
    prev: ALL_LESSONS[i - 1]?.lesson.id ?? null,
    next: ALL_LESSONS[i + 1]?.lesson.id ?? null,
  };
}

export function findUnit(id: string) {
  return UNITS.find((u) => u.id === id) ?? null;
}

const QUESTION_INDEX = new Map<string, { q: Question; lessonId: string; unitId: string }>();
for (const { unit, lesson } of ALL_LESSONS)
  for (const q of lesson.questions)
    QUESTION_INDEX.set(q.id, { q, lessonId: lesson.id, unitId: unit.id });

export function findQuestion(id: string) {
  return QUESTION_INDEX.get(id) ?? null;
}

export function allQuestionIds() {
  return [...QUESTION_INDEX.keys()];
}
