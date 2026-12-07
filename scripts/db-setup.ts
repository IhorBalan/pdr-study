/**
 * Міграції + імпорт питань. Запускається під час білду на Vercel (там є DATABASE_URL).
 * Локально без DATABASE_URL просто пропускається.
 *
 * Імпорт ідемпотентний: хеш даних зберігається в import_meta, і якщо дані не змінилися —
 * нічого не робимо. Питання оновлюються за (розділ, номер), тож їхні id стабільні.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { and, eq, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import * as schema from "../src/db/schema";

type QuestionData = {
  number: number;
  text: string;
  sourcePage: number;
  options: { number: number; text: string }[];
  images: { path: string; width: number; height: number; afterOptions: number }[];
};
type SectionData = {
  code: string;
  number: number;
  subNumber: number | null;
  title: string;
  position: number;
  isCategorySpecific: boolean;
  questions: QuestionData[];
};
/** data/answers.json: { "8.1": { "12": { "answer": 3, "status": "verified" } } } */
type AnswersData = Record<string, Record<string, { answer: number; status: "verified" | "unverified" }>>;

const root = process.cwd();
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

async function main() {
  if (!url) {
    console.log("[db-setup] DATABASE_URL не задано — пропускаю міграції та імпорт.");
    return;
  }
  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool, { schema });

  console.log("[db-setup] міграції…");
  await migrate(db, { migrationsFolder: path.join(root, "drizzle") });

  const questionsRaw = readFileSync(path.join(root, "data/questions.json"), "utf8");
  const answersPath = path.join(root, "data/answers.json");
  const answersRaw = existsSync(answersPath) ? readFileSync(answersPath, "utf8") : "{}";
  const hash = createHash("sha256").update(questionsRaw).update("\0").update(answersRaw).digest("hex");

  const [meta] = await db
    .select()
    .from(schema.importMeta)
    .where(eq(schema.importMeta.key, "data_hash"));
  if (meta?.value === hash && process.env.FORCE_IMPORT !== "1") {
    console.log("[db-setup] дані не змінилися — імпорт пропущено.");
    await pool.end();
    return;
  }

  const sectionsData: SectionData[] = JSON.parse(questionsRaw);
  const answers: AnswersData = JSON.parse(answersRaw);

  await db.transaction(async (tx) => {
    let qCount = 0;
    for (const s of sectionsData) {
      const [section] = await tx
        .insert(schema.sections)
        .values({
          code: s.code,
          number: s.number,
          subNumber: s.subNumber,
          title: s.title,
          position: s.position,
          isCategorySpecific: s.isCategorySpecific,
        })
        .onConflictDoUpdate({
          target: schema.sections.code,
          set: {
            number: s.number,
            subNumber: s.subNumber,
            title: s.title,
            position: s.position,
            isCategorySpecific: s.isCategorySpecific,
          },
        })
        .returning({ id: schema.sections.id });

      const sectionAnswers = answers[s.code] ?? {};
      const rows = s.questions.map((q) => {
        const a = sectionAnswers[String(q.number)];
        const valid = a && a.answer >= 1 && a.answer <= q.options.length;
        return {
          sectionId: section.id,
          number: q.number,
          text: q.text,
          sourcePage: q.sourcePage,
          correctOption: valid ? a.answer : null,
          answerStatus: valid ? a.status : ("missing" as const),
        };
      });
      const inserted = await tx
        .insert(schema.questions)
        .values(rows)
        .onConflictDoUpdate({
          target: [schema.questions.sectionId, schema.questions.number],
          set: {
            text: sql`excluded.text`,
            sourcePage: sql`excluded.source_page`,
            correctOption: sql`excluded.correct_option`,
            answerStatus: sql`excluded.answer_status`,
            updatedAt: sql`now()`,
          },
        })
        .returning({ id: schema.questions.id, number: schema.questions.number });
      const idByNumber = new Map(inserted.map((r) => [r.number, r.id]));
      const ids = inserted.map((r) => r.id);

      // Питання, яких більше немає в даних (не повинно траплятися, але про всяк випадок)
      const numbers = s.questions.map((q) => q.number);
      const stale = await tx
        .select({ id: schema.questions.id, number: schema.questions.number })
        .from(schema.questions)
        .where(eq(schema.questions.sectionId, section.id));
      const staleIds = stale.filter((r) => !numbers.includes(r.number)).map((r) => r.id);
      if (staleIds.length) await tx.delete(schema.questions).where(inArray(schema.questions.id, staleIds));

      await tx.delete(schema.options).where(inArray(schema.options.questionId, ids));
      await tx.delete(schema.questionImages).where(inArray(schema.questionImages.questionId, ids));

      const optionRows = s.questions.flatMap((q) =>
        q.options.map((o) => ({ questionId: idByNumber.get(q.number)!, number: o.number, text: o.text })),
      );
      for (let i = 0; i < optionRows.length; i += 1000) {
        await tx.insert(schema.options).values(optionRows.slice(i, i + 1000));
      }
      const imageRows = s.questions.flatMap((q) =>
        q.images.map((im, idx) => ({
          questionId: idByNumber.get(q.number)!,
          position: idx + 1,
          path: im.path,
          width: im.width,
          height: im.height,
          afterOptions: im.afterOptions,
        })),
      );
      if (imageRows.length) await tx.insert(schema.questionImages).values(imageRows);
      qCount += s.questions.length;
    }

    await tx
      .insert(schema.importMeta)
      .values({ key: "data_hash", value: hash })
      .onConflictDoUpdate({ target: schema.importMeta.key, set: { value: hash, updatedAt: sql`now()` } });
    console.log(`[db-setup] імпортовано розділів: ${sectionsData.length}, питань: ${qCount}`);
  });

  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.questions);
  const [{ a }] = await db
    .select({ a: sql<number>`count(*)::int` })
    .from(schema.questions)
    .where(and(sql`${schema.questions.correctOption} is not null`));
  console.log(`[db-setup] у базі питань: ${n}, з відповіддю: ${a}`);
  await pool.end();
}

main().catch((err) => {
  console.error("[db-setup] помилка:", err);
  process.exit(1);
});
