"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useAutoNext } from "@/lib/prefs";
import { answerQuestion, finishTest } from "@/app/actions";
import type { QuizQuestion } from "@/lib/quiz";
import { QuestionView, RuleLink } from "./question-view";
import { btnPrimary, btnSecondary } from "./ui";

type Answer = { chosen: number; isCorrect?: boolean; correct?: number };

export function TestRunner({
  attemptId,
  mode,
  title,
  questions,
  initialAnswers,
  deadline,
  initialSaved,
}: {
  initialSaved: number[];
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
  const [index, setIndexRaw] = useState(firstOpen === -1 ? 0 : firstOpen);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [autoNext] = useAutoNext();
  const autoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Перехід до питання: скасовуємо автоперехід і прокручуємо вгору */
  const setIndex = (i: number) => {
    if (autoTimer.current) clearTimeout(autoTimer.current);
    autoTimer.current = null;
    setConfirmFinish(false);
    setIndexRaw(i);
    window.scrollTo({ top: 0 });
  };
  const [pending, startTransition] = useTransition();
  const [finishing, startFinishing] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(() => new Set(initialSaved));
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
    if (answer || pending || finishing || !q.options.some((o) => o.number === option)) return;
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
      } else if (autoNext && res.isCorrect) {
        const ni = nextOpen(index, next);
        if (ni !== -1) autoTimer.current = setTimeout(() => setIndex(ni), 700);
      }
    });
  };

  const prev = () => setIndex(index > 0 ? index - 1 : questions.length - 1);
  const next = () => setIndex(index + 1 < questions.length ? index + 1 : 0);

  // Клавіатура на компʼютері: 1–9 — варіант, ← / → — попереднє / наступне питання
  const keys = useRef({ choose, prev, next });
  useEffect(() => {
    keys.current = { choose, prev, next };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input, textarea")) return;
      if (/^[1-9]$/.test(e.key)) keys.current.choose(Number(e.key));
      else if (e.key === "ArrowRight") keys.current.next();
      else if (e.key === "ArrowLeft") keys.current.prev();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-6 pt-4">
      <header className="mb-3 flex items-center justify-between gap-3">
        <h1 className="truncate text-sm font-semibold text-slate-600">{title}</h1>
        {deadline && <Timer deadline={deadline} onExpire={finish} />}
      </header>

      <QuestionGrid
        count={questions.length}
        index={index}
        onSelect={setIndex}
        colorOf={(i) => {
          const a = answers[questions[i].id];
          return !a
            ? "bg-white border-slate-300 text-slate-700"
            : exam
              ? "bg-slate-700 border-slate-700 text-white"
              : a.isCorrect
                ? "bg-green-600 border-green-600 text-white"
                : "bg-red-600 border-red-600 text-white";
        }}
      />

      <QuestionView
        q={q}
        chosen={answer?.chosen}
        correct={answer?.correct}
        onChoose={choose}
        disabled={!!answer || pending || finishing}
        saved={saved.has(q.id)}
        onSavedChange={(on) =>
          setSaved((prev) => {
            const next = new Set(prev);
            if (on) next.add(q.id);
            else next.delete(q.id);
            return next;
          })
        }
      />

      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
      {answer && !exam && (
        <p className={`mt-3 font-semibold ${answer.isCorrect ? "text-green-700" : "text-red-700"}`}>
          {answer.isCorrect ? "Правильно!" : "Неправильно"}
        </p>
      )}
      {answer && !exam && !answer.isCorrect && <RuleLink q={q} />}
      {answer && exam && <p className="mt-3 text-sm text-slate-500">Відповідь збережено.</p>}

      <div className="mt-auto flex flex-col gap-3 pt-6">
        <div className="flex gap-3">
          <button
            type="button"
            aria-label="Попереднє питання"
            className={`${btnSecondary} !w-16 shrink-0`}
            onClick={prev}
            disabled={finishing}
          >
            ←
          </button>
          <button
            type="button"
            className={answer ? btnPrimary : btnSecondary}
            onClick={next}
            disabled={finishing}
          >
            {answer ? "Далі →" : "Пропустити →"}
          </button>
        </div>
        {allAnswered ? (
          <button type="button" className={btnPrimary} onClick={finish} disabled={finishing}>
            {finishing ? "Завершуємо…" : "Показати результат"}
          </button>
        ) : confirmFinish ? (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
            <p className="text-sm font-semibold">Завершити зараз?</p>
            <p className="mt-1 text-sm text-slate-600">
              Без відповіді: {questions.length - answeredCount}.{exam && " У іспиті вони рахуються як помилки."}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" className="h-11 rounded-xl bg-white font-semibold text-slate-700" onClick={() => setConfirmFinish(false)}>
                Продовжити
              </button>
              <button type="button" className="h-11 rounded-xl bg-amber-600 font-semibold text-white" onClick={finish} disabled={finishing}>
                {finishing ? "Завершуємо…" : "Завершити"}
              </button>
            </div>
          </div>
        ) : (
          answeredCount > 0 && (
            <button type="button" className="h-12 text-base font-semibold text-slate-600" onClick={() => setConfirmFinish(true)}>
              Завершити достроково
            </button>
          )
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

/** Сітка номерів питань. До 20 питань (іспит) — завжди відкрита, інакше розгортається. */
function QuestionGrid({
  count,
  index,
  onSelect,
  colorOf,
}: {
  count: number;
  index: number;
  onSelect: (i: number) => void;
  colorOf: (i: number) => string;
}) {
  const collapsible = count > 20;
  const [open, setOpen] = useState(!collapsible);
  return (
    <div className="mb-4">
      {collapsible && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="mb-2 flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"
        >
          Питання {index + 1} з {count}
          <span className="text-slate-400">{open ? "Сховати ▴" : "Усі питання ▾"}</span>
        </button>
      )}
      {open && (
        <div className="grid grid-cols-10 gap-1">
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                onSelect(i);
                if (collapsible) setOpen(false);
              }}
              aria-label={`Питання ${i + 1}`}
              aria-current={i === index ? "step" : undefined}
              className={`h-8 rounded-md border text-xs font-semibold tabular-nums ${colorOf(i)} ${
                i === index ? "ring-2 ring-blue-600 ring-offset-1" : ""
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
