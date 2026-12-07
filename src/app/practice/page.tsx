import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { getCategory } from "@/lib/categories";
import { sectionsForCategory } from "@/lib/quiz";
import { Loading, Page, btnPrimary, btnSecondary } from "@/components/ui";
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

async function PracticeContent({ searchParams }: { searchParams: PageProps<"/practice">["searchParams"] }) {
  const user = await requireUser();
  const { empty } = await searchParams;
  const category = getCategory(user.category);
  const list = await sectionsForCategory(category.id);

  return (
    <>
      <div className="flex flex-col gap-3">
        <form action={startPractice}>
          <input type="hidden" name="kind" value="random" />
          <button className={btnPrimary}>20 випадкових питань</button>
        </form>
        <form action={startPractice}>
          <input type="hidden" name="kind" value="mistakes" />
          <button className={btnSecondary}>Робота над помилками</button>
        </form>
        {empty && (
          <p className="text-sm text-slate-600">Помилок поки немає. Пройдіть кілька тестів, і вони з’являться тут.</p>
        )}
      </div>

      <h2 className="mb-2 mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Розділи · категорія {category.label}
      </h2>
      <form action={startPractice} className="flex flex-col divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        <input type="hidden" name="kind" value="section" />
        {list.map((s) => (
          <button key={s.code} name="code" value={s.code} className="flex items-start gap-3 px-4 py-3 text-left active:bg-slate-50">
            <span className="w-9 shrink-0 font-semibold text-slate-500">{s.code}</span>
            <span className="flex-1 text-sm leading-snug">{s.title}</span>
            <span className="shrink-0 text-xs text-slate-400">{s.questions}</span>
          </button>
        ))}
      </form>
    </>
  );
}
