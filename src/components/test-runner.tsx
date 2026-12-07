"use client";

import { useEffect, useState, useTransition } from "react";
import { answerQuestion, finishTest } from "@/app/actions";
import type { QuizQuestion } from "@/lib/quiz";
import { QuestionView } from "./question-view";
import { btnPrimary, btnSecondary } from "./ui";

type Answer = { chosen: number; isCorrect?: boolean; correct?: number };

export function TestRunner({
  attemptId,
  mode,
  title,
  questions,
  initialAnswers,
  deadline,
}: {
  attemptId: number;
  mode: "practice" | "exam";
  title: string;
  questions: QuizQuestion[];
  initialAnswers: Record<number, Answer>;
  /** ms since epoch, лише для іспиту */
  deadline: number | null;
}) {
  const [answers, setAnswers] = useState(initialAnswers);
  const firstOpen = questions.findIndex((q) => !initialAnswers[q.id]);
  const [index, setIndex] = useState(firstOpen === -1 ? 0 : firstOpen);
  const [pending, startTransition] = useTransition();
  const [finishing, startFinishing] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const exam = mode === "exam";

  const q = questions[index];
  const answer = answers[q.id];
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === questions.length;

  const finish = () => startFinishing(() => finishTest(attemptId));

  const nextOpen = (from: number, a: Record<number, Answer>) => {
    for (let k = 1; k <= questions.length; k++) {
      const i = (from + k) % questions.length;
      if (!a[questions[i].id]) return i;
    }
    return -1;
  };

  const choose = (option: number) => {
    if (answer || pending) return;
    setError(null);
    startTransition(async () => {
      const res = await answerQuestion(attemptId, q.id, option);
      if (!res.ok) {
        if (res.reason === "finished") finish();
        else setError("Не вдалося зберегти відповідь. Спробуйте ще раз.");
        return;
      }
      const next = { ...answers, [q.id]: { chosen: option, isCorrect: res.isCorrect, correct: res.correctOption } };
      setAnswers(next);
      if (exam) {
        const ni = nextOpen(index, next);
        if (ni === -1) finish();
        else setIndex(ni);
      }
    });
  };

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-6 pt-4">
      <header className="mb-3 flex items-center justify-between gap-3">
        <h1 className="truncate text-sm font-semibold text-slate-600">{title}</h1>
        {deadline && <Timer deadline={deadline} onExpire={finish} />}
      </header>

      <nav className="-mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
        {questions.map((qq, i) => {
          const a = answers[qq.id];
          const color = !a
            ? "bg-white border-slate-300 text-slate-700"
            : exam
              ? "bg-slate-700 border-slate-700 text-white"
              : a.isCorrect
                ? "bg-green-600 border-green-600 text-white"
                : "bg-red-600 border-red-600 text-white";
          return (
            <button
              key={qq.id}
              type="button"
              onClick={() => setIndex(i)}
              className={`h-9 min-w-9 shrink-0 rounded-lg border text-sm font-semibold ${color} ${
                i === index ? "ring-2 ring-blue-600 ring-offset-1" : ""
              }`}
            >
              {i + 1}
            </button>
          );
        })}
      </nav>

      <QuestionView
        q={q}
        chosen={answer?.chosen}
        correct={answer?.correct}
        onChoose={choose}
        disabled={!!answer || pending || finishing}
      />

      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
      {answer && !exam && (
        <p className={`mt-3 font-semibold ${answer.isCorrect ? "text-green-700" : "text-red-700"}`}>
          {answer.isCorrect ? "Правильно!" : "Неправильно"}
        </p>
      )}
      {answer && exam && <p className="mt-3 text-sm text-slate-500">Відповідь збережено.</p>}

      <div className="mt-auto flex flex-col gap-3 pt-6">
        {!allAnswered && (
          <button
            type="button"
            className={answer ? btnPrimary : btnSecondary}
            onClick={() => setIndex(index + 1 < questions.length ? index + 1 : 0)}
            disabled={finishing}
          >
            {answer ? "Далі" : "Пропустити"}
          </button>
        )}
        {(allAnswered || answeredCount > 0) && (
          <button
            type="button"
            className={allAnswered ? btnPrimary : "h-12 text-base font-semibold text-slate-600"}
            onClick={finish}
            disabled={finishing}
          >
            {finishing ? "Завершуємо…" : allAnswered ? "Показати результат" : "Завершити достроково"}
          </button>
        )}
        <p className="text-center text-sm text-slate-500">
          Відповіли: {answeredCount} з {questions.length}
        </p>
      </div>
    </main>
  );
}

function Timer({ deadline, onExpire }: { deadline: number; onExpire: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  useEffect(() => {
    if (left === 0) onExpire();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left === 0]);
  const m = Math.floor(left / 60);
  const s = String(left % 60).padStart(2, "0");
  return (
    <span
      className={`shrink-0 rounded-lg px-2.5 py-1 font-mono text-base font-semibold tabular-nums ${
        left < 120 ? "bg-red-100 text-red-700" : "bg-slate-200 text-slate-800"
      }`}
    >
      {m}:{s}
    </span>
  );
}
