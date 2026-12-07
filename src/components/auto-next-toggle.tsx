"use client";

import { useAutoNext } from "@/lib/prefs";
import { card } from "./ui";

export function AutoNextToggle() {
  const [on, setOn] = useAutoNext();
  return (
    <label className={`${card} flex cursor-pointer items-center justify-between gap-4`}>
      <span>
        <span className="block font-semibold">Автоматично далі</span>
        <span className="text-sm text-slate-600">У тренуванні після правильної відповіді одразу відкривати наступне питання</span>
      </span>
      <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="relative h-7 w-12 shrink-0 rounded-full bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-6 after:w-6 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-blue-700 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600"
      />
    </label>
  );
}
