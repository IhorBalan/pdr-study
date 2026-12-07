import "server-only";
import { and, asc, desc, eq, inArray, isNotNull, lte, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import {
  COMMON_SECTION_MAX,
  EXAM_MAX_MISTAKES,
  EXAM_MINUTES,
  PRACTICE_QUESTIONS,
  examBlueprint,
  getCategory,
  type CategoryId,
} from "./categories";

const { sections, questions, options, questionImages, attempts, attemptAnswers, savedQuestions } = schema;

/** Розділи, доступні для категорії: спільні 1–39 + додаткові розділи категорії */
export async function sectionsForCategory(category: string) {
  const extra = getCategory(category).sections;
  return getDb()
    .select({
      code: sections.code,
      number: sections.number,
      title: sections.title,
      questions: sql<number>`count(${questions.id})::int`,
    })
    .from(sections)
    .leftJoin(questions, and(eq(questions.sectionId, sections.id), isNotNull(questions.correctOption)))
    .where(or(lte(sections.number, COMMON_SECTION_MAX), inArray(sections.number, extra)))
    .groupBy(sections.id)
    .orderBy(asc(sections.position));
}

function categorySectionNumbers(category: string) {
  return [...Array.from({ length: COMMON_SECTION_MAX }, (_, i) => i + 1), ...getCategory(category).sections];
}

/**
 * Прогрес по розділах: "вивчене" питання — те, на яке остання відповідь була правильною.
 * Повертає Map(код розділу → { learned, seen }).
 */
export async function sectionProgress(userId: number) {
  const rows = (
    await getDb().execute(sql`
      select s.code,
        count(*)::int as seen,
        count(*) filter (where last.is_correct)::int as learned
      from (
        select distinct on (question_id) question_id, is_correct
        from attempt_answers where user_id = ${userId}
        order by question_id, answered_at desc
      ) last
      join questions q on q.id = last.question_id
      join sections s on s.id = q.section_id
      group by s.code
    `)
  ).rows as { code: string; seen: number; learned: number }[];
  return new Map(rows.map((r) => [r.code, { seen: r.seen, learned: r.learned }]));
}

/** Загальний прогрес для категорії */
export async function categoryProgress(userId: number, category: string) {
  const [list, progress] = await Promise.all([sectionsForCategory(category), sectionProgress(userId)]);
  let total = 0;
  let learned = 0;
  let seen = 0;
  for (const s of list) {
    total += s.questions;
    learned += progress.get(s.code)?.learned ?? 0;
    seen += progress.get(s.code)?.seen ?? 0;
  }
  return { total, learned, seen, mistakes: seen - learned };
}

async function randomQuestionIds(sectionNumbers: number[], count: number) {
  const rows = await getDb()
    .select({ id: questions.id })
    .from(questions)
    .innerJoin(sections, eq(sections.id, questions.sectionId))
    .where(and(inArray(sections.number, sectionNumbers), isNotNull(questions.correctOption)))
    .orderBy(sql`random()`)
    .limit(count);
  return rows.map((r) => r.id);
}

function shuffle<T>(arr: T[]) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function insertAttempt(values: typeof attempts.$inferInsert) {
  const [row] = await getDb().insert(attempts).values(values).returning({ id: attempts.id });
  return row.id;
}

export async function createExam(userId: number, category: CategoryId) {
  const ids: number[] = [];
  for (const part of examBlueprint(category)) {
    ids.push(...(await randomQuestionIds(part.sections, part.count)));
  }
  return insertAttempt({
    userId,
    category,
    mode: "exam",
    title: `Іспит, категорія ${getCategory(category).label}`,
    questionIds: ids,
    deadlineAt: new Date(Date.now() + EXAM_MINUTES * 60 * 1000),
  });
}

export type PracticeSource =
  | { kind: "random" }
  | { kind: "new" }
  | { kind: "section"; code: string }
  | { kind: "mistakes" }
  | { kind: "saved" };

/** Повертає id спроби або null, якщо питань немає (напр. ще немає помилок) */
export async function createPractice(userId: number, category: CategoryId, source: PracticeSource) {
  let ids: number[] = [];
  let title = "";
  if (source.kind === "random") {
    ids = await randomQuestionIds(categorySectionNumbers(category), PRACTICE_QUESTIONS);
    title = "Випадкові питання";
  } else if (source.kind === "new") {
    // Питання категорії, на які користувач ще жодного разу не відповідав
    const rows = await getDb()
      .select({ id: questions.id })
      .from(questions)
      .innerJoin(sections, eq(sections.id, questions.sectionId))
      .where(
        and(
          inArray(sections.number, categorySectionNumbers(category)),
          isNotNull(questions.correctOption),
          sql`not exists (select 1 from attempt_answers aa where aa.user_id = ${userId} and aa.question_id = ${questions.id})`,
        ),
      )
      .orderBy(sql`random()`)
      .limit(PRACTICE_QUESTIONS);
    ids = rows.map((r) => r.id);
    title = "Нові питання";
  } else if (source.kind === "section") {
    const [section] = await getDb().select().from(sections).where(eq(sections.code, source.code));
    if (!section) return null;
    const rows = await getDb()
      .select({ id: questions.id })
      .from(questions)
      .where(and(eq(questions.sectionId, section.id), isNotNull(questions.correctOption)))
      .orderBy(asc(questions.number));
    ids = rows.map((r) => r.id);
    title = `Розділ ${section.code}. ${section.title}`;
  } else if (source.kind === "saved") {
    const rows = await getDb()
      .select({ id: savedQuestions.questionId })
      .from(savedQuestions)
      .where(eq(savedQuestions.userId, userId));
    ids = shuffle(rows.map((r) => r.id));
    title = "Обрані питання";
  } else {
    // Питання, на які остання відповідь користувача була неправильною
    const rows = await getDb().execute(sql`
      select question_id as id from (
        select distinct on (question_id) question_id, is_correct
        from attempt_answers where user_id = ${userId}
        order by question_id, answered_at desc
      ) last where not is_correct
    `);
    ids = shuffle((rows.rows as { id: number }[]).map((r) => r.id)).slice(0, PRACTICE_QUESTIONS);
    title = "Робота над помилками";
  }
  if (!ids.length) return null;
  return insertAttempt({ userId, category, mode: "practice", title, questionIds: ids });
}

export type QuizQuestion = {
  id: number;
  sectionCode: string;
  sectionTitle: string;
  number: number;
  text: string;
  options: { number: number; text: string }[];
  images: { path: string; width: number; height: number; afterOptions: number }[];
};

/** Питання з варіантами та зображеннями — у порядку ids. Правильну відповідь не повертає. */
export async function loadQuestions(ids: number[]): Promise<QuizQuestion[]> {
  if (!ids.length) return [];
  const db = getDb();
  const [qs, opts, imgs] = await Promise.all([
    db
      .select({ id: questions.id, number: questions.number, text: questions.text, sectionCode: sections.code, sectionTitle: sections.title })
      .from(questions)
      .innerJoin(sections, eq(sections.id, questions.sectionId))
      .where(inArray(questions.id, ids)),
    db.select().from(options).where(inArray(options.questionId, ids)).orderBy(asc(options.number)),
    db.select().from(questionImages).where(inArray(questionImages.questionId, ids)).orderBy(asc(questionImages.position)),
  ]);
  const byId = new Map(
    qs.map((q) => [q.id, { ...q, options: [] as QuizQuestion["options"], images: [] as QuizQuestion["images"] }]),
  );
  for (const o of opts) byId.get(o.questionId)?.options.push({ number: o.number, text: o.text });
  for (const im of imgs)
    byId.get(im.questionId)?.images.push({ path: im.path, width: im.width, height: im.height, afterOptions: im.afterOptions });
  return ids.map((id) => byId.get(id)).filter((q): q is QuizQuestion => !!q);
}

export async function correctOptions(ids: number[]) {
  if (!ids.length) return new Map<number, number>();
  const rows = await getDb()
    .select({ id: questions.id, correct: questions.correctOption })
    .from(questions)
    .where(inArray(questions.id, ids));
  return new Map(rows.map((r) => [r.id, r.correct ?? 0]));
}

export async function getAttempt(userId: number, attemptId: number) {
  const [a] = await getDb()
    .select()
    .from(attempts)
    .where(and(eq(attempts.id, attemptId), eq(attempts.userId, userId)));
  return a ?? null;
}

export async function getAnswers(attemptId: number) {
  return getDb()
    .select({
      questionId: attemptAnswers.questionId,
      chosenOption: attemptAnswers.chosenOption,
      isCorrect: attemptAnswers.isCorrect,
    })
    .from(attemptAnswers)
    .where(eq(attemptAnswers.attemptId, attemptId));
}

/** Невеликий запас на мережеву затримку після завершення часу іспиту */
const GRACE_MS = 15_000;

export function isExpired(a: { deadlineAt: Date | null }) {
  return !!a.deadlineAt && Date.now() > a.deadlineAt.getTime() + GRACE_MS;
}

export type AnswerResult =
  | { ok: true; isCorrect?: boolean; correctOption?: number }
  | { ok: false; reason: "finished" | "invalid" };

/** Відповідь фіксується один раз. В іспиті правильність не розкриваємо до завершення. */
export async function saveAnswer(
  userId: number,
  attemptId: number,
  questionId: number,
  chosen: number,
): Promise<AnswerResult> {
  const a = await getAttempt(userId, attemptId);
  if (!a || !a.questionIds.includes(questionId)) return { ok: false, reason: "invalid" };
  if (a.finishedAt) return { ok: false, reason: "finished" };
  if (isExpired(a)) {
    await finishAttempt(userId, attemptId);
    return { ok: false, reason: "finished" };
  }
  const correct = (await correctOptions([questionId])).get(questionId) ?? 0;
  const isCorrect = chosen === correct;
  const inserted = await getDb()
    .insert(attemptAnswers)
    .values({ attemptId, userId, questionId, chosenOption: chosen, isCorrect })
    .onConflictDoNothing()
    .returning({ id: attemptAnswers.id });
  if (inserted.length) {
    await getDb()
      .update(attempts)
      .set(
        isCorrect
          ? { correctCount: sql`${attempts.correctCount} + 1` }
          : { wrongCount: sql`${attempts.wrongCount} + 1` },
      )
      .where(eq(attempts.id, attemptId));
  }
  return a.mode === "practice" ? { ok: true, isCorrect, correctOption: correct } : { ok: true };
}

export async function finishAttempt(userId: number, attemptId: number) {
  const a = await getAttempt(userId, attemptId);
  if (!a || a.finishedAt) return;
  const answers = await getAnswers(attemptId);
  const correct = answers.filter((x) => x.isCorrect).length;
  const wrong = answers.length - correct;
  // Питання без відповіді в іспиті рахуються як помилки
  const mistakes = a.questionIds.length - correct;
  await getDb()
    .update(attempts)
    .set({
      finishedAt: new Date(),
      correctCount: correct,
      wrongCount: wrong,
      passed: a.mode === "exam" ? mistakes <= EXAM_MAX_MISTAKES : null,
    })
    .where(eq(attempts.id, attemptId));
}

export async function listAttempts(userId: number) {
  return getDb()
    .select()
    .from(attempts)
    .where(eq(attempts.userId, userId))
    .orderBy(desc(attempts.startedAt))
    .limit(100);
}

export async function getStats(userId: number) {
  const db = getDb();
  const [totals] = (
    await db.execute(sql`
      select
        count(*)::int as answered,
        count(*) filter (where is_correct)::int as correct,
        count(distinct question_id)::int as distinct_questions
      from attempt_answers where user_id = ${userId}
    `)
  ).rows as { answered: number; correct: number; distinct_questions: number }[];
  const [exams] = (
    await db.execute(sql`
      select count(*)::int as total, count(*) filter (where passed)::int as passed
      from attempts where user_id = ${userId} and mode = 'exam' and finished_at is not null
    `)
  ).rows as { total: number; passed: number }[];
  const missed = (
    await db.execute(sql`
      select q.id, s.code as section_code, q.number, q.text,
        count(*) filter (where not a.is_correct)::int as wrong,
        count(*)::int as total
      from attempt_answers a
      join questions q on q.id = a.question_id
      join sections s on s.id = q.section_id
      where a.user_id = ${userId}
      group by q.id, s.code
      having count(*) filter (where not a.is_correct) > 0
      order by wrong desc, total asc
      limit 20
    `)
  ).rows as { id: number; section_code: string; number: number; text: string; wrong: number; total: number }[];
  const weakSections = (
    await db.execute(sql`
      select s.code, s.title,
        count(*)::int as total,
        count(*) filter (where a.is_correct)::int as correct
      from attempt_answers a
      join questions q on q.id = a.question_id
      join sections s on s.id = q.section_id
      where a.user_id = ${userId}
      group by s.id
      having count(*) >= 3
      order by count(*) filter (where a.is_correct)::float / count(*) asc, count(*) desc
      limit 5
    `)
  ).rows as { code: string; title: string; total: number; correct: number }[];
  return { totals, exams, missed, weakSections };
}

export async function recentExams(userId: number) {
  return getDb()
    .select()
    .from(attempts)
    .where(and(eq(attempts.userId, userId), eq(attempts.mode, "exam")))
    .orderBy(desc(attempts.startedAt))
    .limit(10);
}

/* ------------------------------ Обрані ------------------------------ */

/** Які з ids користувач зберіг в обрані */
export async function savedAmong(userId: number, ids: number[]) {
  if (!ids.length) return [];
  const rows = await getDb()
    .select({ id: savedQuestions.questionId })
    .from(savedQuestions)
    .where(and(eq(savedQuestions.userId, userId), inArray(savedQuestions.questionId, ids)));
  return rows.map((r) => r.id);
}

export async function savedCount(userId: number) {
  const [row] = await getDb()
    .select({ n: sql<number>`count(*)::int` })
    .from(savedQuestions)
    .where(eq(savedQuestions.userId, userId));
  return row?.n ?? 0;
}

export async function setSaved(userId: number, questionId: number, saved: boolean) {
  if (saved) {
    await getDb().insert(savedQuestions).values({ userId, questionId }).onConflictDoNothing();
  } else {
    await getDb()
      .delete(savedQuestions)
      .where(and(eq(savedQuestions.userId, userId), eq(savedQuestions.questionId, questionId)));
  }
}
