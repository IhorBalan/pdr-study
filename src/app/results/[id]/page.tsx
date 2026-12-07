import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { EXAM_MAX_MISTAKES } from "@/lib/categories";
import { savedAmong, correctOptions, getAnswers, getAttempt, loadQuestions } from "@/lib/quiz";
import { Loading, Page, btnPrimary, btnSecondary, card } from "@/components/ui";
import { QuestionView, RuleLink } from "@/components/question-view";
import { startExam } from "../../actions";

export default function ResultsPage({ params }: PageProps<"/results/[id]">) {
  return (
    <Page title="Результат" back="/history" nav="stats">
      <Suspense fallback={<Loading />}>
        <ResultsContent params={params} />
      </Suspense>
    </Page>
  );
}

async function ResultsContent({ params }: { params: PageProps<"/results/[id]">["params"] }) {
  const user = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const attempt = await getAttempt(user.id, id);
  if (!attempt) notFound();
  if (!attempt.finishedAt) redirect(`/test/${id}`);

  const [questions, answers, correct, saved] = await Promise.all([
    loadQuestions(attempt.questionIds),
    getAnswers(id),
    correctOptions(attempt.questionIds),
    savedAmong(user.id, attempt.questionIds),
  ]);
  const byQ = new Map(answers.map((a) => [a.questionId, a]));
  const total = attempt.questionIds.length;
  const exam = attempt.mode === "exam";
  const mistakes = total - attempt.correctCount;
  const sorted = [...questions].sort((a, b) => Number(byQ.get(a.id)?.isCorrect ?? false) - Number(byQ.get(b.id)?.isCorrect ?? false));

  return (
    <>
      <div
        className={`${card} mb-6 text-center ${
          exam ? (attempt.passed ? "border-green-300 bg-green-50" : "border-red-300 bg-red-50") : ""
        }`}
      >
        <p className="text-sm text-slate-600">{attempt.title}</p>
        {exam && (
          <p className={`mt-2 text-2xl font-bold ${attempt.passed ? "text-green-700" : "text-red-700"}`}>
            {attempt.passed ? "Іспит складено" : "Іспит не складено"}
          </p>
        )}
        <p className="mt-2 text-4xl font-bold">
          {attempt.correctCount}
          <span className="text-2xl text-slate-400"> / {total}</span>
        </p>
        <p className="mt-1 text-sm text-slate-600">
          Помилок: {attempt.wrongCount}
          {total - attempt.correctCount - attempt.wrongCount > 0 &&
            ` · без відповіді: ${total - attempt.correctCount - attempt.wrongCount}`}
          {exam && ` · допустимо: ${EXAM_MAX_MISTAKES}`}
        </p>
        {exam && !attempt.passed && mistakes > 0 && (
          <p className="mt-1 text-xs text-slate-500">Питання без відповіді рахуються як помилки.</p>
        )}
      </div>

      <div className="mb-8 flex flex-col gap-3">
        {exam ? (
          <form action={startExam}>
            <button className={btnPrimary}>Ще один іспит</button>
          </form>
        ) : (
          <Link href="/practice" className={btnPrimary}>
            Ще тренування
          </Link>
        )}
        <Link href={exam ? "/exam" : "/"} className={btnSecondary}>
          {exam ? "До іспитів" : "На головну"}
        </Link>
      </div>

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Розбір відповідей</h2>
      <div className="flex flex-col gap-4">
        {sorted.map((q) => {
          const a = byQ.get(q.id);
          return (
            <div key={q.id} className={card}>
              <p
                className={`mb-2 text-sm font-semibold ${
                  !a ? "text-slate-500" : a.isCorrect ? "text-green-700" : "text-red-700"
                }`}
              >
                {!a ? "Без відповіді" : a.isCorrect ? "Правильно" : "Помилка"}
              </p>
              <QuestionView q={q} chosen={a?.chosenOption} correct={correct.get(q.id)} saved={saved.includes(q.id)} />
              {!a?.isCorrect && <RuleLink q={q} />}
            </div>
          );
        })}
      </div>
    </>
  );
}
