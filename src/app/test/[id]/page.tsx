import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { savedAmong, correctOptions, finishAttempt, getAnswers, getAttempt, isExpired, loadQuestions } from "@/lib/quiz";
import { Loading } from "@/components/ui";
import { TestRunner } from "@/components/test-runner";

export default function TestPage({ params }: PageProps<"/test/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <TestContent params={params} />
    </Suspense>
  );
}

async function TestContent({ params }: { params: PageProps<"/test/[id]">["params"] }) {
  const user = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const attempt = await getAttempt(user.id, id);
  if (!attempt) notFound();
  if (!attempt.finishedAt && isExpired(attempt)) await finishAttempt(user.id, id);
  if (attempt.finishedAt || isExpired(attempt)) redirect(`/results/${id}`);

  const [questions, answers, saved] = await Promise.all([
    loadQuestions(attempt.questionIds),
    getAnswers(id),
    savedAmong(user.id, attempt.questionIds),
  ]);
  const practice = attempt.mode === "practice";
  const correct = practice ? await correctOptions(answers.map((a) => a.questionId)) : null;
  const initialAnswers = Object.fromEntries(
    answers.map((a) => [
      a.questionId,
      practice
        ? { chosen: a.chosenOption, isCorrect: a.isCorrect, correct: correct!.get(a.questionId) }
        : { chosen: a.chosenOption },
    ]),
  );

  return (
    <TestRunner
      attemptId={id}
      mode={attempt.mode}
      title={attempt.title}
      questions={questions}
      initialAnswers={initialAnswers}
      initialSaved={saved}
      deadline={attempt.deadlineAt ? attempt.deadlineAt.getTime() : null}
    />
  );
}
