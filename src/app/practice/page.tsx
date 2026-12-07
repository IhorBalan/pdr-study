import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { getCategory } from "@/lib/categories";
import { savedCount, sectionProgress, sectionsForCategory } from "@/lib/quiz";
import { Loading, Page, btnPrimary, btnSecondary, card, sectionHeading } from "@/components/ui";
import { ProgressBar } from "@/components/progress";
import { startPractice } from "../actions";

export default function PracticePage({ searchParams }: PageProps<"/practice">) {
  return (
    <Page title="Тренування" nav="practice">
      <Suspense fallback={<Loading />}>
        <PracticeContent searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

const EMPTY_TEXT: Record<string, string> = {
  mistakes: "Помилок поки немає. Пройдіть кілька тестів, і вони з’являться тут.",
  saved: "Обраних питань ще немає. Натисніть ☆ «В обрані» біля питання під час тренування.",
  new: "Ви вже відповідали на всі питання категорії. Спробуйте роботу над помилками.",
};

async function PracticeContent({ searchParams }: { searchParams: PageProps<"/practice">["searchParams"] }) {
  const user = await requireUser();
  const { empty } = await searchParams;
  const category = getCategory(user.category);
  const [list, progress, saved] = await Promise.all([
    sectionsForCategory(category.id),
    sectionProgress(user.id),
    savedCount(user.id),
  ]);
  const total = list.reduce((n, s) => n + s.questions, 0);
  const learned = list.reduce((n, s) => n + (progress.get(s.code)?.learned ?? 0), 0);
  const seen = list.reduce((n, s) => n + (progress.get(s.code)?.seen ?? 0), 0);
  const emptyText = typeof empty === "string" ? (EMPTY_TEXT[empty] ?? EMPTY_TEXT.mistakes) : null;

  return (
    <>
      <div className={`${card} mb-4`}>
        <div className="mb-2 flex items-baseline justify-between text-sm">
          <span className="font-semibold">Вивчено {learned} з {total}</span>
          <span className="text-slate-500">помилок {seen - learned}</span>
        </div>
        <ProgressBar learned={learned} seen={seen} total={total} />
      </div>

      <div className="flex flex-col gap-3">
        <form action={startPractice}>
          <input type="hidden" name="kind" value="random" />
          <button className={btnPrimary}>20 випадкових питань</button>
        </form>
        <div className="grid grid-cols-2 gap-3">
          <form action={startPractice}>
            <input type="hidden" name="kind" value="new" />
            <button className={`${btnSecondary} !text-base`}>Нові питання</button>
          </form>
          <form action={startPractice}>
            <input type="hidden" name="kind" value="mistakes" />
            <button className={`${btnSecondary} !text-base`}>Мої помилки</button>
          </form>
        </div>
        <form action={startPractice}>
          <input type="hidden" name="kind" value="saved" />
          <button className={`${btnSecondary} !text-base`}>
            Обрані питання{saved > 0 && <span className="ml-2 text-slate-400">{saved}</span>}
          </button>
        </form>
        {emptyText && <p className="text-sm text-slate-600">{emptyText}</p>}
      </div>

      <h2 className={sectionHeading}>Розділи · категорія {category.label}</h2>
      <form action={startPractice} className="flex flex-col divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        <input type="hidden" name="kind" value="section" />
        {list.map((s) => {
          const p = progress.get(s.code) ?? { learned: 0, seen: 0 };
          return (
            <button key={s.code} name="code" value={s.code} className="flex items-start gap-3 px-4 py-3 text-left active:bg-slate-50">
              <span className="w-9 shrink-0 font-semibold text-slate-500">{s.code}</span>
              <span className="flex-1">
                <span className="block text-sm leading-snug">{s.title}</span>
                {p.seen > 0 && <ProgressBar learned={p.learned} seen={p.seen} total={s.questions} className="mt-2 h-1" />}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-slate-400">
                {p.learned > 0 ? `${p.learned}/${s.questions}` : s.questions}
              </span>
            </button>
          );
        })}
      </form>
    </>
  );
}
