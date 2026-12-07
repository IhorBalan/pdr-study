import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { getStats } from "@/lib/quiz";
import { Loading, Page, btnPrimary, card } from "@/components/ui";
import { startPractice } from "../actions";

export default function StatsPage() {
  return (
    <Page title="Статистика" nav="stats">
      <Suspense fallback={<Loading />}>
        <StatsContent />
      </Suspense>
    </Page>
  );
}

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

async function StatsContent() {
  const user = await requireUser();
  const { totals, exams, missed, weakSections } = await getStats(user.id);
  const historyLink = (
    <Link href="/history" className={`${card} mb-4 flex items-center justify-between font-semibold active:bg-slate-50`}>
      Історія спроб <span className="text-slate-400">›</span>
    </Link>
  );
  if (!totals.answered)
    return (
      <>
        {historyLink}
        <p className="text-slate-600">Статистика з’явиться після першого тесту.</p>
      </>
    );

  return (
    <>
      {historyLink}
      <div className="grid grid-cols-2 gap-3">
        <Tile value={`${pct(totals.correct, totals.answered)}%`} label="правильних відповідей" />
        <Tile value={String(totals.answered)} label="відповідей усього" />
        <Tile value={`${exams.passed} з ${exams.total}`} label="іспитів складено" />
        <Tile value={String(totals.distinct_questions)} label="різних питань" />
      </div>

      {weakSections.length > 0 && (
        <>
          <h2 className="mb-2 mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">Найслабші розділи</h2>
          <ul className={`${card} flex flex-col gap-3`}>
            {weakSections.map((s) => (
              <li key={s.code}>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="line-clamp-1">
                    <b>{s.code}.</b> {s.title}
                  </span>
                  <span className="shrink-0 font-semibold">{pct(s.correct, s.total)}%</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-slate-200">
                  <div className="h-1.5 rounded-full bg-blue-600" style={{ width: `${pct(s.correct, s.total)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="mb-2 mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">Найчастіші помилки</h2>
      {missed.length ? (
        <>
          <ul className="flex flex-col divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {missed.map((q) => (
              <li key={q.id} className="px-4 py-3">
                <p className="text-xs font-medium text-slate-500">
                  Розділ {q.section_code} · питання {q.number} · помилок {q.wrong} з {q.total}
                </p>
                <p className="mt-0.5 line-clamp-2 text-sm">{q.text}</p>
              </li>
            ))}
          </ul>
          <form action={startPractice} className="mt-4">
            <input type="hidden" name="kind" value="mistakes" />
            <button className={btnPrimary}>Тренувати помилки</button>
          </form>
        </>
      ) : (
        <p className="text-slate-600">Помилок немає. Так тримати!</p>
      )}
    </>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <div className={card}>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}
