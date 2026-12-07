import Image from "next/image";
import type { QuizQuestion } from "@/lib/quiz";
import { ruleLink } from "@/lib/rules";
import { SaveButton } from "./save-button";

type OptionState = "idle" | "chosen" | "correct" | "wrong" | "missed";

const optionStyle: Record<OptionState, string> = {
  idle: "border-slate-200 bg-white",
  chosen: "border-blue-600 bg-blue-50",
  correct: "border-green-600 bg-green-50",
  wrong: "border-red-600 bg-red-50",
  missed: "border-green-600 border-dashed bg-white",
};

/**
 * Питання з варіантами. Без onChoose — лише перегляд.
 * correct: правильний варіант (показуємо, якщо відомий), chosen: вибір користувача.
 */
export function QuestionView({
  q,
  chosen,
  correct,
  onChoose,
  disabled,
  saved,
  onSavedChange,
}: {
  /** Якщо задано — показуємо зірочку "в обрані" */
  saved?: boolean;
  onSavedChange?: (saved: boolean) => void;
  q: QuizQuestion;
  chosen?: number;
  correct?: number;
  onChoose?: (option: number) => void;
  disabled?: boolean;
}) {
  const stateOf = (n: number): OptionState => {
    if (correct !== undefined && chosen !== undefined) {
      if (n === correct) return n === chosen ? "correct" : "missed";
      return n === chosen ? "wrong" : "idle";
    }
    if (correct !== undefined && n === correct) return "missed";
    return n === chosen ? "chosen" : "idle";
  };
  const images = (after: number) =>
    q.images
      .filter((im) => im.afterOptions === after)
      .map((im) => (
        <Image
          key={im.path}
          src={im.path}
          width={im.width}
          height={im.height}
          alt=""
          unoptimized
          className="my-3 h-auto w-full rounded-xl border border-slate-200"
        />
      ));

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-slate-500">
          Розділ {q.sectionCode} · питання {q.number}
        </p>
        {saved !== undefined && <SaveButton key={q.id} questionId={q.id} initial={saved} onChange={onSavedChange} />}
      </div>
      <p className="mt-1 text-lg font-semibold leading-snug">{q.text}</p>
      {images(0)}
      <div className="mt-3 flex flex-col gap-2">
        {q.options.map((o) => {
          const st = stateOf(o.number);
          const content = (
            <>
              <span className="mr-2 font-semibold text-slate-500">{o.number}.</span>
              {o.text}
            </>
          );
          return (
            <div key={o.number}>
              {onChoose ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChoose(o.number)}
                  className={`w-full rounded-xl border-2 px-4 py-3 text-left text-base leading-snug ${optionStyle[st]} disabled:cursor-default`}
                >
                  {content}
                </button>
              ) : (
                <div className={`rounded-xl border-2 px-4 py-3 text-base leading-snug ${optionStyle[st]}`}>{content}</div>
              )}
              {images(o.number)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Посилання на розділ ПДР, якщо його можна визначити надійно */
export function RuleLink({ q }: { q: QuizQuestion }) {
  const rule = ruleLink(q.sectionCode);
  if (!rule) return null;
  const title = q.sectionTitle.charAt(0) + q.sectionTitle.slice(1).toLowerCase();
  return (
    <a
      href={rule.href}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800 active:bg-blue-100"
    >
      <span>
        <span className="block font-semibold">Повторити правило: {rule.label}</span>
        <span className="line-clamp-1 text-blue-700/80">{title}</span>
      </span>
      <span aria-hidden>↗</span>
    </a>
  );
}
