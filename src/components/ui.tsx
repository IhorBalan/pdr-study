import Link from "next/link";
import type { ReactNode } from "react";
import { BottomNav, type NavTab } from "./bottom-nav";

export function Page({
  title,
  back,
  nav,
  children,
}: {
  title?: string;
  back?: string;
  /** Нижнє меню з активною вкладкою — лише для сторінок увійденого користувача */
  nav?: NavTab;
  children: ReactNode;
}) {
  return (
    <main className={`mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-6 ${nav ? "pb-[calc(6rem+env(safe-area-inset-bottom))]" : "pb-6"}`}>
      {(title || back) && (
        <header className="mb-5 flex items-center gap-3">
          {back && (
            <Link
              href={back}
              aria-label="Назад"
              className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-2xl text-slate-600 active:bg-slate-200"
            >
              ←
            </Link>
          )}
          {title && <h1 className="text-xl font-bold leading-tight">{title}</h1>}
        </header>
      )}
      {children}
      {nav && <BottomNav active={nav} />}
    </main>
  );
}

export function Loading() {
  return (
    <div className="flex flex-1 items-center justify-center py-20 text-slate-400" role="status">
      Завантаження…
    </div>
  );
}

export const btnPrimary =
  "flex h-14 w-full items-center justify-center rounded-2xl bg-blue-700 px-4 text-lg font-semibold text-white active:bg-blue-800 disabled:opacity-60";
export const btnSecondary =
  "flex h-14 w-full items-center justify-center rounded-2xl border border-slate-300 bg-white px-4 text-lg font-semibold text-slate-900 active:bg-slate-100 disabled:opacity-60";
export const sectionHeading = "mb-2 mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500";
export const input =
  "h-14 w-full rounded-2xl border border-slate-300 bg-white px-4 text-lg outline-none focus:border-blue-600";
export const card = "rounded-2xl border border-slate-200 bg-white p-4";

export function formatDate(d: Date) {
  return new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Kyiv",
  }).format(d);
}
