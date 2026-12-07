import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { EXAM_MAX_MISTAKES, EXAM_MINUTES, EXAM_QUESTIONS, getCategory } from "@/lib/categories";
import { isExpired, recentExams } from "@/lib/quiz";
import { Loading, Page, btnPrimary, card, formatDate, sectionHeading } from "@/components/ui";
import { startExam } from "../actions";

export default function ExamPage() {
  return (
    <Page title="Іспит" nav="exam">
      <Suspense fallback={<Loading />}>
        <ExamContent />
      </Suspense>
    </Page>
  );
}

async function ExamContent() {
  const user = await requireUser();
  const category = getCategory(user.category);
  const exams = await recentExams(user.id);
  const open = exams.find((e) => !e.finishedAt && !isExpired(e));
  const finished = exams.filter((e) => e.finishedAt);
  const passed = finished.filter((e) => e.passed).length;

  return (
    <>
      <div className={card}>
        <p className="font-semibold">Як у сервісному центрі МВС</p>
        <ul className="mt-2 flex flex-col gap-1 text-sm text-slate-600">
          <li>• {EXAM_QUESTIONS} питань для категорії {category.label}</li>
          <li>• {EXAM_MINUTES} хвилин на весь білет</li>
          <li>• Можна помилитися не більше {EXAM_MAX_MISTAKES} разів</li>
          <li>• Правильні відповіді видно лише після завершення</li>
        </ul>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {open && (
          <Link href={`/test/${open.id}`} className={btnPrimary}>
            Продовжити іспит
          </Link>
        )}
        <form action={startExam}>
          <button className={open ? "h-12 w-full text-base font-semibold text-blue-700" : btnPrimary}>
            {open ? "Почати новий іспит" : "Почати іспит"}
          </button>
        </form>
      </div>

      {finished.length > 0 && (
        <>
          <h2 className={sectionHeading}>
            Останні іспити · складено {passed} з {finished.length}
          </h2>
          <ul className="flex flex-col divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {finished.map((e) => (
              <li key={e.id}>
                <Link href={`/results/${e.id}`} className="flex items-center justify-between gap-3 px-4 py-3 active:bg-slate-50">
                  <span className="text-sm text-slate-600">{formatDate(e.startedAt)}</span>
                  <span className="flex items-center gap-2">
                    <span className="text-sm">помилок {e.questionIds.length - e.correctCount}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        e.passed ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                      }`}
                    >
                      {e.passed ? "Складено" : "Не складено"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
