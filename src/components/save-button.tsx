"use client";

import { useState } from "react";
import { toggleSaved } from "@/app/actions";

/** Зірочка "в обрані". Стан оновлюється одразу, запит — у фоні. */
export function SaveButton({
  questionId,
  initial,
  onChange,
}: {
  questionId: number;
  initial: boolean;
  onChange?: (saved: boolean) => void;
}) {
  const [saved, setSaved] = useState(initial);
  const toggle = () => {
    const next = !saved;
    setSaved(next);
    onChange?.(next);
    toggleSaved(questionId, next).catch(() => {
      setSaved(!next);
      onChange?.(!next);
    });
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={saved ? "Прибрати з обраних" : "Додати в обрані"}
      className={`-my-1 -mr-2 flex h-9 shrink-0 items-center gap-1 rounded-full px-2 text-sm font-medium ${
        saved ? "text-amber-500" : "text-slate-400"
      } active:bg-slate-100`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden>
        <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" />
      </svg>
      {saved ? "В обраних" : "В обрані"}
    </button>
  );
}
