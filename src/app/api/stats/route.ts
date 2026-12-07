import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";

/** Службовий ендпоінт: скільки розділів/питань/відповідей у базі. */
export async function GET() {
  await connection();
  const db = getDb();
  const rows = await db.execute(sql`
    select s.code, s.title,
      count(q.id)::int as questions,
      count(q.correct_option)::int as with_answer,
      count(*) filter (where q.answer_status = 'verified')::int as verified
    from sections s
    left join questions q on q.section_id = s.id
    group by s.id
    order by s.position
  `);
  const sections = rows.rows as {
    code: string;
    title: string;
    questions: number;
    with_answer: number;
    verified: number;
  }[];
  const [imgs] = (await db.execute(sql`select count(*)::int as n from question_images`)).rows as { n: number }[];
  const [opts] = (await db.execute(sql`select count(*)::int as n from options`)).rows as { n: number }[];
  return Response.json({
    sections: sections.length,
    questions: sections.reduce((a, s) => a + s.questions, 0),
    withAnswer: sections.reduce((a, s) => a + s.with_answer, 0),
    verified: sections.reduce((a, s) => a + s.verified, 0),
    options: opts.n,
    images: imgs.n,
    bySection: sections,
  });
}
