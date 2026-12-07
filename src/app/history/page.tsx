import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { listAttempts } from "@/lib/quiz";
import { Loading, Page, formatDate } from "@/components/ui";

export default function HistoryPage() {
  return (
    <Page title="Історія спроб" back="/stats" nav="stats">
      <Suspense fallback={<Loading />}>
        <HistoryList />
      </Suspense>
    </Page>
  );
}

async function HistoryList() {
  const user = await requireUser();
  const list = await listAttempts(user.id);
  if (!list.length) return <p className="text-slate-600">Ще немає жодної спроби. Почніть тренування або іспит.</p>;

  return (
    <ul className="flex flex-col divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
      {list.map((a) => {
        const total = a.questionIds.length;
        const status = !a.finishedAt
          ? { text: "Не завершено", cls: "bg-amber-100 text-amber-800" }
          : a.mode === "exam"
            ? a.passed
              ? { text: "Складено", cls: "bg-green-100 text-green-800" }
              : { text: "Не складено", cls: "bg-red-100 text-red-800" }
            : null;
        return (
          <li key={a.id}>
            <Link href={a.finishedAt ? `/results/${a.id}` : `/test/${a.id}`} className="block px-4 py-3 active:bg-slate-50">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {a.mode === "exam" ? "Іспит" : "Тренування"} · {formatDate(a.startedAt)}
                </span>
                {status && <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${status.cls}`}>{status.text}</span>}
              </div>
              <p className="mt-1 line-clamp-1 text-sm">{a.title}</p>
              <p className="mt-0.5 text-sm text-slate-600">
                Правильно {a.correctCount} з {total} · помилок {a.wrongCount}
              </p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
